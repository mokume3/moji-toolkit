import { expect, test } from 'vitest';
import {
  largeUnicodeString,
  longUtf16Inputs,
  unicodeDecodeInputs,
} from '../../test/helpers/encoding';
import { oracleDecode } from '../../test/helpers/oracle';
import { decodeUtf16le } from './decodeUtf16le';
import { encodeUtf16le } from './encodeUtf16le';

test('デコードはランダム入力・途中切れで一致', () => {
  for (const b of unicodeDecodeInputs()) {
    expect(decodeUtf16le(b)).toBe(oracleDecode(b, 'UTF16LE'));
  }
});

test('デコードは大きな入力（チャンク境界超え）で一致', () => {
  const s = largeUnicodeString();
  expect(decodeUtf16le(encodeUtf16le(s))).toBe(s);
});

test('ArrayBuffer / 配列の入力を受け付ける', () => {
  const b = encodeUtf16le('あ🍣');
  expect(decodeUtf16le(Array.from(b))).toBe('あ🍣');
  expect(decodeUtf16le(b.buffer.slice(0) as ArrayBuffer)).toBe('あ🍣');
});

test('decodeUtf16le は長い入力の孤立サロゲート・途中の BOM・奇数長でも一致', () => {
  for (const b of longUtf16Inputs(encodeUtf16le)) {
    expect(decodeUtf16le(b)).toBe(oracleDecode(b, 'UTF16LE'));
  }
});
