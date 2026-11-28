import { expect, test } from 'vitest';
import { countBmp } from '../../test/helpers/charset';
import { isJisx0208 } from './isJisx0208';

test('isJisx0208 counts', () => {
  expect(countBmp((s) => isJisx0208(s))).toBe(6888);
  expect(countBmp((s) => isJisx0208(s, { asciiForms: true }))).toBe(6978);
});

test('0208 variant forms are accepted', () => {
  for (const s of [
    '―',
    '—',
    '～',
    '〜',
    '∥',
    '‖',
    '－',
    '−',
    '￠',
    '¢',
    '￡',
    '£',
    '￢',
    '¬',
    '￥',
    '¥',
    '￣',
    '‾',
  ]) {
    expect(isJisx0208(s)).toBe(true);
  }
});

test('0208 ascii forms follow the option', () => {
  expect(isJisx0208('\\')).toBe(false);
  expect(isJisx0208('ABC')).toBe(false);
  expect(isJisx0208('\\', { asciiForms: true })).toBe(true);
  expect(isJisx0208('ABC', { asciiForms: true })).toBe(true);
  expect(isJisx0208("'", { asciiForms: true })).toBe(false); // 0208 にアポストロフィはない
});

test('outside 0208', () => {
  for (const s of ['﨑', '髙', '①', '㈱', 'ｱ', '丂', '𠮟']) expect(isJisx0208(s)).toBe(false);
  for (const s of ['山田', '凜', '熙', 'Ａ', '　']) expect(isJisx0208(s)).toBe(true);
});

test('no sequences in 0208', () => {
  expect(isJisx0208('か゚')).toBe(false);
});

test('lone surrogates', () => {
  expect(isJisx0208('山\uD842')).toBe(false);
  expect(isJisx0208('\uDC00山')).toBe(false);
});

test('control and space', () => {
  for (const s of ['山\n', '\t', '﻿', ' ']) {
    expect(isJisx0208(s)).toBe(false);
  }
});

test('empty string and type check', () => {
  expect(isJisx0208('')).toBe(true);
  expect(() => isJisx0208(123 as any)).toThrow(/moji-toolkit: expected a string but got number\./);
});

test('JSDoc の例', () => {
  expect(isJisx0208('山田')).toBe(true);
  expect(isJisx0208('ABC')).toBe(false);
  expect(isJisx0208('ABC', { asciiForms: true })).toBe(true);
});
