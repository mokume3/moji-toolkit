import { expect, test } from 'vitest';
import { runOnAllBmp, runOnLongInput, runOnSonantEdges } from '../../test/helpers/kana';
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

test('JSDoc の例', () => {
  expect(toHiraganaCase('アイウヴ')).toBe('あいうゔ');
});
