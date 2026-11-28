import { expect, test } from 'vitest';
import { detectInputs, oracleIs } from '../../test/helpers/detect';
import { isBinary } from './isBinary';

test('isBinary が一致', () => {
  for (const b of detectInputs) expect(isBinary(b)).toBe(oracleIs(b, 'BINARY'));
});

test('ArrayBuffer と配列の入力も同じ結果', () => {
  const a = new Uint8Array([0x00, 0x61]);
  expect(isBinary(a.buffer.slice(a.byteOffset, a.byteOffset + a.length) as ArrayBuffer)).toBe(
    isBinary(a),
  );
  expect(isBinary(Array.from(a))).toBe(isBinary(a));
  expect(isBinary(new Uint8Array())).toBe(false);
});

test('JSDoc の例', () => {
  expect(isBinary(new Uint8Array([0x00, 0x61]))).toBe(true);
  expect(isBinary(new Uint8Array([0x61, 0x62]))).toBe(false);
});
