import { expect, test } from 'vitest';
import { isKatakana } from './isKatakana';

/** 設計書（docs/superpowers/specs/2026-11-29-kana-predicates-design.md）の 3 章の範囲 */
const inKatakana = (c: number): boolean =>
  (c >= 0x30a1 && c <= 0x30fa) ||
  (c >= 0x30fc && c <= 0x30ff) ||
  (c >= 0x31f0 && c <= 0x31ff) ||
  (c >= 0x3099 && c <= 0x309c);

test('isKatakana は全 BMP の 1 文字で設計書の範囲どおり', () => {
  const wrong: string[] = [];
  for (let c = 0; c <= 0xffff; c++) {
    if (c >= 0xd800 && c <= 0xdfff) continue;
    if (isKatakana(String.fromCharCode(c)) !== inKatakana(c)) wrong.push(c.toString(16));
  }
  expect(wrong).toEqual([]);
});

test('isKatakana は例の文字列で判定する', () => {
  expect(isKatakana('ハーバー')).toBe(true);
  expect(isKatakana('ヤマダ　タロウ')).toBe(false);
  expect(isKatakana('ヤマダ　タロウ', { allow: '　' })).toBe(true);
  expect(isKatakana('カ゚')).toBe(true);
  expect(isKatakana('ヴァイオリン・ソナタ')).toBe(false);
  expect(isKatakana('')).toBe(true);
  expect(isKatakana('𠮟')).toBe(false);
});

test('isKatakana は allow をコードポイント単位で照らし合わせる', () => {
  expect(isKatakana('スシ🍣', { allow: '🍣' })).toBe(true);
  expect(isKatakana('スシ\ud83c', { allow: '\ud83c' })).toBe(true);
  expect(isKatakana('スシ🍣', { allow: '\ud83c' })).toBe(false);
  expect(isKatakana('スシ\ud83c', { allow: '🍣' })).toBe(false);
  for (const options of [undefined, {}, { allow: undefined }, { allow: '' }]) {
    expect(isKatakana('ア イ', options)).toBe(false);
  }
});

test('isKatakana は文字列でない str・allow で TypeError', () => {
  expect(() => isKatakana(1 as never)).toThrow(TypeError);
  // str が true で終わる場合（空文字列）でも、allow の検査は先に行う
  for (const allow of [1, null, ['ア']]) {
    expect(() => isKatakana('', { allow } as never)).toThrow(TypeError);
  }
});
