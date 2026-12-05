import { expect, test } from 'vitest';
import { countBmp } from '../../test/helpers/charset';
import { isJisLevel1 } from './isJisLevel1';
import { isJisLevel2 } from './isJisLevel2';
import { isJisx0208 } from './isJisx0208';

test('isJisLevel2 は既定で第 2 水準までの 6,355 字、only で第 2 水準の 3,390 字を true にする', () => {
  expect(countBmp((s) => isJisLevel2(s))).toBe(6355);
  expect(countBmp((s) => isJisLevel2(s, { only: true }))).toBe(3390);
});

test('isJisLevel2 の only は、第 2 水準までのうち第 1 水準でないものと一致する', () => {
  const wrong: string[] = [];
  for (let c = 0; c <= 0xffff; c++) {
    if (c >= 0xd800 && c <= 0xdfff) continue;
    const s = String.fromCharCode(c);
    const expected = isJisLevel2(s) && !isJisLevel1(s);
    if (isJisLevel2(s, { only: true }) !== expected) wrong.push(c.toString(16));
    // 第 2 水準までの漢字は、どれも JIS X 0208 に含まれる
    if (isJisLevel2(s) && !isJisx0208(s)) wrong.push(c.toString(16));
  }
  expect(wrong).toEqual([]);
});

test('isJisLevel2 は 48 区の先頭から 84 区の末尾までを第 2 水準として扱う', () => {
  // 弌 48-01 が第 2 水準の先頭、熙 84-06 が末尾。腕 47-51 は第 1 水準の末尾
  for (const s of ['弌', '凜', '熙']) {
    expect(isJisLevel2(s)).toBe(true);
    expect(isJisLevel2(s, { only: true })).toBe(true);
  }
  expect(isJisLevel2('腕')).toBe(true);
  expect(isJisLevel2('腕', { only: true })).toBe(false);
});

test('isJisLevel2 は JIS X 0208 の非漢字とほかの集合の漢字を含まない', () => {
  for (const s of ['あ', 'ア', '々', '〇', '﨑', '髙', '丂', '𠮟', 'A', 'Ａ', '　']) {
    expect(isJisLevel2(s)).toBe(false);
    expect(isJisLevel2(s, { only: true })).toBe(false);
  }
});

test('isJisLevel2 は第 1 水準と第 2 水準が混ざった文字列を、既定で true、only で false にする', () => {
  expect(isJisLevel2('山田凜')).toBe(true);
  expect(isJisLevel2('山田凜', { only: true })).toBe(false);
  expect(isJisLevel2('凜熙', { only: true })).toBe(true);
  expect(isJisLevel2('山田', { only: false })).toBe(true);
  expect(isJisLevel2('山田', { only: undefined })).toBe(true);
  expect(isJisLevel2('')).toBe(true);
  expect(isJisLevel2('', { only: true })).toBe(true);
});

test('isJisLevel2 は allow の文字も含める', () => {
  expect(isJisLevel2('山田　凜', { allow: '　' })).toBe(true);
  expect(isJisLevel2('凜　熙', { allow: '　', only: true })).toBe(true);
  expect(isJisLevel2('山　凜', { allow: '　', only: true })).toBe(false);
  // allow に第 1 水準の漢字を渡せば、only でも含める
  expect(isJisLevel2('山凜', { allow: '山', only: true })).toBe(true);
  expect(isJisLevel2('𠮟凜', { allow: '𠮟' })).toBe(true);
});

test('isJisLevel2 は allow をコードポイント単位で照らし合わせる', () => {
  expect(isJisLevel2('凜\ud842', { allow: '\ud842', only: true })).toBe(true);
  expect(isJisLevel2('凜𠮟', { allow: '\ud842' })).toBe(false);
  expect(isJisLevel2('凜\ud842', { allow: '𠮟' })).toBe(false);
});

test('isJisLevel2 は孤立したサロゲートと制御文字を含めない', () => {
  expect(isJisLevel2('凜\uD842')).toBe(false);
  expect(isJisLevel2('\uDC00凜', { only: true })).toBe(false);
  expect(isJisLevel2('凜\t')).toBe(false);
});

test('isJisLevel2 は引数の型が違えば TypeError を投げる', () => {
  expect(() => isJisLevel2(null as any)).toThrow(/moji-toolkit: expected a string but got null\./);
  for (const allow of [1, null, ['凜']]) {
    expect(() => isJisLevel2('', { allow } as never)).toThrow(TypeError);
    expect(() => isJisLevel2('', { allow, only: true } as never)).toThrow(TypeError);
  }
});
