import { expect, test } from 'vitest';
import { E } from '../../test/helpers/oracle';
import { urlEncode } from './urlEncode';

test('urlEncode は全バイト値で一致', () => {
  const all = new Uint8Array(256).map((_, i) => i);
  expect(urlEncode(all)).toBe(E.urlEncode(Array.from(all)));
});

test('空入力', () => {
  expect(urlEncode(new Uint8Array())).toBe('');
});

test('JSDoc の例', () => {
  expect(urlEncode([0x82, 0xa0, 0x41])).toBe('%82%A0A');
});
