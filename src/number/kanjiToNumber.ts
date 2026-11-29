import { assertString } from '../_internal/bytes';
import { parseKanjiNumber } from '../_internal/kanji-number';

/**
 * 漢数字（算用数字・全角数字・大字との混ぜ書きも可）を数値にする。
 *
 * 読めない書き方、空文字列、`Number.MAX_SAFE_INTEGER` を超える値は `NaN` を返す。
 * 単位の並び（「千二百三十四」）と数字の並び（「二〇二四」）のどちらも読める。
 *
 * @param str - 読む文字列
 * @returns 数値。読めないときは `NaN`
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * kanjiToNumber('千二百三十四'); // 1234
 * kanjiToNumber('二〇二四'); // 2024
 * kanjiToNumber('1万2千'); // 12000
 * kanjiToNumber('壱萬弐阡'); // 12000
 * kanjiToNumber('十百'); // NaN
 */
export function kanjiToNumber(str: string): number {
  assertString(str);
  return parseKanjiNumber(str, 0, str.length);
}
