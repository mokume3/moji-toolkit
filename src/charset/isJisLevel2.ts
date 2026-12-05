import { assertString } from '../_internal/bytes';
import { allowSet } from '../_internal/charset/allow';
import {
  jisLevel1Bitset,
  jisLevel2Bitset,
  matchesKanjiLevels,
} from '../_internal/charset/jis-level';
import type { JisLevel2Options } from '../types';

/**
 * すべての文字が JIS 第 2 水準までの漢字か判定する。
 *
 * 既定では JIS X 0208 の 16〜84 区の漢字（第 1 水準と第 2 水準）6,355 字を含む。`only` が真のときは、
 * 48〜84 区の第 2 水準の漢字 3,390 字だけを含む。かな・記号・空白は含まないので、許すときは `allow` に渡す。
 *
 * @param str - 調べる文字列
 * @param options - オプション
 * @param options.allow - 含める文字に足す文字（コードポイント単位）
 * @param options.only - `true` のとき、第 1 水準の漢字を含めず、第 2 水準の漢字だけにする
 * @returns すべての文字が第 2 水準までの漢字（`only` のときは第 2 水準の漢字）か `allow` の文字なら `true`（空文字列も `true`）
 * @throws {TypeError} `str` が文字列でないとき、`options.allow` が文字列でないとき
 *
 * @example
 * isJisLevel2('山田凜'); // true
 * isJisLevel2('山田凜', { only: true }); // false
 * isJisLevel2('凜熙', { only: true }); // true
 * isJisLevel2('山田\u3000凜', { allow: '\u3000' }); // true
 */
export function isJisLevel2(str: string, options?: JisLevel2Options): boolean {
  assertString(str);
  const allow = allowSet(options);
  if (options?.only) return matchesKanjiLevels(str, jisLevel2Bitset(), undefined, allow);
  return matchesKanjiLevels(str, jisLevel1Bitset(), jisLevel2Bitset(), allow);
}
