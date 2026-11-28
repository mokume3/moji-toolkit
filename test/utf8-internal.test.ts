import { expect, test } from 'vitest';
import { utf8BytesOf } from '../src/_internal/utf8';
import { oracleEncode } from './helpers/oracle';

test('utf8BytesOf は encoding.js のエラーメッセージ用バイト列と一致', () => {
  for (const ch of ['a', 'é', 'あ', '\uD800', '🍣']) {
    const cp = ch.codePointAt(0)!;
    expect(utf8BytesOf(cp)).toEqual(Array.from(oracleEncode(ch, 'UTF8')));
  }
});
