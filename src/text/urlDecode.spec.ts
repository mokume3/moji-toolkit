import { expect, test } from 'vitest';
import { E } from '../../test/helpers/oracle';
import { urlDecode } from './urlDecode';

test.each(['%82%A0%82%A2', 'abc%zz', '%', '%4', 'あ%41', ''])(
  'urlDecode(%s) は正解の Uint8Array.from と一致',
  (s) => {
    expect(urlDecode(s)).toEqual(Uint8Array.from(E.urlDecode(s)));
  },
);

test('空入力', () => {
  expect(urlDecode('')).toEqual(new Uint8Array());
});

test('JSDoc の例', () => {
  expect(urlDecode('%82%A0A')).toEqual(Uint8Array.of(0x82, 0xa0, 0x41));
});
