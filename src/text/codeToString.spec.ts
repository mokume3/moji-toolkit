import { expect, test } from 'vitest';
import { allBmpString, E } from '../../test/helpers/oracle';
import { codeToString } from './codeToString';

test('codeToString は全 BMP 文字列で一致', () => {
  const s = allBmpString();
  expect(codeToString(E.stringToCode(s))).toBe(E.codeToString(E.stringToCode(s)));
});

test('空入力', () => {
  expect(codeToString([])).toBe('');
});

test('JSDoc の例', () => {
  expect(codeToString([0x3042, 0x3044])).toBe('あい');
});
