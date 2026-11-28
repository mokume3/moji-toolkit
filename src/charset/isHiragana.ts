import { assertString } from '../_internal/bytes';
import { allowedAt, allowSet } from '../_internal/charset/allow';
import type { KanaCharsetOptions } from '../types';

/**
 * すべての文字がひらがなか判定する。
 *
 * ぁ〜ゖ（U+3041〜U+3096）、濁点・半濁点（結合用と単独の U+3099〜U+309C）、ゝゞゟ（U+309D〜U+309F）、長音「ー」を含む。
 * 長音はカタカナのブロックにあるが、「らーめん」のようにひらがなの中でも使うので含める。
 * 空白・句読点は含まないので、許すときは `allow` に渡す。
 *
 * @param str - 調べる文字列
 * @param options - オプション
 * @param options.allow - 含める文字に足す文字（コードポイント単位）
 * @returns すべての文字がひらがなか `allow` の文字なら `true`（空文字列も `true`）
 * @throws {TypeError} `str` が文字列でないとき、`options.allow` が文字列でないとき
 *
 * @example
 * isHiragana('らーめん'); // true
 * isHiragana('ひらがな、カタカナ'); // false
 * isHiragana('やまだ たろう', { allow: ' ' }); // true
 */
export function isHiragana(str: string, options?: KanaCharsetOptions): boolean {
  assertString(str);
  const allow = allowSet(options);
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if ((c >= 0x3041 && c <= 0x3096) || (c >= 0x3099 && c <= 0x309f) || c === 0x30fc) continue;
    const n = allowedAt(str, i, allow);
    if (n === 0) return false;
    i += n - 1;
  }
  return true;
}
