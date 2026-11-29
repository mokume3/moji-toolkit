import { expect, test } from 'vitest';
import { kanjiToNumber } from './kanjiToNumber';

test.each([
  ['千二百三十四', 1234],
  ['二〇二四', 2024],
  ['1万2千', 12000],
  ['壱萬弐阡', 12000],
  ['十', 10],
  ['一千', 1000],
  ['十五', 15],
  ['百一十', 110],
  ['千万', 10000000],
  ['〇', 0],
  ['零', 0],
  ['〇一', 1],
  ['一二三四五六七', 1234567],
  ['１２３', 123],
  ['一万〇〇〇一', 10001],
  ['二〇二四万', 20240000],
  ['三億五万', 300050000],
  ['1兆', 1e12],
  ['壱拾', 10],
  ['陸佰', 600],
  ['陸陌', 600],
  ['柒仟', 7000],
  ['捌阡', 8000],
  ['玖萬', 90000],
  ['壹貳參肆伍陸柒捌玖', 123456789],
  ['壱万二千', 12000],
  ['一万二千', 12000],
  ['百〇', 100],
])('kanjiToNumber は %s を %d と読む', (s, n) => {
  expect(kanjiToNumber(s)).toBe(n);
});

test('kanjiToNumber は Number.MAX_SAFE_INTEGER まで読む', () => {
  expect(kanjiToNumber('九千七兆千九百九十二億五千四百七十四万九百九十一')).toBe(
    Number.MAX_SAFE_INTEGER,
  );
  expect(kanjiToNumber('9007199254740991')).toBe(Number.MAX_SAFE_INTEGER);
});

test.each([
  '九千七兆千九百九十二億五千四百七十四万九百九十二',
  '9007199254740992',
  '1'.repeat(400),
])('kanjiToNumber は範囲を超える %s を NaN にする', (s) => {
  expect(kanjiToNumber(s)).toBeNaN();
});

test.each([
  '',
  '十百',
  '万',
  '億万',
  '〇万',
  '三万二億',
  '一万一万',
  '12345万',
  '〇十',
  '十十',
  '二三十',
  '十二三',
  '1千234',
  ' 十',
  '十 ',
  '1,234',
  '三・一四',
  '-1',
  'abc',
  '京',
  '一京',
  '一万12345',
  '😀',
])('kanjiToNumber は読めない %j を NaN にする', (s) => {
  expect(kanjiToNumber(s)).toBeNaN();
});

test('kanjiToNumber は文字列でない引数で TypeError を投げる', () => {
  expect(() => kanjiToNumber(1 as never)).toThrow(TypeError);
  expect(() => kanjiToNumber(null as never)).toThrow(TypeError);
});
