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
