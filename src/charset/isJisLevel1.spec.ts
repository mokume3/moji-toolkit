import { expect, test } from 'vitest';
import { countBmp } from '../../test/helpers/charset';
import { isJisLevel1 } from './isJisLevel1';

test('isJisLevel1 は第 1 水準の 2,965 字だけを true にする', () => {
  expect(countBmp((s) => isJisLevel1(s))).toBe(2965);
});

test('isJisLevel1 は 16 区の先頭から 47 区の末尾までを含み、その外側を含まない', () => {
  // 亜 16-01、腕 47-51 が第 1 水準の両端。弌 48-01 は第 2 水準の先頭
  expect(isJisLevel1('亜')).toBe(true);
  expect(isJisLevel1('腕')).toBe(true);
  expect(isJisLevel1('弌')).toBe(false);
});

test('isJisLevel1 は第 2 水準・JIS X 0208 の非漢字・ほかの集合の漢字を含まない', () => {
  // 凜 49-59 と 熙 84-06 は第 2 水準、々 〇 は 1 区、﨑 髙 は IBM 拡張、丂 は JIS X 0212、𠮟 は JIS X 0213
  for (const s of ['凜', '熙', 'あ', 'ア', '々', '〇', '﨑', '髙', '丂', '𠮟', 'A', 'Ａ', '　']) {
    expect(isJisLevel1(s)).toBe(false);
  }
});

test('isJisLevel1 はすべての文字が第 1 水準のときだけ true を返す', () => {
  expect(isJisLevel1('山田太郎')).toBe(true);
  expect(isJisLevel1('山田凜')).toBe(false);
  expect(isJisLevel1('山田たろう')).toBe(false);
  expect(isJisLevel1('')).toBe(true);
});

test('isJisLevel1 は allow の文字も含める', () => {
  expect(isJisLevel1('山田　太郎', { allow: '　' })).toBe(true);
  expect(isJisLevel1('山田たろう', { allow: 'たろう' })).toBe(true);
  expect(isJisLevel1('山田　凜', { allow: '　' })).toBe(false);
  // 補助面の文字もコードポイント単位で足せる
  expect(isJisLevel1('𠮟山', { allow: '𠮟' })).toBe(true);
  expect(isJisLevel1('山', { allow: '' })).toBe(true);
  expect(isJisLevel1('山', { allow: undefined })).toBe(true);
});

test('isJisLevel1 は allow をコードポイント単位で照らし合わせる', () => {
  expect(isJisLevel1('山\ud842', { allow: '\ud842' })).toBe(true);
  expect(isJisLevel1('山𠮟', { allow: '\ud842' })).toBe(false);
  expect(isJisLevel1('山\ud842', { allow: '𠮟' })).toBe(false);
});

test('isJisLevel1 は孤立したサロゲートと制御文字を含めない', () => {
  expect(isJisLevel1('山\uD842')).toBe(false);
  expect(isJisLevel1('\uDC00山')).toBe(false);
  expect(isJisLevel1('山\n')).toBe(false);
});

test('isJisLevel1 は引数の型が違えば TypeError を投げる', () => {
  expect(() => isJisLevel1(123 as any)).toThrow(/moji-toolkit: expected a string but got number\./);
  // str が true で終わる場合（空文字列）でも、allow の検査は先に行う
  for (const allow of [1, null, ['山']]) {
    expect(() => isJisLevel1('', { allow } as never)).toThrow(TypeError);
  }
});
