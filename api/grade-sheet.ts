import { chatCompletion } from './_providers';
import { reserveLimit } from './_usage';
import { readJsonBody } from './_http';

/* Reads a photographed answer sheet into a student name + per-question
   answers. This is the shared vision path for GradeStack's photo scan:
   the same provider pool, BYOK, failover and quota ledger as every other
   AI feature — the browser never holds a provider SDK or a shared key.
   Digitally filled GradeStack PDFs still grade locally and never call this. */

export const config = {
    api: {
        bodyParser: {
            sizeLimit: '4.5mb',
        },
    },
};

/* Same ceiling as /api/document: ~3MiB decoded inside Vercel's 4.5MB body cap. */
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const MAX_QUESTIONS = 200;

export interface ScanReadResult {
    studentName?: string;
    studentId?: string;
    responses: Record<number, string>;
}

const cleanText = (v: unknown, max: number): string | undefined => {
    if (typeof v !== 'string' && typeof v !== 'number') return undefined;
    const s = String(v).trim().slice(0, max);
    return s || undefined;
};

/* Pull {studentName, studentId, responses} out of the model's text. Models
   wrap JSON in fences or prose and sometimes stringify numbers — normalize
   keys to question numbers 1..MAX_QUESTIONS and answers to trimmed uppercase.
   Null when no JSON object can be recovered. */
export function parseScanJson(text: string): ScanReadResult | null {
    if (typeof text !== 'string') return null;
    const cleaned = text.replace(/```(?:json)?/gi, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    const candidate = start !== -1 && end > start ? cleaned.slice(start, end + 1) : cleaned;
    let parsed: any;
    try {
        parsed = JSON.parse(candidate);
    } catch {
        return null;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const responses: Record<number, string> = {};
    const raw = parsed.responses && typeof parsed.responses === 'object' && !Array.isArray(parsed.responses)
        ? parsed.responses
        : {};
    for (const [k, v] of Object.entries(raw)) {
        const n = Number(k);
        if (!Number.isInteger(n) || n < 1 || n > MAX_QUESTIONS) continue;
        const answer = cleanText(v, 24);
        if (!answer) continue;
        responses[n] = answer.toUpperCase();
    }
    return {
        studentName: cleanText(parsed.studentName, 80),
        studentId: cleanText(parsed.studentId, 40),
        responses,
    };
}

export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    /* Validate before reserving quota — a malformed request should never
       consume then refund a use. */
    const { base64Data, mimeType, numQuestions, byok } = readJsonBody(req);
    if (typeof base64Data !== 'string' || !base64Data || typeof mimeType !== 'string' || !mimeType) {
        return res.status(400).json({ error: 'base64Data and mimeType are required.' });
    }
    if (byok !== undefined && byok !== null && (typeof byok !== 'object' || Array.isArray(byok))) {
        return res.status(400).json({ error: 'byok must be an object.' });
    }
    const mime = mimeType.toLowerCase().split(';')[0].trim();
    if (!mime.startsWith('image/')) {
        return res.status(400).json({ error: 'Only image sheets can be read by AI.' });
    }
    /* Strip a data-URL prefix when the caller sent the whole string. */
    const clean64 = base64Data.replace(/^data:[^,]*,/, '').replace(/\s/g, '');
    if (!clean64 || !/^[A-Za-z0-9+/]*={0,2}$/.test(clean64)) {
        return res.status(400).json({ error: 'Invalid base64 image data.' });
    }
    if (clean64.length * 0.75 > MAX_IMAGE_BYTES) {
        return res.status(413).json({ error: 'Image too large (max ~3MB).' });
    }
    const count = Number(numQuestions);
    const questions = Number.isFinite(count) && count > 0 ? Math.min(MAX_QUESTIONS, Math.round(count)) : 0;

    const ticket = await reserveLimit(req, res);
    if (!ticket) return; // 429 already sent

    try {
        const prompt = `You are an expert grading assistant reading a photographed answer sheet.
${questions ? `The assessment has ${questions} questions.` : 'Read every visible question number on the sheet.'}
Extract the student's selected answers for each question from the bubble sheet markings or short handwritten answers.
If a marking is unclear or handwriting is illegible, leave that question out rather than guessing.
Look for the student name and ID if visible.

Respond with ONLY a JSON object, no markdown fences, in exactly this shape:
{ "studentName": "Name or empty", "studentId": "ID or empty", "responses": { "1": "A", "2": "B" } }
Keys are question numbers (1 to N); values are the student's answer as a short uppercase string.`;

        const { content: raw, provider } = await chatCompletion(
            [{
                role: 'user',
                content: [
                    { type: 'text', text: prompt },
                    { type: 'image_url', image_url: { url: `data:${mime};base64,${clean64}` } },
                ],
            }],
            { vision: true, maxTokens: 1500, temperature: 0, byok: byok ?? undefined }
        );

        const parsed = parseScanJson(raw || '');
        if (!parsed) {
            /* the model answered but the photo was unreadable — an input
               problem (422), not a provider outage (503) */
            await ticket.refund();
            return res.status(422).json({
                error: 'The reader could not make sense of that sheet — try a sharper, brighter photo.',
            });
        }

        res.setHeader('x-ai-provider', provider);
        return res.status(200).json({ ...parsed, provider });
    } catch (error: any) {
        console.error('Grade Sheet API Error:', error);
        await ticket.refund();
        return res.status(503).json({ error: error.message || 'All AI providers are currently unavailable.' });
    }
}
