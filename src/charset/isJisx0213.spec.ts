import { expect, test } from 'vitest';
import { countBmp } from '../../test/helpers/charset';
import { JISX0213_SEQUENCES } from '../_internal/charset/generated/jis-charsets';
import { isJisx0208 } from './isJisx0208';
import { isJisx0213 } from './isJisx0213';

/** U+10000〜U+10FFFF のうち、isJisx0213 が真になる数 */
function countAstralIn0213(): number {
  let n = 0;
  for (let c = 0x10000; c <= 0x10ffff; c++) {
    if (isJisx0213(String.fromCodePoint(c))) n++;
  }
  return n;
}

test('isJisx0213 counts', () => {
  expect(countAstralIn0213()).toBe(303);
  expect(countBmp((s) => isJisx0213(s)) + countAstralIn0213()).toBe(11216);
  expect(countBmp((s) => isJisx0213(s, { asciiForms: true })) + countAstralIn0213()).toBe(11310);
});

test('0208 is a subset of 0213', () => {
  const missing: number[] = [];
  for (let c = 0; c <= 0xffff; c++) {
    if (c >= 0xd800 && c <= 0xdfff) continue;
    const s = String.fromCharCode(c);
    if (isJisx0208(s, { asciiForms: true }) && !isJisx0213(s, { asciiForms: true }))
      missing.push(c);
  }
  expect(missing).toEqual([]);
});

test('0213 members', () => {
  for (const s of ['﨑', '𠮟', '𩸽', '①', '㈱', '丂', '俱', '吞', '☃', 'ä', 'か゚', '˩˥', '̀']) {
    expect(isJisx0213(s)).toBe(true);
  }
  for (const s of ['髙', 'ｱ', ' ', '\n']) expect(isJisx0213(s)).toBe(false);
});

test('surrogate pairs and sequences mixed', () => {
  expect(isJisx0213('𠮟か゚山')).toBe(true);
});

test('sequence second half alone', () => {
  expect(isJisx0213('゚')).toBe(false);
  expect(isJisx0213('゚か')).toBe(false);
});

test('lone surrogates in 0213', () => {
  expect(isJisx0213('山\uD842')).toBe(false);
});

test('0213 ascii forms follow the option', () => {
  expect(isJisx0213("'")).toBe(false);
  expect(isJisx0213("'", { asciiForms: true })).toBe(true);
  expect(isJisx0213('～〜＂＇')).toBe(true);
});

test('isJisx0213 は並びの 1 単位目がどれも単独でも含まれる（並びを表で外れたときだけ調べる前提）', () => {
  for (const seq of JISX0213_SEQUENCES) {
    expect(isJisx0213(seq.charAt(0))).toBe(true);
  }
});

test('isJisx0213 は並びの字と結合用の字を混ぜた文字列で、並びを先に読む判定と一致', () => {
  const sequences = new Set(JISX0213_SEQUENCES);
  /** 先頭から、2 単位の並びを優先して読む判定（以前の実装と同じ読み方） */
  const reference = (s: string): boolean => {
    for (let i = 0; i < s.length; i++) {
      if (i + 1 < s.length && sequences.has(s.slice(i, i + 2))) {
        i++;
        continue;
      }
      if (!isJisx0213(s.charAt(i))) return false;
    }
    return true;
  };
  const pool = [
    ...new Set(JISX0213_SEQUENCES.flatMap((seq) => [seq.charAt(0), seq.charAt(1)])),
    'あ',
    'A',
    '髙',
  ];
  let seed = 1;
  const next = (): number => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  const mismatches: string[] = [];
  for (let k = 0; k < 20000; k++) {
    let s = '';
    const len = next() % 6;
    for (let j = 0; j < len; j++) s += pool[next() % pool.length];
    if (isJisx0213(s) !== reference(s)) mismatches.push(s);
  }
  expect(mismatches).toEqual([]);
});
