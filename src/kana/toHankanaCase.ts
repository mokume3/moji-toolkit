import { assertString, convertedToString } from '../_internal/bytes';
import {
  getHankanaTable,
  HANKANA_BASE,
  HANKANA_MARKS,
  hankanaSonant,
} from '../_internal/kana-table';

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
    if (c >= 0x3001 && c <= 0x30fc) {
      const t = table[c - HANKANA_BASE];
      if (t !== 0) {
        out[n++] = t;
        continue;
      }
    }
    if (c === 0x30f4 || c === 0x30f7 || c === 0x30fa) {
      out[n++] = hankanaSonant(c);
      out[n++] = 0xff9e;
    } else if (c >= 0x30ab && c <= 0x30c9) {
      out[n++] = table[c - 1 - HANKANA_BASE];
      out[n++] = 0xff9e;
    } else if (c >= 0x30cf && c <= 0x30dd) {
      const d = c % 3;
      out[n++] = table[c - d - HANKANA_BASE];
      out[n++] = HANKANA_MARKS[d - 1];
    } else {
      out[n++] = c;
    }
  }
  return convertedToString(str, out, n);
}
