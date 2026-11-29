import { expect, test } from 'vitest';
import type { ToWarekiOptions } from '../types';
import { parseWareki } from './parseWareki';
import { toWareki } from './toWareki';

test.each([
  [{ year: 2024, month: 11, day: 29 }, '令和6年11月29日'],
  [{ year: 2019 }, '令和元年'],
  [{ year: 2019, month: 4 }, '平成31年4月'],
  [{ year: 2019, month: 4, day: 30 }, '平成31年4月30日'],
  [{ year: 2019, month: 5, day: 1 }, '令和元年5月1日'],
  [{ year: 1989 }, '平成元年'],
  [{ year: 1989, month: 1 }, '平成元年1月'],
  [{ year: 1989, month: 1, day: 7 }, '昭和64年1月7日'],
  [{ year: 1989, month: 1, day: 8 }, '平成元年1月8日'],
  [{ year: 1926 }, '昭和元年'],
  [{ year: 1926, month: 12, day: 24 }, '大正15年12月24日'],
  [{ year: 1926, month: 12, day: 25 }, '昭和元年12月25日'],
  [{ year: 1912, month: 7, day: 29 }, '明治45年7月29日'],
  [{ year: 1912, month: 7, day: 30 }, '大正元年7月30日'],
  [{ year: 1868 }, '明治元年'],
  [{ year: 1872 }, '明治5年'],
  [{ year: 1873, month: 1, day: 1 }, '明治6年1月1日'],
  [{ year: 9999, month: 12, day: 31 }, '令和7981年12月31日'],
  [{ year: 2024, month: undefined, day: undefined }, '令和6年'],
])('toWareki は %j を %s にする', (date, expected) => {
  expect(toWareki(date)).toBe(expected);
});

test('toWareki は numerals が kanji のとき漢数字で書く', () => {
  expect(toWareki({ year: 2024, month: 11, day: 29 }, { numerals: 'kanji' })).toBe(
    '令和六年十一月二十九日',
  );
  expect(toWareki({ year: 2019, month: 5, day: 1 }, { numerals: 'kanji' })).toBe(
    '令和元年五月一日',
  );
});

test('toWareki は gannen が false のとき元年と書かない', () => {
  expect(toWareki({ year: 2019, month: 5, day: 1 }, { gannen: false })).toBe('令和1年5月1日');
  expect(toWareki({ year: 2019, month: 5, day: 1 }, { numerals: 'kanji', gannen: false })).toBe(
    '令和一年五月一日',
  );
});

test('toWareki はオプションが空や undefined のとき省略時と同じ', () => {
  const date = { year: 2019, month: 5, day: 1 };
  const expected = toWareki(date);
  expect(toWareki(date, {})).toBe(expected);
  expect(toWareki(date, { numerals: undefined, gannen: undefined })).toBe(expected);
  expect(toWareki(date, undefined)).toBe(expected);
});

test('toWareki は型が違うとき TypeError を投げる', () => {
  expect(() => toWareki(2024 as never)).toThrow(TypeError);
  expect(() => toWareki(null as never)).toThrow(TypeError);
  expect(() => toWareki({ year: '2024' } as never)).toThrow(TypeError);
  expect(() => toWareki({ year: 2024, month: '1' } as never)).toThrow(TypeError);
  expect(() => toWareki({ year: 2024, month: 1, day: '1' } as never)).toThrow(TypeError);
  expect(() => toWareki({ year: 2024, month: null } as never)).toThrow(TypeError);
  expect(() => toWareki({ year: 2024 }, { numerals: 'roman' } as never)).toThrow(TypeError);
  expect(() => toWareki({ year: 2024 }, { gannen: 'yes' } as never)).toThrow(TypeError);
  // 型が先に検査される
  expect(() => toWareki({ year: 1867, month: '1' } as never)).toThrow(TypeError);
});

test.each([
  [{ year: 1867 }],
  [{ year: 10000 }],
  [{ year: 2024.5 }],
  [{ year: Number.NaN }],
  [{ year: 2024, month: 13 }],
  [{ year: 2024, month: 0 }],
  [{ year: 2023, month: 2, day: 29 }],
  [{ year: 2024, day: 1 }],
  [{ year: 1872, month: 12, day: 31 }],
  [{ year: 1872, month: 12 }],
  [{ year: 2024, month: 1, day: 0 }],
  [{ year: 2024, month: 1, day: 32 }],
  [{ year: 2024, month: 1, day: Number.NaN }],
  [{ year: 2024, month: 1.5 }],
])('toWareki は範囲の外の %j のとき RangeError を投げる', (date) => {
  expect(() => toWareki(date)).toThrow(RangeError);
});

test('toWareki は numerals と gannen が null のとき省いたときと同じ書き方にする', () => {
  const date = { year: 2019, month: 5, day: 1 };
  expect(toWareki(date, { numerals: null, gannen: null } as never)).toBe(toWareki(date));
});

/** 往復で同じ年月日に戻らなかったものを集める */
function roundTrip(
  wrong: string[],
  year: number,
  month: number | undefined,
  day: number | undefined,
  options: ToWarekiOptions,
): void {
  const text = toWareki({ year, month, day }, options);
  const back = parseWareki(text);
  if (back === null || back.year !== year || back.month !== month || back.day !== day) {
    wrong.push(`${year}-${month}-${day} ${JSON.stringify(options)} ${text}`);
  }
}

const OPTIONS: ToWarekiOptions[] = [
  { numerals: 'arabic', gannen: true },
  { numerals: 'arabic', gannen: false },
  { numerals: 'kanji', gannen: true },
  { numerals: 'kanji', gannen: false },
];

function monthDays(year: number, month: number): number {
  if (month === 2) return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

test('toWareki の出力は 1873 年から 2100 年のすべての日で parseWareki で戻る', () => {
  const wrong: string[] = [];
  for (let year = 1873; year <= 2100; year++) {
    for (let month = 1; month <= 12; month++) {
      const days = monthDays(year, month);
      for (let day = 1; day <= days; day++) {
        for (let k = 0; k < OPTIONS.length; k++) roundTrip(wrong, year, month, day, OPTIONS[k]);
      }
    }
  }
  expect(wrong).toEqual([]);
});

test('toWareki の出力は 2101 年から 9999 年の 97 日おきの日で parseWareki で戻る', () => {
  const wrong: string[] = [];
  let n = 0;
  for (let year = 2101; year <= 9999; year++) {
    for (let month = 1; month <= 12; month++) {
      const days = monthDays(year, month);
      for (let day = 1; day <= days; day++) {
        if (n++ % 97 === 0) roundTrip(wrong, year, month, day, {});
      }
    }
  }
  expect(wrong).toEqual([]);
});

test('toWareki の年だけ・年と月だけの出力は parseWareki で戻る', () => {
  const wrong: string[] = [];
  for (let year = 1868; year <= 9999; year++) {
    roundTrip(wrong, year, undefined, undefined, {});
    if (year >= 1873) {
      for (let month = 1; month <= 12; month++) roundTrip(wrong, year, month, undefined, {});
    }
  }
  expect(wrong).toEqual([]);
});
