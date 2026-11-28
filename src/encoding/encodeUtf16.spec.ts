import { expect, test } from 'vitest';
import { utf16Options } from '../../test/helpers/encoding';
import { allBmpString, bytesMismatch, oracleEncode } from '../../test/helpers/oracle';
import { encodeUtf16 } from './encodeUtf16';

test.each(utf16Options)('encodeUtf16 のエンコード %o', (opt) => {
  const s = allBmpString() + '🍣\uD800';
  expect(bytesMismatch(encodeUtf16(s, opt), oracleEncode(s, 'UTF16', opt))).toBeNull();
});
