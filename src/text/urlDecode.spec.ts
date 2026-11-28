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
