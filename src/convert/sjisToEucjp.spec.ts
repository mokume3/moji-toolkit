import { expect, test } from 'vitest';
import { japaneseConvertMismatch, outputContractMismatch } from '../../test/helpers/convert';
import { codeSpaceBytes } from '../../test/helpers/oracle';
import { sjisToEucjp } from './sjisToEucjp';

test('sjisToEucjp は全コード空間・ランダム入力で一致', () => {
  expect(japaneseConvertMismatch(sjisToEucjp, 'SJIS', 'EUCJP')).toBeNull();
});

test('sjisToEucjp は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(sjisToEucjp, codeSpaceBytes('SJIS').subarray(0, 40))).toBeNull();
});
