import { assertString } from '../_internal/bytes';
import { allowSet } from '../_internal/charset/allow';
import { jisLevel1Bitset, matchesKanjiLevels } from '../_internal/charset/jis-level';
import type { JisLevel1Options } from '../types';

/**
 * すべての文字が JIS 第 1 水準の漢字か判定する。
 *
 * JIS X 0208 の 16〜47 区の漢字 2,965 字を含む。かな・記号・空白は含まないので、許すときは `allow` に渡す。
 *
 * @param str - 調べる文字列
 * @param options - オプション
 * @param options.allow - 含める文字に足す文字（コードポイント単位）
 * @returns すべての文字が第 1 水準の漢字か `allow` の文字なら `true`（空文字列も `true`）
 * @throws {TypeError} `str` が文字列でないとき、`options.allow` が文字列でないとき
 *
 * @example
 * isJisLevel1('山田太郎'); // true
 * isJisLevel1('山田凜'); // false
 * isJisLevel1('山田\u3000太郎'); // false
 * isJisLevel1('山田\u3000太郎', { allow: '\u3000' }); // true
 */
export function isJisLevel1(str: string, options?: JisLevel1Options): boolean {
  assertString(str);
  // 表を作る前に allow を検査し、表を作れない環境でも引数の誤りを TypeError で知らせる
  const allow = allowSet(options);
  return matchesKanjiLevels(str, jisLevel1Bitset(), undefined, allow);
}
