import { assertString, convertedToString } from '../_internal/bytes';
import { getHankanaTable, HANKANA_BASE } from '../_internal/kana-table';

/**
 * 全角カタカナを半角カタカナにする。
 *
 * 濁点・半濁点は別単位になる。
 *
 * @param str - 変換する文字列
 * @returns 変換後の文字列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * toHankanaCase('ガキ'); // 'ｶﾞｷ'
 */
export function toHankanaCase(str: string): string {
  assertString(str);
  const len = str.length;
  const table = getHankanaTable();
  // 濁点付きは 2 単位になるので最大 2 倍
  const out = new Uint16Array(len * 2);
  let n = 0;
  for (let i = 0; i < len; i++) {
    const c = str.charCodeAt(i);
    const d = c - HANKANA_BASE;
    // 表の範囲（U+3000〜U+30FF）の外なら 0 にする。(d | (0xff - d)) >> 31 は範囲外で -1、範囲内で 0。
    // 漢字・かな・英字が混ざる文では「範囲内か」の分岐の予測が外れやすいので、分岐せずに表を引く
    const t = (table[d & 0xff] & ~((d | (0xff - d)) >> 31)) >>> 0;
    if (t === 0) {
      out[n++] = c;
    } else {
      out[n++] = t & 0xffff;
      if (t > 0xffff) out[n++] = t >>> 16;
    }
  }
  return convertedToString(str, out, n);
}
