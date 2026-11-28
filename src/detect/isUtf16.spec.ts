import { expect, test } from 'vitest';
import { detectInputs, oracleIs } from '../../test/helpers/detect';
import { isUtf16 } from './isUtf16';

test('isUtf16 が一致', () => {
  for (const b of detectInputs) expect(isUtf16(b)).toBe(oracleIs(b, 'UTF16'));
});

test('ArrayBuffer と配列の入力も同じ結果', () => {
  const a = new Uint8Array([0xff, 0xfe, 0x61, 0x00]);
  expect(isUtf16(a.buffer.slice(a.byteOffset, a.byteOffset + a.length) as ArrayBuffer)).toBe(
    isUtf16(a),
  );
  expect(isUtf16(Array.from(a))).toBe(isUtf16(a));
  expect(isUtf16(new Uint8Array())).toBe(false);
});

test('JSDoc の例', () => {
  expect(isUtf16(new Uint8Array([0xff, 0xfe, 0x61, 0x00]))).toBe(true);
  expect(isUtf16(new Uint8Array([0x61]))).toBe(false);
});
