import { expect, test } from 'vitest';
import { outputContractMismatch, utf16ConvertMismatch } from '../../test/helpers/convert';
import { utf16leToUtf16 } from './utf16leToUtf16';

test('utf16leToUtf16 は奇数長・BOM 付き・bom オプションを含むランダム入力で一致', () => {
  expect(utf16ConvertMismatch(utf16leToUtf16, 'UTF16LE', 'UTF16')).toBeNull();
});

test('utf16leToUtf16 は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(utf16leToUtf16)).toBeNull();
});
