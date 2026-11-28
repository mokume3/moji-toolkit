import { expect, test } from 'vitest';
import { countBmp } from '../../test/helpers/charset';
import { isJisx0201 } from './isJisx0201';

test('isJisx0201 counts', () => {
  expect(countBmp(isJisx0201)).toBe(160);
});

test('control and space', () => {
  expect(isJisx0201(' ')).toBe(true);
  expect(isJisx0201('\n')).toBe(false);
  expect(isJisx0201('ｶﾞｯｺｳ ABC\\~¥‾')).toBe(true);
  expect(isJisx0201('ア')).toBe(false);
});

test('empty string and type check', () => {
  expect(isJisx0201('')).toBe(true);
  expect(() => isJisx0201(123 as any)).toThrow(/moji-toolkit: expected a string but got number\./);
});

test('JSDoc の例', () => {
  expect(isJisx0201('ｶﾞｯｺｳ ABC')).toBe(true);
  expect(isJisx0201('ア')).toBe(false);
});
