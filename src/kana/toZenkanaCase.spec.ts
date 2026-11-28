import { expect, test } from 'vitest';
import { runOnAllBmp, runOnLongInput, runOnSonantEdges } from '../../test/helpers/kana';
import { toZenkanaCase } from './toZenkanaCase';

test('toZenkanaCase は全 BMP 文字列で一致', () => {
  const { actual, expected } = runOnAllBmp('toZenkanaCase', toZenkanaCase);
  expect(actual).toEqual(expected);
});

test('toZenkanaCase は濁点・半濁点の連続と末尾で一致', () => {
  const { actual, expected } = runOnSonantEdges('toZenkanaCase', toZenkanaCase);
  expect(actual).toEqual(expected);
});

test('toZenkanaCase は 8192 単位を超える長い入力で一致', () => {
  const { actual, expected } = runOnLongInput('toZenkanaCase', toZenkanaCase);
  expect(actual).toEqual(expected);
});

test('JSDoc の例', () => {
  expect(toZenkanaCase('ｶﾞｷ')).toBe('ガキ');
});
