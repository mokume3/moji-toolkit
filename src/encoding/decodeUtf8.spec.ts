import { expect, test } from 'vitest';
import { largeUnicodeString, unicodeDecodeInputs } from '../../test/helpers/encoding';
import { oracleDecode, oracleEncode } from '../../test/helpers/oracle';
import { decodeUtf8 } from './decodeUtf8';
import { encodeUtf8 } from './encodeUtf8';

test('デコードはランダム入力・途中切れで一致', () => {
  for (const b of unicodeDecodeInputs()) {
    expect(decodeUtf8(b)).toBe(oracleDecode(b, 'UTF8'));
  }
});

test('デコードは大きな入力（チャンク境界超え）で一致', () => {
  const s = largeUnicodeString();
  expect(decodeUtf8(encodeUtf8(s))).toBe(oracleDecode(oracleEncode(s, 'UTF8'), 'UTF8'));
});

test('ArrayBuffer / 配列の入力を受け付ける', () => {
  const b = oracleEncode('あ🍣', 'UTF8');
  expect(decodeUtf8(Array.from(b))).toBe('あ🍣');
  expect(decodeUtf8(b.buffer.slice(0) as ArrayBuffer)).toBe('あ🍣');
});

test('JSDoc の例', () => {
  expect(decodeUtf8(new Uint8Array([0xe3, 0x81, 0x82]))).toBe('あ');
});
