import { expect, test } from 'vitest';
import { E, randomByteArrays } from '../../test/helpers/oracle';
import { base64Encode } from './base64Encode';

test('base64Encode は正解と一致', () => {
  for (const bytes of randomByteArrays(1, 500, 64)) {
    expect(base64Encode(bytes)).toBe(E.base64Encode(Array.from(bytes)));
  }
});

test('空入力', () => {
  expect(base64Encode([])).toBe('');
});

test('JSDoc の例', () => {
  expect(base64Encode([0x41, 0x42, 0x43])).toBe('QUJD');
});
