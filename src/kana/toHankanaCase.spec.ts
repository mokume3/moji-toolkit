import { expect, test } from 'vitest';
import { runOnAllBmp, runOnLongInput, runOnSonantEdges } from '../../test/helpers/kana';
import { toHankanaCase } from './toHankanaCase';

test('toHankanaCase は全 BMP 文字列で一致', () => {
  const { actual, expected } = runOnAllBmp('toHankanaCase', toHankanaCase);
  expect(actual).toEqual(expected);
});

test('toHankanaCase は濁点・半濁点の連続と末尾で一致', () => {
  const { actual, expected } = runOnSonantEdges('toHankanaCase', toHankanaCase);
  expect(actual).toEqual(expected);
});

test('toHankanaCase は 8192 単位を超える長い入力で一致', () => {
  const { actual, expected } = runOnLongInput('toHankanaCase', toHankanaCase);
  expect(actual).toEqual(expected);
});

test('JSDoc の例', () => {
  expect(toHankanaCase('ガキ')).toBe('ｶﾞｷ');
});
