import { expect, test } from 'vitest';
import { japaneseConvertMismatch, outputContractMismatch } from '../../test/helpers/convert';
import { codeSpaceBytes } from '../../test/helpers/oracle';
import { eucjpToSjis } from './eucjpToSjis';

test('eucjpToSjis は全コード空間・ランダム入力で一致', () => {
  expect(japaneseConvertMismatch(eucjpToSjis, 'EUCJP', 'SJIS')).toBeNull();
});

test('eucjpToSjis は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(eucjpToSjis, codeSpaceBytes('EUCJP').subarray(0, 40))).toBeNull();
});

test('JSDoc の例', () => {
  expect(eucjpToSjis(new Uint8Array([0xa4, 0xa2]))).toEqual(new Uint8Array([0x82, 0xa0]));
});
