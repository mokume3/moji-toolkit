import { expect, test } from 'vitest';
import { japaneseConvertMismatch, outputContractMismatch } from '../../test/helpers/convert';
import { codeSpaceBytes } from '../../test/helpers/oracle';
import { jisToEucjp } from './jisToEucjp';

test('jisToEucjp は全コード空間・ランダム入力で一致', () => {
  expect(japaneseConvertMismatch(jisToEucjp, 'JIS', 'EUCJP')).toBeNull();
});

test('jisToEucjp は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(jisToEucjp, codeSpaceBytes('JIS').subarray(0, 40))).toBeNull();
});
