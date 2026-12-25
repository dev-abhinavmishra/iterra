import { describe, expect, it } from 'vitest';
import { parseScanJson } from './grade-sheet';

describe('parseScanJson', () => {
  it('reads a bare JSON object and normalizes answers', () => {
    const out = parseScanJson('{"studentName":"Ada Lovelace","studentId":"0001","responses":{"1":"a","2":" b ","3":""}}');
    expect(out).toEqual({
      studentName: 'Ada Lovelace',
      studentId: '0001',
      responses: { 1: 'A', 2: 'B' },
    });
  });

  it('pulls the object out of fences and prose', () => {
    const out = parseScanJson('Here you go:\n```json\n{"studentName":"Ada","responses":{"4":"T"}}\n```');
    expect(out).toEqual({ studentName: 'Ada', studentId: undefined, responses: { 4: 'T' } });
  });

  it('drops out-of-range or non-numeric question keys', () => {
    const out = parseScanJson('{"responses":{"0":"A","1":"B","201":"C","x":"D","2":"?"}}');
    expect(out?.responses).toEqual({ 1: 'B', 2: '?' });
  });

  it('returns null when no JSON object can be recovered', () => {
    expect(parseScanJson('plain prose')).toBeNull();
    expect(parseScanJson('{"responses":')).toBeNull();
    expect(parseScanJson('[1,2,3]')).toBeNull();
  });

  it('caps overly long names and ids', () => {
    const out = parseScanJson(JSON.stringify({ studentName: 'n'.repeat(200), studentId: 'i'.repeat(100), responses: {} }));
    expect(out?.studentName).toHaveLength(80);
    expect(out?.studentId).toHaveLength(40);
    expect(out?.responses).toEqual({});
  });
});
