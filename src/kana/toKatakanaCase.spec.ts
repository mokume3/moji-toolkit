import { expect, test } from 'vitest';
import { runOnAllBmp, runOnLongInput, runOnSonantEdges } from '../../test/helpers/kana';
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

test('JSDoc の例', () => {
  expect(toKatakanaCase('あいう')).toBe('アイウ');
});
