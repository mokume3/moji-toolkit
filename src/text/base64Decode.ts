import { getBase64DecodeTable } from '../_internal/base64';
import { assertString } from '../_internal/bytes';

/** 文字（コード単位）c の 6 ビットの値。Base64 の文字でなければ -1（範囲外の位置の NaN も -1） */
function value(t: Int8Array, c: number): number {
  return c < 0x80 ? t[c] : -1;
}

/**
 * Base64 文字列をバイト列にする。
 *
 * 不正な文字は読み飛ばし、`=` で終了する（encoding.js と同じ解釈）。
 *
 * @param str - Base64 文字列
 * @returns 復号したバイト列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * base64Decode('QUJD'); // Uint8Array [0x41, 0x42, 0x43]
 */
export function base64Decode(str: string): Uint8Array {
  assertString(str);
  const t = getBase64DecodeTable();
  const len = str.length;
  const out = new Uint8Array(Math.ceil(len / 4) * 3 + 3);
  let n = 0;
  let i = 0;
  while (i < len) {
    let c1: number;
    do {
      c1 = value(t, str.charCodeAt(i++));
    } while (i < len && c1 === -1);
    if (c1 === -1) break;

    let c2: number;
    do {
      c2 = value(t, str.charCodeAt(i++));
    } while (i < len && c2 === -1);
    if (c2 === -1) break;

    out[n++] = (c1 << 2) | ((c2 & 0x30) >> 4);

    let c3: number;
    do {
      c3 = str.charCodeAt(i++);
      if (c3 === 61) return out.slice(0, n);
      c3 = value(t, c3);
    } while (i < len && c3 === -1);
    if (c3 === -1) break;

    out[n++] = ((c2 & 0xf) << 4) | ((c3 & 0x3c) >> 2);

    let c4: number;
    do {
      c4 = str.charCodeAt(i++);
      if (c4 === 61) return out.slice(0, n);
      c4 = value(t, c4);
    } while (i < len && c4 === -1);
    if (c4 === -1) break;

    out[n++] = ((c3 & 0x03) << 6) | c4;
  }
  return out.slice(0, n);
}
