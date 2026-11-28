import { expect, test } from 'vitest';
import { detectInputs, oracleIs } from '../../test/helpers/detect';
import { isAscii } from './isAscii';

test('isAscii が一致', () => {
  for (const b of detectInputs) expect(isAscii(b)).toBe(oracleIs(b, 'ASCII'));
});

test('ArrayBuffer と配列の入力も同じ結果', () => {
  const a = new Uint8Array([0x61, 0x62]);
  expect(isAscii(a.buffer.slice(a.byteOffset, a.byteOffset + a.length) as ArrayBuffer)).toBe(
    isAscii(a),
  );
  expect(isAscii(Array.from(a))).toBe(isAscii(a));
  expect(isAscii(new Uint8Array())).toBe(false);
});

test('JSDoc の例', () => {
  expect(isAscii(new Uint8Array([0x61, 0x62]))).toBe(true);
  expect(isAscii(new Uint8Array([0x82, 0xa0]))).toBe(false);
});
