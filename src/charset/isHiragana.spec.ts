import { expect, test } from 'vitest';
import { isHiragana } from './isHiragana';

/** 設計書（docs/superpowers/specs/2026-11-29-kana-predicates-design.md）の 3 章の範囲 */
const inHiragana = (c: number): boolean =>
  (c >= 0x3041 && c <= 0x3096) || (c >= 0x3099 && c <= 0x309f) || c === 0x30fc;

test('isHiragana は全 BMP の 1 文字で設計書の範囲どおり', () => {
  const wrong: string[] = [];
  for (let c = 0; c <= 0xffff; c++) {
    if (c >= 0xd800 && c <= 0xdfff) continue;
    if (isHiragana(String.fromCharCode(c)) !== inHiragana(c)) wrong.push(c.toString(16));
  }
  expect(wrong).toEqual([]);
});

test('isHiragana は例の文字列で判定する', () => {
  expect(isHiragana('らーめん')).toBe(true);
  expect(isHiragana('がゝ')).toBe(true);
  expect(isHiragana('ひらがな、カタカナ')).toBe(false);
  expect(isHiragana('やまだ たろう', { allow: ' ' })).toBe(true);
  expect(isHiragana('')).toBe(true);
  expect(isHiragana('𛀁')).toBe(false);
});

test('isHiragana は文字列でない str・allow で TypeError', () => {
  expect(() => isHiragana(1 as never)).toThrow(TypeError);
  for (const allow of [1, null, ['あ']]) {
    expect(() => isHiragana('', { allow } as never)).toThrow(TypeError);
  }
});
