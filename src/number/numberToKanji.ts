import { formatKanjiNumber } from '../_internal/kanji-number';
import type { NumberToKanjiOptions } from '../types';

/**
 * 数値（0 以上の整数）を漢数字にする。
 *
 * 戻り値は `kanjiToNumber` で同じ数に戻る。`-0` は 0 として扱う。
 *
 * @param n - 変える数。0 以上 `Number.MAX_SAFE_INTEGER` 以下の整数
 * @param options - オプション
 * @param options.style - 書き方。`'unit'`（単位を使う。既定）・`'positional'`（数字を並べる）・`'daiji'`（大字）
 * @returns 漢数字の文字列
 * @throws {TypeError} `n` が数値でないとき、`options.style` が上の 3 つ以外のとき
 * @throws {RangeError} `n` が負の数・整数でない数・`NaN`・`Number.MAX_SAFE_INTEGER` を超える数のとき
 *
 * @example
 * numberToKanji(1234); // '千二百三十四'
 * numberToKanji(2024, { style: 'positional' }); // '二〇二四'
 * numberToKanji(12000, { style: 'daiji' }); // '壱萬弐阡'
 */
export function numberToKanji(n: number, options?: NumberToKanjiOptions): string {
  if (typeof n !== 'number') {
    throw new TypeError(
      'moji-toolkit: expected a number but got ' + (n === null ? 'null' : typeof n) + '.',
    );
  }
  const style = options?.style ?? 'unit';
  if (style !== 'unit' && style !== 'positional' && style !== 'daiji') {
    throw new TypeError('moji-toolkit: style must be "unit", "positional" or "daiji".');
  }
  if (!Number.isInteger(n) || n < 0 || n > Number.MAX_SAFE_INTEGER) {
    throw new RangeError(
      'moji-toolkit: expected an integer from 0 to Number.MAX_SAFE_INTEGER but got ' +
        String(n) +
        '.',
    );
  }
  return formatKanjiNumber(n, style);
}
