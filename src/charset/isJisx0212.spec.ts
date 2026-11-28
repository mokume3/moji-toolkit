import { expect, test } from 'vitest';
import { countBmp } from '../../test/helpers/charset';
import { isJisx0212 } from './isJisx0212';

test('isJisx0212 counts', () => {
  expect(countBmp((s) => isJisx0212(s))).toBe(6067);
  expect(countBmp((s) => isJisx0212(s, { asciiForms: true }))).toBe(6068);
  expect(isJisx0212('~')).toBe(false);
  expect(isJisx0212('~', { asciiForms: true })).toBe(true);
  expect(isJisx0212('～')).toBe(true);
});

test('control and space', () => {
  for (const s of ['山\n', '\t', '﻿', ' ']) {
    expect(isJisx0212(s)).toBe(false);
  }
});

test('JSDoc の例', () => {
  expect(isJisx0212('～')).toBe(true);
  expect(isJisx0212('~')).toBe(false);
  expect(isJisx0212('~', { asciiForms: true })).toBe(true);
});
