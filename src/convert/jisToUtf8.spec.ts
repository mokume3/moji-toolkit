import { expect, test } from 'vitest';
import { oracleConvert, outputContractMismatch, toUtf8Mismatch } from '../../test/helpers/convert';
import { bytesMismatch } from '../../test/helpers/oracle';
import { jisToUtf8 } from './jisToUtf8';

test('jisToUtf8 は全コード空間・ランダム入力で一致', () => {
  expect(toUtf8Mismatch(jisToUtf8, 'JIS')).toBeNull();
});

test('jisToUtf8 は通常モードの 8 ビットのバイトをそのまま通す', () => {
  const b = Uint8Array.of(0x41, 0xe3, 0x81, 0x82, 0x9c);
  expect(bytesMismatch(jisToUtf8(b), b)).toBeNull();
  expect(bytesMismatch(jisToUtf8(b), oracleConvert(b, 'JIS', 'UTF8'))).toBeNull();
});

test('jisToUtf8 は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(jisToUtf8)).toBeNull();
});

test('JSDoc の例', () => {
  expect(jisToUtf8(new Uint8Array([0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42]))).toEqual(
    new Uint8Array([0xe3, 0x81, 0x82]),
  );
});
