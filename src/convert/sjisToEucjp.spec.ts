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

test('JSDoc の例', () => {
  expect(sjisToEucjp(new Uint8Array([0x82, 0xa0]))).toEqual(new Uint8Array([0xa4, 0xa2]));
});
