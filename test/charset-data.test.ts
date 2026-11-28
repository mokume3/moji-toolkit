import { expect, test } from 'vitest';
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
