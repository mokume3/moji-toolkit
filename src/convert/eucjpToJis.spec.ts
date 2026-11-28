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

test('JSDoc の例', () => {
  expect(eucjpToJis(new Uint8Array([0xa4, 0xa2]))).toEqual(
    new Uint8Array([0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42]),
  );
});
