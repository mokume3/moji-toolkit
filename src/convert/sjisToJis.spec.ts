import { expect, test } from 'vitest';
import { japaneseConvertMismatch, outputContractMismatch } from '../../test/helpers/convert';
import { codeSpaceBytes } from '../../test/helpers/oracle';
import { sjisToJis } from './sjisToJis';

test('sjisToJis は全コード空間・ランダム入力で一致', () => {
  expect(japaneseConvertMismatch(sjisToJis, 'SJIS', 'JIS')).toBeNull();
});

test('sjisToJis は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(sjisToJis, codeSpaceBytes('SJIS').subarray(0, 40))).toBeNull();
});
