import { expect, test } from 'vitest';
import { runOnAllBmp, runOnLongInput, runOnSonantEdges } from '../../test/helpers/kana';
import { toZenkakuSpace } from './toZenkakuSpace';

test('toZenkakuSpace は全 BMP 文字列で一致', () => {
  const { actual, expected } = runOnAllBmp('toZenkakuSpace', toZenkakuSpace);
  expect(actual).toEqual(expected);
});

test('toZenkakuSpace は濁点・半濁点の連続と末尾で一致', () => {
  const { actual, expected } = runOnSonantEdges('toZenkakuSpace', toZenkakuSpace);
  expect(actual).toEqual(expected);
});

test('toZenkakuSpace は 8192 単位を超える長い入力で一致', () => {
  const { actual, expected } = runOnLongInput('toZenkakuSpace', toZenkakuSpace);
  expect(actual).toEqual(expected);
});

test('JSDoc の例', () => {
  expect(toZenkakuSpace('あ い')).toBe('あ\u3000い');
});
