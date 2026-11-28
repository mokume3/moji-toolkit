import { expect, test } from 'vitest';
import { runOnAllBmp, runOnLongInput, runOnSonantEdges } from '../../test/helpers/kana';
import { toHankakuSpace } from './toHankakuSpace';

test('toHankakuSpace は全 BMP 文字列で一致', () => {
  const { actual, expected } = runOnAllBmp('toHankakuSpace', toHankakuSpace);
  expect(actual).toEqual(expected);
});

test('toHankakuSpace は濁点・半濁点の連続と末尾で一致', () => {
  const { actual, expected } = runOnSonantEdges('toHankakuSpace', toHankakuSpace);
  expect(actual).toEqual(expected);
});

test('toHankakuSpace は 8192 単位を超える長い入力で一致', () => {
  const { actual, expected } = runOnLongInput('toHankakuSpace', toHankakuSpace);
  expect(actual).toEqual(expected);
});

test('JSDoc の例', () => {
  expect(toHankakuSpace('あ\u3000い')).toBe('あ い');
});
