import { expect, test } from 'vitest';
import { utf16Options } from '../../test/helpers/encoding';
import { allBmpString, bytesMismatch, oracleEncode } from '../../test/helpers/oracle';
import { encodeUtf16be } from './encodeUtf16be';

test.each(utf16Options)('encodeUtf16be のエンコード %o', (opt) => {
  const s = allBmpString() + '🍣\uD800';
  expect(bytesMismatch(encodeUtf16be(s, opt), oracleEncode(s, 'UTF16BE', opt))).toBeNull();
});

test('JSDoc の例', () => {
  expect(encodeUtf16be('A')).toEqual(new Uint8Array([0x00, 0x41]));
});
