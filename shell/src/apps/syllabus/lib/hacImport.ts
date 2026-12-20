export interface HacRow {
  course: string;
  title: string;
  due: string;
  category: string;
  score: number;
  total: number | null;
  assignmentWeight?: number;
  weightedScore?: number;
  weightedTotal?: number;
}

const clean = (value: string) => value.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '').trim();
export function hacDate(value: string): string | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const [, m, d, y] = match;
  const parsed = new Date(Number(y), Number(m) - 1, Number(d));
  return parsed.getFullYear() === Number(y) && parsed.getMonth() === Number(m) - 1 && parsed.getDate() === Number(d)
    ? y + '-' + m.padStart(2, '0') + '-' + d.padStart(2, '0') : null;
}
export function parseHac(text: string): { rows: HacRow[]; skipped: number; categoryWeights: Record<string, Record<string, number>> } {
  const rows: HacRow[] = [];
  let course = '';
  let inCategories = false;
  const categoryWeights: Record<string, Record<string, number>> = {};
  let skipped = 0;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const heading = clean(line).match(/(?:^|\s)(\d{3,}\s*-\s*\d+\s+.+?)(?:\s*\(Last Updated:|\s+AVG\s|$)/i);
    if (heading && !line.startsWith('|')) { course = heading[1].trim(); inCategories = false; continue; }
    if (/^Categories\s*$/i.test(line)) { inCategories = true; continue; }
    if (inCategories && course) {
      const parts = line.split(/\t+|\s{2,}/).map(clean).filter(Boolean);
      if (parts.length >= 5 && /^-?\d+(?:\.\d+)?$/.test(parts[parts.length - 2])) {
        const category = parts[0].toLowerCase();
        const weight = Number(parts[parts.length - 2]);
        if (category && weight >= 0 && weight <= 100 && category !== 'total points:') {
          (categoryWeights[course] ??= {})[category] = weight;
        }
      }
      continue;
    }
    let cells = line.startsWith('|') ? line.split('|').slice(1, -1).map(clean) : line.split(/\t|\s{2,}/).map(clean);
    if (cells.length < 6 || !hacDate(cells[0])) continue;
    // Preserve empty Date Assigned cells, which HAC commonly leaves blank.
    const due = hacDate(cells[0]);
    const [title, category, scoreText, totalText] = cells.slice(2, 6);
    const score = scoreText ? Number(scoreText) : Number.NaN, total = /^(?:N\/?A|--?)$/i.test(totalText) ? null : totalText ? Number(totalText) : Number.NaN;
    const optionalNumber = (value?: string) => value && /^\d+(?:\.\d+)?$/.test(value) ? Number(value) : undefined;
    if (!course || !due || !title || !category || !scoreText || !totalText || !Number.isFinite(score) || (total !== null && (!Number.isFinite(total) || total <= 0)) || score < 0) {
      skipped++;
      // Keep date-aligned rows in the review list so an OCR or copy/paste miss
      // can be corrected instead of disappearing behind a count-only warning.
      if (due) rows.push({ course: course || 'Unmatched HAC course', title, due, category, score, total: totalText ? total : Number.NaN, assignmentWeight: optionalNumber(cells[6]), weightedScore: optionalNumber(cells[7]), weightedTotal: optionalNumber(cells[8]) });
      continue;
    }
    rows.push({ course, title, due, category, score, total, assignmentWeight: optionalNumber(cells[6]), weightedScore: optionalNumber(cells[7]), weightedTotal: optionalNumber(cells[8]) });
  }
  return { rows, skipped, categoryWeights };
}
export const hacIdentity = (courseId: string, row: Pick<HacRow, 'title' | 'due' | 'category'>) =>
  [courseId, row.title.trim().toLowerCase(), row.due, row.category.trim().toLowerCase()].join('|');


