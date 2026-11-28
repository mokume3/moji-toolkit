import { assertString, convertedToString } from '../_internal/bytes';
import { getZenkanaTable } from '../_internal/kana-table';

/**
 * 半角カタカナを全角カタカナにする。
 *
 * 濁点・半濁点は直前の文字と結合する。
 *
 * @param str - 変換する文字列
 * @returns 変換後の文字列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * toZenkanaCase('ｶﾞｷ'); // 'ガキ'
 */
export function toZenkanaCase(str: string): string {
  assertString(str);
  const len = str.length;
  const table = getZenkanaTable();
  const out = new Uint16Array(len);
  let n = 0;
  for (let i = 0; i < len; i++) {
    let c = str.charCodeAt(i);
    if (c > 0xff60 && c < 0xffa0) {
      let code = table[c - 0xff61];
      if (i + 1 < len) {
        const next = str.charCodeAt(i + 1);
        if (next === 0xff9e && c === 0xff73) {
          code = 0x30f4;
          i++;
        } else if (next === 0xff9e && c === 0xff9c) {
          code = 0x30f7;
          i++;
        } else if (next === 0xff9e && c === 0xff66) {
          code = 0x30fa;
          i++;
        } else if (next === 0xff9e && ((c > 0xff75 && c < 0xff85) || (c > 0xff89 && c < 0xff8f))) {
          code++;
          i++;
        } else if (next === 0xff9f && c > 0xff89 && c < 0xff8f) {
          code += 2;
          i++;
        }
      }
      c = code;
    }
    out[n++] = c;
  }
  return convertedToString(str, out, n);
}
