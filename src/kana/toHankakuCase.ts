import { assertString, convertedToString } from '../_internal/bytes';

/**
 * 全角英数記号を半角にする。
 *
 * 対象は U+FF01〜U+FF5E。
 *
 * @param str - 変換する文字列
 * @returns 変換後の文字列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * toHankakuCase('Ａｂｃ１！'); // 'Abc1!'
 */
export function toHankakuCase(str: string): string {
  assertString(str);
  const len = str.length;
  const out = new Uint16Array(len);
  for (let i = 0; i < len; i++) {
    const c = str.charCodeAt(i);
    out[i] = c >= 0xff01 && c <= 0xff5e ? c - 0xfee0 : c;
  }
  return convertedToString(str, out, len);
}
