import { expect, test } from 'vitest';
import { outputContractMismatch, toUtf8Mismatch } from '../../test/helpers/convert';
import { eucjpToUtf8 } from './eucjpToUtf8';

test('eucjpToUtf8 は全コード空間・ランダム入力で一致', () => {
  expect(toUtf8Mismatch(eucjpToUtf8, 'EUCJP')).toBeNull();
});

test('eucjpToUtf8 は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(eucjpToUtf8)).toBeNull();
});

test('JSDoc の例', () => {
  expect(eucjpToUtf8(new Uint8Array([0xa4, 0xa2]))).toEqual(new Uint8Array([0xe3, 0x81, 0x82]));
});
