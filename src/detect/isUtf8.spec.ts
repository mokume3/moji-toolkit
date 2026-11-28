import { expect, test } from 'vitest';
import { detectInputs, oracleIs } from '../../test/helpers/detect';
import { isUtf8 } from './isUtf8';

test('isUtf8 が一致', () => {
  for (const b of detectInputs) expect(isUtf8(b)).toBe(oracleIs(b, 'UTF8'));
});

test('ArrayBuffer と配列の入力も同じ結果', () => {
  const a = new Uint8Array([0xe3, 0x81, 0x82]);
  expect(isUtf8(a.buffer.slice(a.byteOffset, a.byteOffset + a.length) as ArrayBuffer)).toBe(
    isUtf8(a),
  );
  expect(isUtf8(Array.from(a))).toBe(isUtf8(a));
  expect(isUtf8(new Uint8Array())).toBe(false);
});

test('JSDoc の例', () => {
  expect(isUtf8(new Uint8Array([0xe3, 0x81, 0x82]))).toBe(true);
  expect(isUtf8(new Uint8Array([0x82, 0xa0]))).toBe(false);
});
