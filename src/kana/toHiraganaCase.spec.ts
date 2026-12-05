import { expect, test } from 'vitest';
import { runOnAllBmp, runOnLongInput, runOnSonantEdges } from '../../test/helpers/kana';
import { E } from '../../test/helpers/oracle';
import { toHiraganaCase } from './toHiraganaCase';

test('toHiraganaCase は全 BMP 文字列で一致', () => {
  const { actual, expected } = runOnAllBmp('toHiraganaCase', toHiraganaCase);
  expect(actual).toEqual(expected);
});

test('toHiraganaCase は濁点・半濁点の連続と末尾で一致', () => {
  const { actual, expected } = runOnSonantEdges('toHiraganaCase', toHiraganaCase);
  expect(actual).toEqual(expected);
});

test('toHiraganaCase は 8192 単位を超える長い入力で一致', () => {
  const { actual, expected } = runOnLongInput('toHiraganaCase', toHiraganaCase);
  expect(actual).toEqual(expected);
});

test.each([
  ['先頭に 1 つ', 'ヷ' + 'アイウ漢字'.repeat(2000)],
  ['末尾に 1 つ', 'アイウ漢字'.repeat(2000) + 'ヺ'],
  ['すべて', 'ヷヸヹヺ'.repeat(3000)],
  ['途中から続く', 'カキク'.repeat(1000) + 'ヸ'.repeat(4000) + 'ケコ'],
])('toHiraganaCase は「ヷヸヹヺ」で出力の確保を広げても一致（%s）', (_, s) => {
  expect(toHiraganaCase(s)).toBe(E.toHiraganaCase(s));
});
