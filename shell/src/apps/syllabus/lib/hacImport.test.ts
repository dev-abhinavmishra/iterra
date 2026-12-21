import { describe, expect, it } from 'vitest';
import { hacIdentity, parseHac, parseHacOcrPages } from './hacImport';

describe('HAC import', () => {
  it('reads markdown copied from HAC, including multiple courses, decimals and extra credit', () => {
    const data = String.raw`[**1223 - 6 Adv Eng 2 M**](https://hac.nisd.net/path#)(Last Updated: 11/20/2026)**AVG 99**
| Date Due | Date Assigned | Assignment | Category | Score | Total Points |
| :-- | :-- | :-- | :-- | :-- | :-- |
| 11/02/2026 | 11/02/2026 | [Othello study guide](https://hac.nisd.net/path# "Title: Assignment&#xA;Category: Formative") | Formative | 100.0 | 100.00 |
| 10/15/2026 |  | [Benchmark](https://hac.nisd.net/path#) | Formative | 85.00 | 100.00 |
[**2801 - 1 Statistics AP M**](https://hac.nisd.net/path#)(Last Updated: 11/19/2026)**AVG 100**
| 11/19/2026 |  | Homework | Formative | 105.0 | 100.00 |
| 11/18/2026 |  | Missing | Formative |  | 100 |
`;
    const result = parseHac(data);
    expect(result.rows).toHaveLength(4);
    expect(result.rows[0]).toMatchObject({ course: '1223 - 6 Adv Eng 2 M', title: 'Othello study guide', due: '2026-11-02', score: 100 });
    expect(result.rows[2]).toMatchObject({ course: '2801 - 1 Statistics AP M', score: 105, total: 100 });
    expect(result.rows[3]).toMatchObject({ course: '2801 - 1 Statistics AP M', title: 'Missing', category: 'Formative', due: '2026-11-18' });
    expect(Number.isNaN(result.rows[3].score)).toBe(true);
    expect(result.skipped).toBe(1);
  });
  it('reads tab-separated clipboard rows and identifies duplicates by course, date, title and category', () => {
    const result = parseHac('1223 - 6 English (Last Updated: 11/20/2026) AVG 99\n11/02/2026\t\tEssay\tSummative\t18\t20');
    expect(result.rows).toHaveLength(1);
    expect(hacIdentity('course', result.rows[0])).toBe(hacIdentity('course', { ...result.rows[0], title: ' essay ' }));
  });
});


it('reads HAC full view assignment and category weights, including zero-weight rows', () => {
  const text = '2801 - 1 Statistics AP M(Last Updated: 11/19/2026)AVG 100\n' +
    '11/19/2026\t \tQuiz CURVED\tFormative\t100.0\t100.00\t2.00\t200.00\t200.0000\t80.78\n' +
    '11/19/2026\t \tQuiz RAW\tFormative\t95.0\t100.00\t0.00\t0.00\t0.0000\t74.71\n' +
    'Categories\nCategory\tStudent Points\tMaximum Points\tPercent\tCategory Weight\tCategory Points\n' +
    'Formative\t2908.0000\t29.00\t100.280%\t40.00\t4011.034400\n' +
    'Summative\t210.0000\t2.00\t105.000%\t60.00\t6300.000000';
  const result = parseHac(text);
  expect(result.rows).toHaveLength(2);
  expect(result.rows[1]).toMatchObject({ assignmentWeight: 0, weightedScore: 0, weightedTotal: 0 });
  expect(result.categoryWeights['2801 - 1 Statistics AP M']).toEqual({ formative: 40, summative: 60 });
});


