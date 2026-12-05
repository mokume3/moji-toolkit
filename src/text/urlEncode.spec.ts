import { expect, test } from 'vitest';
import { E, randomByteArrays } from '../../test/helpers/oracle';
import { urlEncode } from './urlEncode';

test('urlEncode は全バイト値で一致', () => {
  const all = new Uint8Array(256).map((_, i) => i);
  expect(urlEncode(all)).toBe(E.urlEncode(Array.from(all)));
});

test('空入力', () => {
  expect(urlEncode(new Uint8Array())).toBe('');
});

test('urlEncode は長い入力でも正解と一致', () => {
  for (const bytes of randomByteArrays(1, 20, 5000)) {
    expect(urlEncode(bytes)).toBe(E.urlEncode(Array.from(bytes)));
  }
});
