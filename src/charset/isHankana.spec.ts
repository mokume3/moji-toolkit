import { expect, test } from 'vitest';
import { isHankana } from './isHankana';

/** 設計書（docs/superpowers/specs/2026-11-29-kana-predicates-design.md）の 3 章の範囲 */
const inHankana = (c: number): boolean => c >= 0xff66 && c <= 0xff9f;

test('isHankana は全 BMP の 1 文字で設計書の範囲どおり', () => {
  const wrong: string[] = [];
  for (let c = 0; c <= 0xffff; c++) {
    if (c >= 0xd800 && c <= 0xdfff) continue;
    if (isHankana(String.fromCharCode(c)) !== inHankana(c)) wrong.push(c.toString(16));
  }
  expect(wrong).toEqual([]);
});

test('isHankana は例の文字列で判定する', () => {
  expect(isHankana('ｶﾞｯｺｳ')).toBe(true);
  expect(isHankana('ｶﾞｯｺｳ｡')).toBe(false);
  expect(isHankana('ｶ゙')).toBe(false);
  expect(isHankana('ﾔﾏﾀﾞ ﾀﾛｳ', { allow: ' ' })).toBe(true);
  expect(isHankana('')).toBe(true);
});

test('isHankana は文字列でない str・allow で TypeError', () => {
  expect(() => isHankana(1 as never)).toThrow(TypeError);
  for (const allow of [1, null, ['ｱ']]) {
    expect(() => isHankana('', { allow } as never)).toThrow(TypeError);
  }
});
