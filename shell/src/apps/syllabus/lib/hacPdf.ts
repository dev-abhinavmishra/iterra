import workerUrl from 'tesseract.js/dist/worker.min.js?url';
import coreUrl from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';
import { parseHac, parseHacOcrPages } from './hacImport';

function validRows(result: ReturnType<typeof parseHac>) {
  return result.rows.filter(row => !!row.title && !!row.category && Number.isFinite(row.score) && row.score >= 0 && (row.total === null || (Number.isFinite(row.total) && row.total > 0))).length;
}
function moreComplete(a: ReturnType<typeof parseHac>, b: ReturnType<typeof parseHac>) {
  const aValid = validRows(a), bValid = validRows(b);
  if (aValid !== bValid) return aValid > bValid ? a : b;
  if (a.skipped !== b.skipped) return a.skipped < b.skipped ? a : b;
  return a.rows.length >= b.rows.length ? a : b;
}

/** OCR stays in the browser; only same-origin engine and language assets are fetched. */
export async function readHacPdf(file: File, progress: (message: string) => void) {
  const pdfjs = await import('pdfjs-dist');
  const pdfWorker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker.default;
  const document = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  try {
    const textPages: string[] = [];
    const positionedPages: string[] = [];
    for (let i = 1; i <= document.numPages; i++) {
      const page = await document.getPage(i);
      const content = await page.getTextContent();
      const lines = new Map<number, { x: number; text: string }[]>();
      const positioned = ['level\tpage'];
      for (const item of content.items) {
        if (!('str' in item) || !item.str.trim()) continue;
        const y = Math.round(item.transform[5] / 3) * 3;
        lines.set(y, [...(lines.get(y) ?? []), { x: item.transform[4], text: item.str }]);
        // Use the same column-aware parser as OCR so an empty Date Assigned
        // column does not shift the scores in a printed PDF.
        for (const match of item.str.matchAll(/\S+/g)) {
          const x = (item.transform[4] + item.width * (match.index ?? 0) / item.str.length) * 3;
          positioned.push(['5', '1', '1', '1', '1', '1', Math.round(x), Math.round(-item.transform[5] * 3), '0', '0', '100', match[0]].join('\t'));
        }
      }
      textPages.push([...lines].sort((a, b) => b[0] - a[0]).map(([, items]) => items.sort((a,b) => a.x-b.x).map(item => item.text).join('  ')).join('\n'));
      positionedPages.push(positioned.join('\n'));
    }
    const text = textPages.join('\n');
    const parsed = parseHac(text);
    const positioned = parseHacOcrPages(positionedPages);
    const textBest = moreComplete(parsed, positioned);
    if (validRows(textBest) > 0 && textBest.skipped === 0) return { ...textBest, categoryWeights: { ...parsed.categoryWeights, ...positioned.categoryWeights }, text, usedOcr: false };
    progress('Preparing OCR on this device…');
    const { createWorker, PSM } = await import('tesseract.js');
    const worker = await createWorker('eng', 1, { workerPath: workerUrl, corePath: coreUrl, langPath: new URL(import.meta.env.BASE_URL + 'ocr', window.location.origin).href, cacheMethod: 'none' });
    try {
      const recognize = async (mode: NonNullable<Parameters<typeof worker.setParameters>[0]['tessedit_pageseg_mode']>, pass: string) => {
        await worker.setParameters({ tessedit_pageseg_mode: mode, preserve_interword_spaces: '1' });
        const pages: string[] = [];
        for (let i = 1; i <= document.numPages; i++) {
          progress(`${pass} · reading page ${i} of ${document.numPages}…`);
          const page = await document.getPage(i);
          const viewport = page.getViewport({ scale: 3 });
          const canvas = window.document.createElement('canvas');
          canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
          const context = canvas.getContext('2d');
          if (!context) throw new Error('Canvas is unavailable');
          try {
            await page.render({ canvasContext: context, viewport }).promise;
            const result = await worker.recognize(canvas, {}, { tsv: true, text: true });
            pages.push(result.data.tsv ?? '');
          } finally { canvas.width = 0; canvas.height = 0; }
        }
        return parseHacOcrPages(pages);
      };
      const sparse = await recognize(PSM.SPARSE_TEXT, 'OCR');
      if (validRows(sparse) > 0 && sparse.skipped === 0) {
        const best = moreComplete(textBest, sparse);
        return { ...best, categoryWeights: { ...textBest.categoryWeights, ...sparse.categoryWeights }, text, usedOcr: true };
      }
      // Sparse text is best for borderless HAC tables, but some exports are
      // laid out as a single block. Also retry partial reads so a missed column
      // heading or badly grouped page does not silently drop scored rows.
      const automatic = await recognize(PSM.AUTO, 'Retrying OCR');
      const best = moreComplete(moreComplete(textBest, sparse), automatic);
      return { ...best, categoryWeights: { ...textBest.categoryWeights, ...sparse.categoryWeights, ...automatic.categoryWeights }, text, usedOcr: true };
    } finally { await worker.terminate(); }
  } finally { await document.destroy(); }
}
