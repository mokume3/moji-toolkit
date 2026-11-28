import { expect, test } from 'vitest';
import { detectInputs, oracleIs } from '../../test/helpers/detect';
import { isUtf32 } from './isUtf32';

test('isUtf32 が一致', () => {
  for (const b of detectInputs) expect(isUtf32(b)).toBe(oracleIs(b, 'UTF32'));
});

test('ArrayBuffer と配列の入力も同じ結果', () => {
  const a = new Uint8Array([0x00, 0x00, 0xfe, 0xff]);
  expect(isUtf32(a.buffer.slice(a.byteOffset, a.byteOffset + a.length) as ArrayBuffer)).toBe(
    isUtf32(a),
  );
  expect(isUtf32(Array.from(a))).toBe(isUtf32(a));
  expect(isUtf32(new Uint8Array())).toBe(false);
});

test('JSDoc の例', () => {
  expect(isUtf32(new Uint8Array([0x00, 0x00, 0xfe, 0xff]))).toBe(true);
  expect(isUtf32(new Uint8Array([0x61]))).toBe(false);
});
