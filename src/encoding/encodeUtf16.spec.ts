import { expect, test } from 'vitest';
import { utf16Options } from '../../test/helpers/encoding';
import { allBmpString, bytesMismatch, oracleEncode } from '../../test/helpers/oracle';
import { encodeUtf16 } from './encodeUtf16';

test.each(utf16Options)('encodeUtf16 のエンコード %o', (opt) => {
  const s = allBmpString() + '🍣\uD800';
  expect(bytesMismatch(encodeUtf16(s, opt), oracleEncode(s, 'UTF16', opt))).toBeNull();
});

test('JSDoc の例', () => {
  expect(encodeUtf16('A')).toEqual(new Uint8Array([0x00, 0x41]));
  expect(encodeUtf16('A', { bom: true })).toEqual(new Uint8Array([0xfe, 0xff, 0x00, 0x41]));
  expect(encodeUtf16('A', { bom: 'LE' })).toEqual(new Uint8Array([0xff, 0xfe, 0x41, 0x00]));
});
