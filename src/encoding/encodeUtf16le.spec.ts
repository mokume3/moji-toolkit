import { expect, test } from 'vitest';
import { utf16Options } from '../../test/helpers/encoding';
import { allBmpString, bytesMismatch, oracleEncode } from '../../test/helpers/oracle';
import { encodeUtf16le } from './encodeUtf16le';

test.each(utf16Options)('encodeUtf16le のエンコード %o', (opt) => {
  const s = allBmpString() + '🍣\uD800';
  expect(bytesMismatch(encodeUtf16le(s, opt), oracleEncode(s, 'UTF16LE', opt))).toBeNull();
});
