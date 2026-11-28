import { expect, test } from 'vitest';
import { runOnAllBmp, runOnLongInput, runOnSonantEdges } from '../../test/helpers/kana';
import { toZenkakuCase } from './toZenkakuCase';

test('toZenkakuCase は全 BMP 文字列で一致', () => {
  const { actual, expected } = runOnAllBmp('toZenkakuCase', toZenkakuCase);
  expect(actual).toEqual(expected);
});

test('toZenkakuCase は濁点・半濁点の連続と末尾で一致', () => {
  const { actual, expected } = runOnSonantEdges('toZenkakuCase', toZenkakuCase);
  expect(actual).toEqual(expected);
});

test('toZenkakuCase は 8192 単位を超える長い入力で一致', () => {
  const { actual, expected } = runOnLongInput('toZenkakuCase', toZenkakuCase);
  expect(actual).toEqual(expected);
});

test('JSDoc の例', () => {
  expect(toZenkakuCase('Abc1!')).toBe('Ａｂｃ１！');
});
