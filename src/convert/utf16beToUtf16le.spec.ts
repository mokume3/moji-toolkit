import { expect, test } from 'vitest';
import { outputContractMismatch, utf16ConvertMismatch } from '../../test/helpers/convert';
import { utf16beToUtf16le } from './utf16beToUtf16le';

test('utf16beToUtf16le は奇数長・BOM 付き・bom オプションを含むランダム入力で一致', () => {
  expect(utf16ConvertMismatch(utf16beToUtf16le, 'UTF16BE', 'UTF16LE')).toBeNull();
});

test('utf16beToUtf16le は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(utf16beToUtf16le)).toBeNull();
});

test('JSDoc の例', () => {
  expect(utf16beToUtf16le(new Uint8Array([0x30, 0x42]))).toEqual(new Uint8Array([0x42, 0x30]));
});
