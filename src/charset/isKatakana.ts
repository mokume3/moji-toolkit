import { assertString } from '../_internal/bytes';
import { allowedAt, allowSet } from '../_internal/charset/allow';
import type { KanaCharsetOptions } from '../types';

/**
 * すべての文字が全角カタカナか判定する。
 *
 * ァ〜ヺ（U+30A1〜U+30FA）、長音「ー」、ヽヾヿ、小書きの ㇰ〜ㇿ（U+31F0〜U+31FF）、濁点・半濁点（結合用と単独の U+3099〜U+309C）を含む。
 * 空白・中黒「・」・句読点は含まないので、許すときは `allow` に渡す。
 *
 * @param str - 調べる文字列
 * @param options - オプション
 * @param options.allow - 含める文字に足す文字（コードポイント単位）
 * @returns すべての文字が全角カタカナか `allow` の文字なら `true`（空文字列も `true`）
 * @throws {TypeError} `str` が文字列でないとき、`options.allow` が文字列でないとき
 *
 * @example
 * isKatakana('ハーバー'); // true
 * isKatakana('ヤマダ\u3000タロウ'); // false
 * isKatakana('ヤマダ\u3000タロウ', { allow: '\u3000' }); // true
 */
export function isKatakana(str: string, options?: KanaCharsetOptions): boolean {
  assertString(str);
  const allow = allowSet(options);
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (
      (c >= 0x30a1 && c <= 0x30fa) ||
      (c >= 0x30fc && c <= 0x30ff) ||
      (c >= 0x31f0 && c <= 0x31ff) ||
      (c >= 0x3099 && c <= 0x309c)
    ) {
      continue;
    }
    const n = allowedAt(str, i, allow);
    if (n === 0) return false;
    i += n - 1;
  }
  return true;
}
