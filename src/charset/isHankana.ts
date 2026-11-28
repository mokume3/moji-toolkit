import { assertString } from '../_internal/bytes';
import { allowedAt, allowSet } from '../_internal/charset/allow';
import type { KanaCharsetOptions } from '../types';

/**
 * すべての文字が半角カタカナか判定する。
 *
 * ｦ〜ﾟ（U+FF66〜U+FF9F。長音 ｰ と濁点 ﾞﾟ を含む）を含む。半角の句読点「｡｢｣､･」（U+FF61〜U+FF65）と空白は含まないので、
 * 許すときは `allow` に渡す。
 *
 * @param str - 調べる文字列
 * @param options - オプション
 * @param options.allow - 含める文字に足す文字（コードポイント単位）
 * @returns すべての文字が半角カタカナか `allow` の文字なら `true`（空文字列も `true`）
 * @throws {TypeError} `str` が文字列でないとき、`options.allow` が文字列でないとき
 *
 * @example
 * isHankana('ｶﾞｯｺｳ'); // true
 * isHankana('ｶﾞｯｺｳ｡'); // false
 * isHankana('ﾔﾏﾀﾞ ﾀﾛｳ', { allow: ' ' }); // true
 */
export function isHankana(str: string, options?: KanaCharsetOptions): boolean {
  assertString(str);
  const allow = allowSet(options);
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (c >= 0xff66 && c <= 0xff9f) continue;
    const n = allowedAt(str, i, allow);
    if (n === 0) return false;
    i += n - 1;
  }
  return true;
}
