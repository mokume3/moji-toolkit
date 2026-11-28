import { expect, test } from 'vitest';
import { outputContractMismatch, utf16ConvertMismatch } from '../../test/helpers/convert';
import { utf16ToUtf16le } from './utf16ToUtf16le';

test('utf16ToUtf16le は奇数長・BOM 付き・bom オプションを含むランダム入力で一致', () => {
  expect(utf16ConvertMismatch(utf16ToUtf16le, 'UTF16', 'UTF16LE')).toBeNull();
});

test('utf16ToUtf16le は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(utf16ToUtf16le)).toBeNull();
});
