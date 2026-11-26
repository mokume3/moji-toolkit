import { expect, test } from 'vitest';
import { isJisx0201 } from '../src/charset/jisx0201';
import { isJisx0208 } from '../src/charset/jisx0208';
import { isJisx0212 } from '../src/charset/jisx0212';
import { addToBitset, createBmpBitset, matchesAll } from '../src/charset/bitset';

/** U+0000〜U+FFFF のうちサロゲートを除く単独の文字で、pred が真になる数 */
function countBmp(pred: (s: string) => boolean): number {
  let n = 0;
  for (let c = 0; c <= 0xffff; c++) {
    if (c >= 0xd800 && c <= 0xdfff) continue;
    if (pred(String.fromCharCode(c))) n++;
  }
  return n;
}

test('isJisx0208 counts', () => {
  expect(countBmp((s) => isJisx0208(s))).toBe(6888);
  expect(countBmp((s) => isJisx0208(s, { asciiForms: true }))).toBe(6978);
});
test('isJisx0212 counts', () => {
  expect(countBmp((s) => isJisx0212(s))).toBe(6067);
  expect(countBmp((s) => isJisx0212(s, { asciiForms: true }))).toBe(6068);
  expect(isJisx0212('~')).toBe(false);
  expect(isJisx0212('~', { asciiForms: true })).toBe(true);
  expect(isJisx0212('～')).toBe(true);
});
test('isJisx0201 counts', () => {
  expect(countBmp(isJisx0201)).toBe(160);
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
    expect(isJisx0212(s)).toBe(false);
  }
  expect(isJisx0201(' ')).toBe(true);
  expect(isJisx0201('\n')).toBe(false);
  expect(isJisx0201('ｶﾞｯｺｳ ABC\\~¥‾')).toBe(true);
  expect(isJisx0201('ア')).toBe(false);
});
test('empty string and type check', () => {
  expect(isJisx0208('')).toBe(true);
  expect(isJisx0201('')).toBe(true);
  expect(() => isJisx0208(123 as any)).toThrow(/mojikit: expected a string but got number\./);
});

test('matchesAll with extra (astral and sequences)', () => {
  const bits = createBmpBitset();
  addToBitset(bits, 0x3042);
  addToBitset(bits, 0x3099);
  const extra = { astral: new Set([0x20b9f]), sequences: new Set(['か゚']) };
  expect(matchesAll('あ𠮟', bits, false, extra)).toBe(true);
  expect(matchesAll('あ𠮟', bits, false)).toBe(false);
  expect(matchesAll('か゚あ', bits, false, extra)).toBe(true);
  expect(matchesAll('か', bits, false, extra)).toBe(false);
  expect(matchesAll('\uD842', bits, false, extra)).toBe(false);
  expect(matchesAll('\uD842あ', bits, false, extra)).toBe(false);
});
