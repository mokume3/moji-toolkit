import { expect, test } from 'vitest';
import { kanjiToNumber } from './kanjiToNumber';
import { numberToKanji } from './numberToKanji';

const MAX = Number.MAX_SAFE_INTEGER;
const styles = ['unit', 'positional', 'daiji'] as const;

const unitCases: [number, string][] = [
  [0, '〇'],
  [1, '一'],
  [10, '十'],
  [11, '十一'],
  [100, '百'],
  [110, '百十'],
  [1000, '千'],
  [1234, '千二百三十四'],
  [10000, '一万'],
  [10001, '一万一'],
  [11000, '一万千'],
  [10000000, '千万'],
  [100000000, '一億'],
  [100000001, '一億一'],
  [1000010000, '十億一万'],
  [120030004, '一億二千三万四'],
  [MAX, '九千七兆千九百九十二億五千四百七十四万九百九十一'],
  [-0, '〇'],
];

test('numberToKanji は省略時と unit で単位を使って書く', () => {
  for (const [n, expected] of unitCases) {
    expect(numberToKanji(n)).toBe(expected);
    expect(numberToKanji(n, { style: 'unit' })).toBe(expected);
  }
});

test('numberToKanji は positional で数字を並べる', () => {
  const opt = { style: 'positional' } as const;
  expect(numberToKanji(0, opt)).toBe('〇');
  expect(numberToKanji(2024, opt)).toBe('二〇二四');
  expect(numberToKanji(10000, opt)).toBe('一〇〇〇〇');
  expect(numberToKanji(MAX, opt)).toBe('九〇〇七一九九二五四七四〇九九一');
});

test('numberToKanji は daiji で大字を使って書く', () => {
  const opt = { style: 'daiji' } as const;
  const cases: [number, string][] = [
    [0, '零'],
    [10, '壱拾'],
    [11, '壱拾壱'],
    [1234, '壱阡弐佰参拾肆'],
    [10000, '壱萬'],
    [12000, '壱萬弐阡'],
    [56789, '伍萬陸阡漆佰捌拾玖'],
    [100000001, '壱億壱'],
    [1000010000, '壱拾億壱萬'],
  ];
  for (const [n, expected] of cases) expect(numberToKanji(n, opt)).toBe(expected);
});

test('numberToKanji の戻り値は kanjiToNumber で元の数に戻る', () => {
  // 固定した種の mulberry32。26 ビットと 27 ビットの 2 回の抽選で 53 ビットの範囲に届かせる
  let seed = 0x2024;
  const next = (): number => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const values: number[] = [MAX];
  for (let i = 0; i <= 100000; i++) values.push(i);
  for (let e = 0; e <= 15; e++) values.push(10 ** e);
  for (let i = 0; i < 10000; i++) {
    values.push(
      (Math.floor(next() * 2 ** 26) * 2 ** 27 + Math.floor(next() * 2 ** 27)) % (MAX + 1),
    );
  }
  const wrong: string[] = [];
  for (const style of styles) {
    for (let i = 0; i < values.length; i++) {
      const n = values[i];
      const s = numberToKanji(n, { style });
      if (kanjiToNumber(s) !== n) wrong.push(style + ':' + n + ':' + s);
    }
  }
  expect(wrong).toEqual([]);
});

test('numberToKanji は数値でない n で TypeError', () => {
  for (const n of ['1', 1n, null, undefined]) {
    expect(() => numberToKanji(n as never)).toThrow(TypeError);
  }
});

test('numberToKanji は範囲外・整数でない n で RangeError', () => {
  for (const n of [-1, 1.5, Number.NaN, Infinity, -Infinity, MAX + 1]) {
    expect(() => numberToKanji(n)).toThrow(RangeError);
  }
});

test('numberToKanji は style が不正なら TypeError、undefined は省略と同じ', () => {
  expect(() => numberToKanji(1, { style: 'foo' as never })).toThrow(TypeError);
  expect(numberToKanji(1234, { style: undefined })).toBe('千二百三十四');
  expect(numberToKanji(1234, {})).toBe('千二百三十四');
});
