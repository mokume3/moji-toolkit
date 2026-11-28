import { expect, test } from 'vitest';
import { outputContractMismatch, toUtf8Mismatch } from '../../test/helpers/convert';
import { sjisToUtf8 } from './sjisToUtf8';

test('sjisToUtf8 は全コード空間・ランダム入力で一致', () => {
  expect(toUtf8Mismatch(sjisToUtf8, 'SJIS')).toBeNull();
});

test('sjisToUtf8 は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(sjisToUtf8)).toBeNull();
});

test('JSDoc の例', () => {
  expect(sjisToUtf8(new Uint8Array([0x82, 0xa0]))).toEqual(new Uint8Array([0xe3, 0x81, 0x82]));
});