interface OcrWord { x: number; y: number; text: string }
/** Reconstruct HAC table columns from OCR word positions, including blank Date Assigned cells. */
export function parseHacOcrPages(pages: string[]): { rows: HacRow[]; skipped: number; categoryWeights: Record<string, Record<string, number>> } {
  const rows: HacRow[] = [];
  const categoryWeights: Record<string, Record<string, number>> = {};
  let skipped = 0, course = '';
  let inCategories = false;
  let columns: { title: number; category: number; score: number; total: number; weight?: number; weightedScore?: number; weightedTotal?: number; average?: number } | null = null;
  for (const page of pages) {
    const words: OcrWord[] = page.split(/\r?\n/).slice(1).flatMap(line => {
      const cell = line.split('\t');
      if (cell[0] !== '5' || !cell[11]?.trim()) return [];
      return [{ x: Number(cell[6]), y: Number(cell[7]), text: cell[11].trim() }];
    }).sort((a, b) => a.y - b.y);
    const lines: { y: number; words: OcrWord[] }[] = [];
    for (const word of words) {
      let line = [...lines].reverse().find(candidate => Math.abs(candidate.y - word.y) < 10);
      if (!line) { line = { y: word.y, words: [] }; lines.push(line); }
      line.words.push(word);
    }
    for (const line of lines) {
      const items = line.words.sort((a, b) => a.x - b.x);
      const text = items.map(word => word.text).join(' ');
      const heading = text.match(/(?:^|\s)(\d{3,}[A-Z]*)\s*-?\s*(\d+)\s*([^]*?)\s+AVG\b/i);
      if (heading && !hacDate(items[0]?.text ?? '')) {
        course = (heading[1] + ' - ' + heading[2] + ' ' + heading[3].trim()).trim();
        inCategories = false;
        continue;
      }
      if (/^Categories\s*$/i.test(text)) { inCategories = true; continue; }
      if (inCategories && course) {
        const values = items.map(item => item.text.replace(/,$/, '')).filter(value => /^\d+(?:\.\d+)?%?$/.test(value));
        const name = items[0]?.text.toLowerCase();
        if (values.length >= 5 && name && !/^total$/i.test(name)) {
          const weight = Number(values[values.length - 2]);
          if (Number.isFinite(weight) && weight >= 0 && weight <= 100) (categoryWeights[course] ??= {})[name] = weight;
        }
        continue;
      }
      const find = (pattern: RegExp) => items.find(word => pattern.test(word.text));
      const title = find(/^Assignment$/i), category = find(/^Category$/i), score = find(/^Score$/i), total = find(/^Total$/i);
      if (title && category && score && total) {
        const weight = items.find(word => word.x > total.x && /^Weight$/i.test(word.text));
        const weighted = items.filter(word => word.x > (weight?.x ?? Infinity) && /^Weighted$/i.test(word.text));
        columns = { title: title.x - 12, category: category.x - 12, score: score.x - 12, total: total.x - 12,
          weight: weight && weight.x - 12, weightedScore: weighted[0] && weighted[0].x - 12, weightedTotal: weighted[1] && weighted[1].x - 12,
          average: items.find(word => word.x > (weighted[1]?.x ?? Infinity) && /^Average$/i.test(word.text))?.x };
        continue;
      }
      const dueWord = items.find(word => hacDate(word.text));
      if (!dueWord || !columns || dueWord.x >= columns.title) continue;
      const due = hacDate(dueWord.text)!;
      const inRange = (from: number, to: number) => items.filter(word => word.x >= from && word.x < to).map(word => word.text).filter(t => t !== '|').join(' ').trim();
      const assignment = inRange(columns.title, columns.category);
      const categoryName = inRange(columns.category, columns.score);
      const scoreText = inRange(columns.score, columns.total).replace(',', '.');
      const totalText = inRange(columns.total, columns.weight ?? Infinity).replace(',', '.');
      const numericScore = /^\d+(?:\.\d+)?$/.test(scoreText) ? Number(scoreText) : NaN;
      const numericTotal = /^(?:N\/?A|--?)$/i.test(totalText) ? null : /^\d+(?:\.\d+)?$/.test(totalText) ? Number(totalText) : NaN;
      const optional = (from?: number, to = Infinity) => {
        if (from === undefined) return undefined;
        const value = inRange(from, to).replace(',', '.');
        return /^\d+(?:\.\d+)?$/.test(value) ? Number(value) : undefined;
      };
      if (!course || !assignment || !categoryName || !Number.isFinite(numericScore) || (numericTotal !== null && (!Number.isFinite(numericTotal) || numericTotal <= 0))) {
        skipped++;
        rows.push({ course: course || 'Unmatched HAC course', title: assignment, due, category: categoryName, score: numericScore, total: totalText ? numericTotal : Number.NaN,
          assignmentWeight: optional(columns.weight, columns.weightedScore), weightedScore: optional(columns.weightedScore, columns.weightedTotal), weightedTotal: optional(columns.weightedTotal, columns.average) });
        continue;
      }
      rows.push({ course, title: assignment, due, category: categoryName, score: numericScore, total: numericTotal,
        assignmentWeight: optional(columns.weight, columns.weightedScore), weightedScore: optional(columns.weightedScore, columns.weightedTotal), weightedTotal: optional(columns.weightedTotal, columns.average) });
    }
  }
  return { rows, skipped, categoryWeights };
}
