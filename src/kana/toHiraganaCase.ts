import { assertString, convertedToString } from '../_internal/bytes';

/**
 * 全角カタカナを全角ひらがなにする。
 *
 * 「ヷヸヹヺ」は「わ゛ゐ゛ゑ゛を゛」の 2 単位になる。
 *
 * @param str - 変換する文字列
 * @returns 変換後の文字列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * toHiraganaCase('アイウヴ'); // 'あいうゔ'
 */
export function toHiraganaCase(str: string): string {
  assertString(str);
  const len = str.length;
  // 「ワ゛」等は 2 単位になるので最大 2 倍
  const out = new Uint16Array(len * 2);
  let n = 0;
  for (let i = 0; i < len; i++) {
    let c = str.charCodeAt(i);
    if (c >= 0x30a1 && c <= 0x30f6) {
      c -= 0x60;
    } else if (c >= 0x30f7 && c <= 0x30fa) {
      out[n++] = c - 0x30f7 + 0x308f; // ワヰヱヲ -> わゐゑを
      c = 0x309b;
    }
    out[n++] = c;
  }
  return convertedToString(str, out, n);
}
