import { expect, test } from 'vitest';
import {
  largeUnicodeString,
  longUtf16Inputs,
  unicodeDecodeInputs,
} from '../../test/helpers/encoding';
import { oracleDecode } from '../../test/helpers/oracle';
import { decodeUtf16be } from './decodeUtf16be';
import { encodeUtf16be } from './encodeUtf16be';

test('デコードはランダム入力・途中切れで一致', () => {
  for (const b of unicodeDecodeInputs()) {
    expect(decodeUtf16be(b)).toBe(oracleDecode(b, 'UTF16BE'));
  }
});

test('デコードは大きな入力（チャンク境界超え）で一致', () => {
  const s = largeUnicodeString();
  expect(decodeUtf16be(encodeUtf16be(s))).toBe(s);
});

test('ArrayBuffer / 配列の入力を受け付ける', () => {
  const b = encodeUtf16be('あ🍣');
  expect(decodeUtf16be(Array.from(b))).toBe('あ🍣');
  expect(decodeUtf16be(b.buffer.slice(0) as ArrayBuffer)).toBe('あ🍣');
});

test('decodeUtf16be は長い入力の孤立サロゲート・途中の BOM・奇数長でも一致', () => {
  for (const b of longUtf16Inputs(encodeUtf16be)) {
    expect(decodeUtf16be(b)).toBe(oracleDecode(b, 'UTF16BE'));
  }
});
