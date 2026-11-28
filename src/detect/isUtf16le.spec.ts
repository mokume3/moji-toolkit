import { expect, test } from 'vitest';
import { detectInputs, oracleIs } from '../../test/helpers/detect';
import { isUtf16le } from './isUtf16le';

test('isUtf16le が一致', () => {
  for (const b of detectInputs) expect(isUtf16le(b)).toBe(oracleIs(b, 'UTF16LE'));
});

test('ArrayBuffer と配列の入力も同じ結果', () => {
  const a = new Uint8Array([0xff, 0xfe, 0x61, 0x00]);
  expect(isUtf16le(a.buffer.slice(a.byteOffset, a.byteOffset + a.length) as ArrayBuffer)).toBe(
    isUtf16le(a),
  );
  expect(isUtf16le(Array.from(a))).toBe(isUtf16le(a));
  expect(isUtf16le(new Uint8Array())).toBe(false);
});

test('JSDoc の例', () => {
  expect(isUtf16le(new Uint8Array([0xff, 0xfe, 0x61, 0x00]))).toBe(true);
  expect(isUtf16le(new Uint8Array([0xfe, 0xff, 0x00, 0x61]))).toBe(false);
});
