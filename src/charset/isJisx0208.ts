import { assertString } from '../_internal/bytes';
import { matchesAll } from '../_internal/charset/bitset';
import { jisx0208Bitset } from '../_internal/charset/jisx0208';
import type { JisCharsetOptions } from '../types';

/**
 * すべての文字が JIS X 0208 に含まれるか。
 *
 * ASCII の範囲の形は `asciiForms` が真のときだけ含む。
 *
 * @param str - 調べる文字列
 * @param options - オプション
 * @param options.asciiForms - `true` のとき、ASCII の範囲の形（`\` や英数字など）も含める
 * @returns すべての文字が JIS X 0208 に含まれれば `true`（空文字列も `true`）
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * isJisx0208('山田'); // true
 * isJisx0208('ABC'); // false
 * isJisx0208('ABC', { asciiForms: true }); // true
 */
export function isJisx0208(str: string, options?: JisCharsetOptions): boolean {
  assertString(str);
  return matchesAll(str, jisx0208Bitset(), !!(options && options.asciiForms));
}
