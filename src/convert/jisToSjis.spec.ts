import { expect, test } from 'vitest';
import { japaneseConvertMismatch, outputContractMismatch } from '../../test/helpers/convert';
import { codeSpaceBytes } from '../../test/helpers/oracle';
import { jisToSjis } from './jisToSjis';

test('jisToSjis は全コード空間・ランダム入力で一致', () => {
  expect(japaneseConvertMismatch(jisToSjis, 'JIS', 'SJIS')).toBeNull();
});

test('jisToSjis は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(jisToSjis, codeSpaceBytes('JIS').subarray(0, 40))).toBeNull();
});

test('JSDoc の例', () => {
  expect(jisToSjis(new Uint8Array([0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42]))).toEqual(
    new Uint8Array([0x82, 0xa0]),
  );
});
