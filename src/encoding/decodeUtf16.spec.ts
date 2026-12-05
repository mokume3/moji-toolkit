import { expect, test } from 'vitest';
import {
  largeUnicodeString,
  longUtf16Inputs,
  unicodeDecodeInputs,
} from '../../test/helpers/encoding';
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

test('decodeUtf16 は長い入力の孤立サロゲート・途中の BOM・奇数長でも一致', () => {
  for (const encode of [
    (s) => encodeUtf16(s),
    (s) => encodeUtf16(s, { bom: 'LE' }),
    (s) => encodeUtf16(s, { bom: 'BE' }),
  ] as ((s: string) => Uint8Array)[]) {
    for (const b of longUtf16Inputs(encode)) {
      expect(decodeUtf16(b)).toBe(oracleDecode(b, 'UTF16'));
    }
  }
});
