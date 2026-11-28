import { expect, test } from 'vitest';
import { japaneseConvertMismatch, outputContractMismatch } from '../../test/helpers/convert';
import { codeSpaceBytes } from '../../test/helpers/oracle';
import { eucjpToJis } from './eucjpToJis';

test('eucjpToJis は全コード空間・ランダム入力で一致', () => {
  expect(japaneseConvertMismatch(eucjpToJis, 'EUCJP', 'JIS')).toBeNull();
});

test('eucjpToJis は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(eucjpToJis, codeSpaceBytes('EUCJP').subarray(0, 40))).toBeNull();
});
