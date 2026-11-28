import { expect, test } from 'vitest';
import { outputContractMismatch, utf16ConvertMismatch } from '../../test/helpers/convert';
import { utf16ToUtf16be } from './utf16ToUtf16be';

test('utf16ToUtf16be は奇数長・BOM 付き・bom オプションを含むランダム入力で一致', () => {
  expect(utf16ConvertMismatch(utf16ToUtf16be, 'UTF16', 'UTF16BE')).toBeNull();
});

test('utf16ToUtf16be は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(utf16ToUtf16be)).toBeNull();
});

test('JSDoc の例', () => {
  expect(utf16ToUtf16be(new Uint8Array([0xff, 0xfe, 0x42, 0x30]))).toEqual(
    new Uint8Array([0x30, 0x42]),
  );
});
