import { expect, test } from 'vitest';
import { addToBitset, createBmpBitset, matchesAll } from '../src/_internal/charset/bitset';
import {
  JISX0208_EXTRA,
  JISX0212_EXTRA,
  JISX0213_ONLY,
  JISX0213_SEQUENCES,
} from '../src/_internal/charset/generated/jis-charsets';
import { packCodePoints, unpackCodePoints } from '../src/_internal/charset/pack';

test('packCodePoints / unpackCodePoints round-trip', () => {
  const cps = [0x20, 0x7e, 0x3000, 0x4e00, 0xfa11, 0x20b9f, 0x2a6b2];
  expect(unpackCodePoints(packCodePoints(cps))).toEqual(cps);
  expect(unpackCodePoints(packCodePoints([]))).toEqual([]);
});

test('packCodePoints は昇順でない並びを RangeError で断る', () => {
  expect(() => packCodePoints([0x3042, 0x3041])).toThrow(RangeError);
});

test('generated 0213 data has the spec counts', () => {
  const only = unpackCodePoints(JISX0213_ONLY);
  expect(only).toHaveLength(4332);
  expect(only.filter((c) => c > 0xffff)).toHaveLength(303);
  // only は昇順なので、ASCII の範囲はそのまま昇順で並ぶ
  expect(only.filter((c) => c < 0x80)).toEqual([0x22, 0x27, 0x2d, 0x7e]);
  expect(JISX0213_SEQUENCES).toHaveLength(25);
  expect(JISX0213_SEQUENCES).toContain('か゚');
  expect(JISX0213_SEQUENCES).toContain('˩˥');
  // matchesAll は並びの 2 単位目がこの 5 種類のときだけ並びを調べる
  const seconds = new Set(JISX0213_SEQUENCES.map((s) => s.charCodeAt(1)));
  expect(seconds).toEqual(new Set([0x2e5, 0x2e9, 0x300, 0x301, 0x309a]));
});

test('0208 / 0212 extra forms', () => {
  // ASCII の範囲外の別形は 9 字
  expect(JISX0208_EXTRA.filter((c) => c >= 0x80)).toEqual([
    0xa2, 0xa3, 0xa5, 0xac, 0x2014, 0x2016, 0x203e, 0x2212, 0x301c,
  ]);
  expect(JISX0208_EXTRA.filter((c) => c < 0x80)).toHaveLength(90);
  expect(JISX0212_EXTRA).toEqual([0xff5e]);
});

test('matchesAll with extra (astral and sequences)', () => {
  const bits = createBmpBitset();
  addToBitset(bits, 0x3042);
  addToBitset(bits, 0x3099);
  const extra = { astral: new Set([0x20b9f]), sequences: new Set(['か゚']) };
  expect(matchesAll('あ𠮟', bits, false, extra)).toBe(true);
  expect(matchesAll('あ𠮟', bits, false)).toBe(false);
  expect(matchesAll('か゚あ', bits, false, extra)).toBe(true);
  expect(matchesAll('か', bits, false, extra)).toBe(false);
  expect(matchesAll('\uD842', bits, false, extra)).toBe(false);
  expect(matchesAll('\uD842あ', bits, false, extra)).toBe(false);
});

test('sequence lookup only when a unit is not in the bitset', () => {
  const bits = createBmpBitset();
  for (const c of [0x3042, 0x304b, 0x309a, 0x300, 0x301, 0x2e5, 0x2e9, 0x61]) addToBitset(bits, c);
  const sequences = new Set(['か゚', 'a\u0300', '\u02e5\u02e9']);
  // 並びに入っているもの
  expect(matchesAll('か゚a\u0300\u02e5\u02e9', bits, true, { sequences })).toBe(true);
  // 2 単位目のビットが立っておらず、並びにも入っていなければ false
  const bare = createBmpBitset();
  addToBitset(bare, 0x3042);
  expect(matchesAll('あ\u309a', bare, false, { sequences })).toBe(false);
  // 2 単位目のビットが立っていなくても、単独で含まれた直前の単位と並びになれば true
  addToBitset(bare, 0x304b);
  expect(matchesAll('か゚', bare, false, { sequences })).toBe(true);
  // 1 単位目のビットが立っていなくても、次の単位と並びになれば true
  const empty = createBmpBitset();
  expect(matchesAll('か゚', empty, false, { sequences })).toBe(true);
  // 並びの 2 単位目として読んだ単位は、次の単位と組ませない（先頭から並びを優先して読むのと同じ）
  const chain = new Set(['ab', 'bc']);
  expect(matchesAll('abc', empty, true, { sequences: chain })).toBe(false);
  expect(matchesAll('bc', empty, true, { sequences: chain })).toBe(true);
});
