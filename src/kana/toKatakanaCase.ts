import { assertString, convertedToString } from '../_internal/bytes';

/**
 * 全角ひらがなを全角カタカナにする。
 *
 * 「わ゛ゐ゛ゑ゛を゛」は「ヷヸヹヺ」に結合する。
 *
 * @param str - 変換する文字列
 * @returns 変換後の文字列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * toKatakanaCase('あいう'); // 'アイウ'
 */
export function toKatakanaCase(str: string): string {
  assertString(str);
  const len = str.length;
  const out = new Uint16Array(len);
  let n = 0;
  for (let i = 0; i < len; i++) {
    let c = str.charCodeAt(i);
    if (c >= 0x3041 && c <= 0x3096) {
      if (c >= 0x308f && c <= 0x3092 && i + 1 < len && str.charCodeAt(i + 1) === 0x309b) {
        c = c - 0x308f + 0x30f7; // わ゛ゐ゛ゑ゛を゛ -> ヷヸヹヺ
        i++;
      } else {
        c += 0x60;
      }
    }
    out[n++] = c;
  }
  return convertedToString(str, out, n);
}
