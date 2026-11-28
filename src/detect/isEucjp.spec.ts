import { expect, test } from 'vitest';
import { detectInputs, oracleIs } from '../../test/helpers/detect';
import { isEucjp } from './isEucjp';

test('isEucjp が一致', () => {
  for (const b of detectInputs) expect(isEucjp(b)).toBe(oracleIs(b, 'EUCJP'));
});

test('ArrayBuffer と配列の入力も同じ結果', () => {
  const a = new Uint8Array([0xa4, 0xa2]);
  expect(isEucjp(a.buffer.slice(a.byteOffset, a.byteOffset + a.length) as ArrayBuffer)).toBe(
    isEucjp(a),
  );
  expect(isEucjp(Array.from(a))).toBe(isEucjp(a));
  expect(isEucjp(new Uint8Array())).toBe(false);
});
