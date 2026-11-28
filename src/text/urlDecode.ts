import { assertString } from '../_internal/bytes';

/**
 * パーセントエンコードされた文字列をバイト列にする。
 *
 * `%` 以外の文字はコード単位を 256 で割った剰余、不正なエスケープ（NaN）は 0 になる。
 *
 * @param str - パーセントエンコードされた文字列
 * @returns 復号したバイト列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * urlDecode('%82%A0A'); // Uint8Array [0x82, 0xa0, 0x41]
 */
export function urlDecode(str: string): Uint8Array {
  assertString(str);
  const len = str.length;
  const out = new Uint8Array(len);
  let n = 0;
  let i = 0;
  while (i < len) {
    const c = str.charCodeAt(i++);
    if (c === 0x25) {
      out[n++] = Number.parseInt(str.charAt(i++) + str.charAt(i++), 16);
    } else {
      out[n++] = c;
    }
  }
  return out.slice(0, n);
}