it('uses OCR positions across page breaks and preserves an N/A possible score', () => {
  const row = (x: number, y: number, text: string) => ['5','1','1','1','1','1',x,y,'40','20','95',text].join('\t');
  const page1 = ['level\tpage', row(100,100,'1234-2'), row(300,100,'AP'), row(360,100,'Math'), row(1000,100,'AVG'), row(300,150,'Assignment'), row(600,150,'Category'), row(800,150,'Score'), row(900,150,'Total'), row(100,200,'11/02/2026'), row(300,200,'Quiz'), row(600,200,'Formative'), row(800,200,'95'), row(900,200,'100')].join('\n');
  const page2 = ['level\tpage', row(100,100,'11/03/2026'), row(300,100,'Bonus'), row(600,100,'Summative'), row(800,100,'7'), row(900,100,'N/A')].join('\n');
  const result = parseHacOcrPages([page1, page2]);
  expect(result.rows).toHaveLength(2);
  expect(result.rows[1]).toMatchObject({ course: '1234 - 2 AP Math', title: 'Bonus', total: null });
});

it('reads full-view OCR assignment and category weights', () => {
  const word = (x: number, y: number, text: string) => ['5','1','1','1','1','1',x,y,'30','20','95',text].join('\t');
  const page = ['level\tpage',
    word(100,100,'1234-1'), word(250,100,'Math'), word(1400,100,'AVG'),
    word(300,150,'Assignment'), word(600,150,'Category'), word(800,150,'Score'), word(900,150,'Total'), word(1000,150,'Weight'),
    word(1100,150,'Weighted'), word(1200,150,'Weighted'), word(1300,150,'Average'),
    word(100,200,'11/02/2026'), word(300,200,'Quiz'), word(600,200,'Formative'), word(800,200,'95'), word(900,200,'100'), word(1000,200,'2'), word(1100,200,'190'), word(1200,200,'200'), word(1300,200,'90'),
    word(100,250,'Categories'),
    word(100,300,'Formative'), word(400,300,'190'), word(500,300,'2'), word(600,300,'95%'), word(700,300,'40'), word(800,300,'3800'),
  ].join('\n');
  const result = parseHacOcrPages([page]);
  expect(result.rows[0]).toMatchObject({ total: 100, assignmentWeight: 2, weightedScore: 190, weightedTotal: 200 });
  expect(result.categoryWeights['1234 - 1 Math']).toEqual({ formative: 40 });
});

it('parses full-view rows when wrapped OCR headers omit Score and Weighted', () => {
  const word = (x: number, y: number, text: string) => ['5','1','1','1','1','1',x,y,'36','14','95',text].join('\t');
  const page = ['level\tpage',
    word(100,100,'1234'), word(160,100,'-'), word(185,100,'1'), word(220,100,'AP'), word(260,100,'Math'), word(1000,100,'AVG'),
    word(300,150,'Assignment'), word(500,160,'Category'), word(700,165,'Weight'), word(900,160,'Total'), word(1000,150,'Average'),
    word(100,200,'11/02/2026'), word(300,200,'Quiz'), word(500,200,'Formative'), word(600,200,'95'), word(650,200,'100'),
    word(700,200,'1'), word(750,200,'95'), word(850,200,'100'), word(1000,200,'95'),
  ].join('\n');
  const result = parseHacOcrPages([page]);
  expect(result.rows).toHaveLength(1);
  expect(result.rows[0]).toMatchObject({ course: '1234 - 1 AP Math', title: 'Quiz', category: 'Formative', score: 95, total: 100, assignmentWeight: 1, weightedScore: 95, weightedTotal: 100 });
});

it('leaves optional full-view grade details undefined in quick-view OCR', () => {
  const word = (x: number, y: number, text: string) => ['5','1','1','1','1','1',x,y,'36','14','95',text].join('\t');
  const page = ['level\tpage', word(100,100,'1234 - 1 Math'), word(900,100,'AVG'),
    word(300,150,'Assignment'), word(500,150,'Category'), word(600,150,'Score'), word(700,150,'Total'),
    word(100,200,'11/02/2026'), word(300,200,'Quiz'), word(500,200,'Formative'), word(600,200,'95'), word(700,200,'100')].join('\n');
  const result = parseHacOcrPages([page]);
  expect(result.rows[0]).toMatchObject({ score: 95, total: 100 });
  expect(result.rows[0].assignmentWeight).toBeUndefined();
  expect(result.rows[0].weightedScore).toBeUndefined();
  expect(result.rows[0].weightedTotal).toBeUndefined();
});
