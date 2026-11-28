import { expect, test } from 'vitest';
import { largeUnicodeString, unicodeDecodeInputs } from '../../test/helpers/encoding';
import { oracleDecode } from '../../test/helpers/oracle';
import { decodeUtf16 } from './decodeUtf16';
import { encodeUtf16 } from './encodeUtf16';

test('デコードはランダム入力・途中切れで一致', () => {
  for (const b of unicodeDecodeInputs()) {
    expect(decodeUtf16(b)).toBe(oracleDecode(b, 'UTF16'));
  }
});

test('デコードは大きな入力（チャンク境界超え）で一致', () => {
  const s = largeUnicodeString();
  expect(decodeUtf16(encodeUtf16(s, { bom: 'LE' }))).toBe(s);
});

test('ArrayBuffer / 配列の入力を受け付ける', () => {
  const b = encodeUtf16('あ🍣', { bom: true });
  expect(decodeUtf16(Array.from(b))).toBe('あ🍣');
  expect(decodeUtf16(b.buffer.slice(0) as ArrayBuffer)).toBe('あ🍣');
});

test('JSDoc の例', () => {
  expect(decodeUtf16(new Uint8Array([0xfe, 0xff, 0x00, 0x41]))).toBe('A');
  expect(decodeUtf16(new Uint8Array([0x41, 0x00]))).toBe('A');
});
