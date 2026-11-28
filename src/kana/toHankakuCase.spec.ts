import { expect, test } from 'vitest';
import { runOnAllBmp, runOnLongInput, runOnSonantEdges } from '../../test/helpers/kana';
import { toHankakuCase } from './toHankakuCase';

test('toHankakuCase は全 BMP 文字列で一致', () => {
  const { actual, expected } = runOnAllBmp('toHankakuCase', toHankakuCase);
  expect(actual).toEqual(expected);
});

test('toHankakuCase は濁点・半濁点の連続と末尾で一致', () => {
  const { actual, expected } = runOnSonantEdges('toHankakuCase', toHankakuCase);
  expect(actual).toEqual(expected);
});

test('toHankakuCase は 8192 単位を超える長い入力で一致', () => {
  const { actual, expected } = runOnLongInput('toHankakuCase', toHankakuCase);
  expect(actual).toEqual(expected);
});

test('JSDoc の例', () => {
  expect(toHankakuCase('Ａｂｃ１！')).toBe('Abc1!');
});
