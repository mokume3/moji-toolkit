import { expect, test } from 'vitest';
import { isJisx0201 } from '../src/charset/jisx0201';
import { isJisx0208 } from '../src/charset/jisx0208';
import { isJisx0212 } from '../src/charset/jisx0212';
import { isJisx0213 } from '../src/charset/jisx0213';
import { addToBitset, createBmpBitset, matchesAll } from '../src/_internal/charset/bitset';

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
  expect(() => isJisx0208(123 as any)).toThrow(/moji-toolkit: expected a string but got number\./);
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

/** U+10000〜U+10FFFF のうち、isJisx0213 が真になる数 */
function countAstralIn0213(): number {
  let n = 0;
  for (let c = 0x10000; c <= 0x10ffff; c++) {
    if (isJisx0213(String.fromCodePoint(c))) n++;
  }
  return n;
}

test('isJisx0213 counts', () => {
  expect(countAstralIn0213()).toBe(303);
  expect(countBmp((s) => isJisx0213(s)) + countAstralIn0213()).toBe(11216);
  expect(countBmp((s) => isJisx0213(s, { asciiForms: true })) + countAstralIn0213()).toBe(11310);
});
test('0208 is a subset of 0213', () => {
  const missing: number[] = [];
  for (let c = 0; c <= 0xffff; c++) {
    if (c >= 0xd800 && c <= 0xdfff) continue;
    const s = String.fromCharCode(c);
    if (isJisx0208(s, { asciiForms: true }) && !isJisx0213(s, { asciiForms: true }))
      missing.push(c);
  }
  expect(missing).toEqual([]);
});
test('0213 members', () => {
  for (const s of ['﨑', '𠮟', '𩸽', '①', '㈱', '丂', '俱', '吞', '☃', 'ä', 'か゚', '˩˥', '̀']) {
    expect(isJisx0213(s)).toBe(true);
  }
  for (const s of ['髙', 'ｱ', ' ', '\n']) expect(isJisx0213(s)).toBe(false);
});

test('sequence lookup only for the five combining second units', () => {
  const bits = createBmpBitset();
  for (const c of [0x3042, 0x304b, 0x309a, 0x300, 0x301, 0x2e5, 0x2e9, 0x61]) addToBitset(bits, c);
  const sequences = new Set(['か゚', 'a\u0300', '\u02e5\u02e9']);
  // 2 単位目が 5 種類のどれかで、並びに入っているもの
  expect(matchesAll('か゚a\u0300\u02e5\u02e9', bits, true, { sequences })).toBe(true);
  // 2 単位目は 5 種類のひとつだが、並びに入っていない（ビットも立っていなければ false）
  const bare = createBmpBitset();
  addToBitset(bare, 0x3042);
  expect(matchesAll('あ\u309a', bare, false, { sequences })).toBe(false);
  // 2 単位目が 5 種類以外の組は並びとして扱わず、1 単位ずつ調べる
  // （並びとして調べていれば true になる組を使い、調べていないことを確かめる）
  const onlyKa = createBmpBitset();
  addToBitset(onlyKa, 0x304b);
  expect(matchesAll('かあ', onlyKa, false, { sequences: new Set(['かあ']) })).toBe(false);
});

test('surrogate pairs and sequences mixed', () => {
  expect(isJisx0213('𠮟か゚山')).toBe(true);
});
test('sequence second half alone', () => {
  expect(isJisx0213('゚')).toBe(false);
  expect(isJisx0213('゚か')).toBe(false);
});
test('lone surrogates in 0213', () => {
  expect(isJisx0213('山\uD842')).toBe(false);
});
test('0213 ascii forms follow the option', () => {
  expect(isJisx0213("'")).toBe(false);
  expect(isJisx0213("'", { asciiForms: true })).toBe(true);
  expect(isJisx0213('～〜＂＇')).toBe(true);
});
