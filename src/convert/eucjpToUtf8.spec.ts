import { expect, test } from 'vitest';
import { outputContractMismatch, toUtf8Mismatch } from '../../test/helpers/convert';
import { eucjpToUtf8 } from './eucjpToUtf8';

test('eucjpToUtf8 は全コード空間・ランダム入力で一致', () => {
  expect(toUtf8Mismatch(eucjpToUtf8, 'EUCJP')).toBeNull();
});

test('eucjpToUtf8 は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(eucjpToUtf8)).toBeNull();
});
