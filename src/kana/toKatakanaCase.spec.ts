import { expect, test } from 'vitest';
import { runOnAllBmp, runOnLongInput, runOnSonantEdges } from '../../test/helpers/kana';
import { E } from '../../test/helpers/oracle';
import { toKatakanaCase } from './toKatakanaCase';

test('toKatakanaCase は全 BMP 文字列で一致', () => {
  const { actual, expected } = runOnAllBmp('toKatakanaCase', toKatakanaCase);
  expect(actual).toEqual(expected);
});

test('toKatakanaCase は濁点・半濁点の連続と末尾で一致', () => {
  const { actual, expected } = runOnSonantEdges('toKatakanaCase', toKatakanaCase);
  expect(actual).toEqual(expected);
});

test('toKatakanaCase は 8192 単位を超える長い入力で一致', () => {
  const { actual, expected } = runOnLongInput('toKatakanaCase', toKatakanaCase);
  expect(actual).toEqual(expected);
});

test.each([
  ['先頭', 'わ゛' + 'あいう漢字'.repeat(2000)],
  ['末尾', 'あいう漢字'.repeat(2000) + 'を゛'],
  ['末尾が わ だけ', 'あいう漢字'.repeat(2000) + 'わ'],
  ['続けて', 'わ゛ゐ゛ゑ゛を゛ゎ゛ん゛'.repeat(2000)],
])('toKatakanaCase は「わ゛ゐ゛ゑ゛を゛」の結合を長い入力でも正しく扱う（%s）', (_, s) => {
  expect(toKatakanaCase(s)).toBe(E.toKatakanaCase(s));
});
