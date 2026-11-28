import { expect, test } from 'vitest';
import { outputContractMismatch, utf16ConvertMismatch } from '../../test/helpers/convert';
import { utf16beToUtf16 } from './utf16beToUtf16';

test('utf16beToUtf16 は奇数長・BOM 付き・bom オプションを含むランダム入力で一致', () => {
  expect(utf16ConvertMismatch(utf16beToUtf16, 'UTF16BE', 'UTF16')).toBeNull();
});

test('utf16beToUtf16 は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(utf16beToUtf16)).toBeNull();
});

test('JSDoc の例', () => {
  expect(utf16beToUtf16(new Uint8Array([0x30, 0x42]), { bom: true })).toEqual(
    new Uint8Array([0xfe, 0xff, 0x30, 0x42]),
  );
});
