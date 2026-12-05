import { expect, test } from 'vitest';
import { E } from '../../test/helpers/oracle';
import { urlDecode } from './urlDecode';

test.each([
  '%82%A0%82%A2',
  'abc%zz',
  '%',
  '%4',
  'あ%41',
  '',
  '%e3%81%82',
  '%4G',
  '%G4',
  '% 4',
  '%\u30004',
  '%-1',
  '%+F',
  '%0x',
  '%\u0141A',
  '%A\u0141',
  '%%41',
  '%4%41',
])('urlDecode(%s) は正解の Uint8Array.from と一致', (s) => {
  expect(urlDecode(s)).toEqual(Uint8Array.from(E.urlDecode(s)));
});

test('空入力', () => {
  expect(urlDecode('')).toEqual(new Uint8Array());
});

test('urlDecode は全バイト値をエンコードした長い文字列で正解と一致', () => {
  let s = '';
  for (let i = 0; i < 2000; i++) s += '%' + (i % 256).toString(16).padStart(2, '0') + 'a';
  expect(urlDecode(s)).toEqual(Uint8Array.from(E.urlDecode(s)));
  expect(urlDecode(s.toUpperCase())).toEqual(Uint8Array.from(E.urlDecode(s.toUpperCase())));
});
