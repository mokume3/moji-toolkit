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

test('BOM だけで判定する（BE と LE の両方）', () => {
  for (const b of [
    [0x00, 0x00, 0xfe, 0xff],
    [0xff, 0xfe, 0x00, 0x00],
  ]) {
    const bytes = Uint8Array.from(b);
    expect(isUtf32(bytes)).toBe(oracleIs(bytes, 'UTF32'));
  }
});
