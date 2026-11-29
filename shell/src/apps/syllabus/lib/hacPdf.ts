import workerUrl from 'tesseract.js/dist/worker.min.js?url';
import coreUrl from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';
import { parseHac, parseHacOcrPages } from './hacImport';

/** OCR stays in the browser; only same-origin engine and language assets are fetched. */
export async function readHacPdf(file: File, progress: (message: string) => void) {
  const pdfjs = await import('pdfjs-dist');
  const pdfWorker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker.default;
  const document = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  try {
    const textPages: string[] = [];
    for (let i = 1; i <= document.numPages; i++) {
      const page = await document.getPage(i);
      const content = await page.getTextContent();
      const lines = new Map<number, { x: number; text: string }[]>();
      for (const item of content.items) {
        if (!('str' in item) || !item.str.trim()) continue;
        const y = Math.round(item.transform[5] / 3) * 3;
        lines.set(y, [...(lines.get(y) ?? []), { x: item.transform[4], text: item.str }]);
      }
      textPages.push([...lines].sort((a, b) => b[0] - a[0]).map(([, items]) => items.sort((a,b) => a.x-b.x).map(item => item.text).join('  ')).join('\n'));
    }
    const text = textPages.join('\n');
    const parsed = parseHac(text);
    if (parsed.rows.length) return { ...parsed, text, usedOcr: false };
    progress('Preparing OCR on this device…');
    const { createWorker, PSM } = await import('tesseract.js');
    const worker = await createWorker('eng', 1, { workerPath: workerUrl, corePath: coreUrl, langPath: new URL(import.meta.env.BASE_URL + 'ocr', window.location.origin).href, cacheMethod: 'none' });
    try {
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
      const pages: string[] = [];
      for (let i = 1; i <= document.numPages; i++) {
        progress('Reading page ' + i + ' of ' + document.numPages + '…');
        const page = await document.getPage(i);
        const viewport = page.getViewport({ scale: 3 });
        const canvas = window.document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas is unavailable');
        await page.render({ canvasContext: context, viewport }).promise;
        const result = await worker.recognize(canvas, {}, { tsv: true, text: true });
        pages.push(result.data.tsv ?? '');
        canvas.width = 0; canvas.height = 0;
      }
      return { ...parseHacOcrPages(pages), categoryWeights: {}, text: '', usedOcr: true };
    } finally { await worker.terminate(); }
  } finally { await document.destroy(); }
}
