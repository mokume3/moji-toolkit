import { expect, test } from 'vitest';
import {
  base64Decode,
  base64Encode,
  codeToString,
  stringToCode,
  urlDecode,
  urlEncode,
} from '../src/index';
import { allBmpString, E, randomByteArrays } from './helpers/oracle';

test('stringToCode / codeToString', () => {
  const s = allBmpString();
  expect(stringToCode(s)).toEqual(E.stringToCode(s));
  expect(codeToString(E.stringToCode(s))).toBe(E.codeToString(E.stringToCode(s)));
});

test('urlEncode は全バイト値で一致', () => {
  const all = new Uint8Array(256).map((_, i) => i);
  expect(urlEncode(all)).toBe(E.urlEncode(Array.from(all)));
});

test.each(['%82%A0%82%A2', 'abc%zz', '%', '%4', 'あ%41', ''])(
  'urlDecode(%s) は正解の Uint8Array.from と一致',
  (s) => {
    expect(urlDecode(s)).toEqual(Uint8Array.from(E.urlDecode(s)));
  },
);

test('base64 の往復と一致', () => {
  for (const bytes of randomByteArrays(1, 500, 64)) {
    expect(base64Encode(bytes)).toBe(E.base64Encode(Array.from(bytes)));
    const s = E.base64Encode(Array.from(bytes));
    expect(base64Decode(s)).toEqual(Uint8Array.from(E.base64Decode(s)));
  }
});

test('base64Decode は不正な文字・パディング・空白入りでも一致', () => {
  for (const s of ['QQ==', 'QUI=', 'QU\nJD', '!!QQ==', 'Q', 'QUJD====', '=', 'あQQ==']) {
    expect(base64Decode(s)).toEqual(Uint8Array.from(E.base64Decode(s)));
  }
});

test('空入力', () => {
  expect(urlEncode(new Uint8Array())).toBe('');
  expect(urlDecode('')).toEqual(new Uint8Array());
  expect(base64Encode([])).toBe('');
  expect(base64Decode('')).toEqual(new Uint8Array());
});
