import { expect, test } from 'vitest';
import { detectInputs, oracleIs } from '../../test/helpers/detect';
import { isUtf8 } from './isUtf8';

test('isUtf8 が一致', () => {
  for (const b of detectInputs) expect(isUtf8(b)).toBe(oracleIs(b, 'UTF8'));
});

test('ArrayBuffer と配列の入力も同じ結果', () => {
  const a = new Uint8Array([0xe3, 0x81, 0x82]);
  expect(isUtf8(a.buffer.slice(a.byteOffset, a.byteOffset + a.length) as ArrayBuffer)).toBe(
    isUtf8(a),
  );
  expect(isUtf8(Array.from(a))).toBe(isUtf8(a));
  expect(isUtf8(new Uint8Array())).toBe(false);
});

test('3・4 バイト文字の範囲外・継続バイトの誤りも一致', () => {
  for (const b of [
    [0xe0, 0xa0, 0x80], // 正しい（U+0800）
    [0xe0, 0x80, 0x80], // 冗長な表現
    [0xed, 0x9f, 0xbf], // 正しい（U+D7FF）
    [0xed, 0xa0, 0x80], // サロゲートの範囲
    [0xf0, 0x9f, 0x98, 0x80], // 正しい（U+1F600）
    [0xf0, 0x8f, 0x80, 0x80], // 冗長な表現
    [0xf4, 0x90, 0x80, 0x80], // U+10FFFF を超える
    [0xf0, 0x9f, 0x41, 0x80], // 3 バイト目が継続バイトでない
    [0xf0, 0x9f, 0x98, 0x41], // 4 バイト目が継続バイトでない
    [0xf0, 0x9f, 0x98], // 途中で切れている
    [0xf5, 0x80, 0x80, 0x80], // 先頭バイトとして使えない
  ]) {
    const bytes = Uint8Array.from(b);
    expect(isUtf8(bytes)).toBe(oracleIs(bytes, 'UTF8'));
  }
});
