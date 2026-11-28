import { expect, test } from 'vitest';
import { outputContractMismatch, toUtf8Mismatch } from '../../test/helpers/convert';
import { sjisToUtf8 } from './sjisToUtf8';

test('sjisToUtf8 は全コード空間・ランダム入力で一致', () => {
  expect(toUtf8Mismatch(sjisToUtf8, 'SJIS')).toBeNull();
});

test('sjisToUtf8 は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(sjisToUtf8)).toBeNull();
});
