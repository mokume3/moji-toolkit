import { expect, test } from 'vitest';
import { detectInputs, oracleIs } from '../../test/helpers/detect';
import { isSjis } from './isSjis';

test('isSjis が一致', () => {
  for (const b of detectInputs) expect(isSjis(b)).toBe(oracleIs(b, 'SJIS'));
});

test('ArrayBuffer と配列の入力も同じ結果', () => {
  const a = new Uint8Array([0x82, 0xa0]);
  expect(isSjis(a.buffer.slice(a.byteOffset, a.byteOffset + a.length) as ArrayBuffer)).toBe(
    isSjis(a),
  );
  expect(isSjis(Array.from(a))).toBe(isSjis(a));
  expect(isSjis(new Uint8Array())).toBe(false);
});
