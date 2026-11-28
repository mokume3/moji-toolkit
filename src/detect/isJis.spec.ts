import { expect, test } from 'vitest';
import { detectInputs, oracleIs } from '../../test/helpers/detect';
import { isJis } from './isJis';

test('isJis が一致', () => {
  for (const b of detectInputs) expect(isJis(b)).toBe(oracleIs(b, 'JIS'));
});

test('ArrayBuffer と配列の入力も同じ結果', () => {
  const a = new Uint8Array([0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42]);
  expect(isJis(a.buffer.slice(a.byteOffset, a.byteOffset + a.length) as ArrayBuffer)).toBe(
    isJis(a),
  );
  expect(isJis(Array.from(a))).toBe(isJis(a));
  expect(isJis(new Uint8Array())).toBe(false);
});

test('JSDoc の例', () => {
  expect(isJis(new Uint8Array([0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42]))).toBe(true);
  expect(isJis(new Uint8Array([0x61]))).toBe(false);
});
