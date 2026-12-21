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
    if (parsed.rows.length || positioned.rows.length) {
      const best = positioned.rows.length > parsed.rows.length ? positioned : parsed;
      return { ...best, categoryWeights: { ...parsed.categoryWeights, ...positioned.categoryWeights }, text, usedOcr: false };
    }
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
      if (sparse.rows.length) return { ...sparse, text: '', usedOcr: true };
      // Sparse text is best for borderless HAC tables, but some exports are
      // laid out as a single block. Retry those with Tesseract's table-friendly
      // automatic layout before asking the student to paste anything.
      const automatic = await recognize(PSM.AUTO, 'Retrying OCR');
      return { ...automatic, text: '', usedOcr: true };
    } finally { await worker.terminate(); }
  } finally { await document.destroy(); }
}
