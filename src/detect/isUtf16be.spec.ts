import { expect, test } from 'vitest';
import { detectInputs, oracleIs } from '../../test/helpers/detect';
import { isUtf16be } from './isUtf16be';

test('isUtf16be が一致', () => {
  for (const b of detectInputs) expect(isUtf16be(b)).toBe(oracleIs(b, 'UTF16BE'));
});

test('ArrayBuffer と配列の入力も同じ結果', () => {
  const a = new Uint8Array([0xfe, 0xff, 0x00, 0x61]);
  expect(isUtf16be(a.buffer.slice(a.byteOffset, a.byteOffset + a.length) as ArrayBuffer)).toBe(
    isUtf16be(a),
  );
  expect(isUtf16be(Array.from(a))).toBe(isUtf16be(a));
  expect(isUtf16be(new Uint8Array())).toBe(false);
});

test('JSDoc の例', () => {
  expect(isUtf16be(new Uint8Array([0xfe, 0xff, 0x00, 0x61]))).toBe(true);
  expect(isUtf16be(new Uint8Array([0xff, 0xfe, 0x61, 0x00]))).toBe(false);
});
