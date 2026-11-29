import { expect, test } from 'vitest';
import { formatKanjiNumber, parseKanjiNumber } from '../src/_internal/kanji-number';

test('parseKanjiNumber は文字列の一部を読む', () => {
  expect(parseKanjiNumber('令和十一年', 2, 4)).toBe(11);
  expect(parseKanjiNumber('x二〇二四y', 1, 5)).toBe(2024);
  expect(parseKanjiNumber('十一', 0, 0)).toBeNaN();
  expect(parseKanjiNumber('十一年', 0, 3)).toBeNaN();
});

test('formatKanjiNumber は 3 つの書き方で書く', () => {
  expect(formatKanjiNumber(29, 'unit')).toBe('二十九');
  expect(formatKanjiNumber(2024, 'positional')).toBe('二〇二四');
  expect(formatKanjiNumber(12000, 'daiji')).toBe('壱萬弐阡');
});
