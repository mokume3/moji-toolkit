import { assertString } from '../_internal/bytes';
import { encodeWellFormedUtf8 } from '../_internal/utf8-native';

/**
 * 文字列を UTF-8 のバイト列にする。
 *
 * 単独のサロゲートは、そのコードポイントのまま 3 バイトで書き出す（encoding.js と同じ）。
 *
 * @param str - 変換する文字列
 * @returns UTF-8 のバイト列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * encodeUtf8('あ'); // Uint8Array [0xe3, 0x81, 0x82]
 */
export function encodeUtf8(str: string): Uint8Array {
  assertString(str);
  const native = encodeWellFormedUtf8(str);
  if (native !== null) return native;
  const len = str.length;
  const out = new Uint8Array(len * 3);
  let n = 0;
  for (let i = 0; i < len; i++) {
    let c = str.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < len) {
      const second = str.charCodeAt(i + 1);
      if (second >= 0xdc00 && second <= 0xdfff) {
        c = (c - 0xd800) * 0x400 + second - 0xdc00 + 0x10000;
        i++;
      }
    }
    if (c < 0x80) {
      out[n++] = c;
    } else if (c < 0x800) {
      out[n++] = 0xc0 | (c >> 6);
      out[n++] = 0x80 | (c & 0x3f);
    } else if (c < 0x10000) {
      out[n++] = 0xe0 | (c >> 12);
      out[n++] = 0x80 | ((c >> 6) & 0x3f);
      out[n++] = 0x80 | (c & 0x3f);
    } else {
      out[n++] = 0xf0 | (c >> 18);
      out[n++] = 0x80 | ((c >> 12) & 0x3f);
      out[n++] = 0x80 | ((c >> 6) & 0x3f);
      out[n++] = 0x80 | (c & 0x3f);
    }
  }
  return out.slice(0, n);
}
