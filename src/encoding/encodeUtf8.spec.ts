import { expect, test } from 'vitest';
import { allBmpString, bytesMismatch, oracleEncode } from '../../test/helpers/oracle';
import { encodeUtf8 } from './encodeUtf8';

test('encodeUtf8 は全 BMP と絵文字で一致', () => {
  for (const s of [allBmpString(), '🍣🍺', 'a\uD83Cb', '\uDC00x', '\uD800', '']) {
    expect(bytesMismatch(encodeUtf8(s), oracleEncode(s, 'UTF8'))).toBeNull();
  }
});

test('JSDoc の例', () => {
  expect(encodeUtf8('あ')).toEqual(new Uint8Array([0xe3, 0x81, 0x82]));
});
