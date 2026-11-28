import { assertString, toBytes } from '../_internal/bytes';
import type { BytesInput } from '../types';

const HEX = '0123456789ABCDEF';

/** encodeURIComponent 相当のパーセントエンコード（バイト列入力） */
export function urlEncode(data: BytesInput): string {
  const bytes = toBytes(data);
  const len = bytes.length;
  let out = '';
  for (let i = 0; i < len; i++) {
    const b = bytes[i];
    if (
      (b >= 0x61 && b <= 0x7a) ||
      (b >= 0x41 && b <= 0x5a) ||
      (b >= 0x30 && b <= 0x39) ||
      b === 0x21 ||
      (b >= 0x27 && b <= 0x2a) ||
      b === 0x2d ||
      b === 0x2e ||
      b === 0x5f ||
      b === 0x7e
    ) {
      out += String.fromCharCode(b);
    } else {
      out += '%' + HEX[b >> 4] + HEX[b & 0xf];
    }
  }
  return out;
}

/**
 * パーセントエンコードされた文字列をバイト列にする。
 * `%` 以外の文字はコード単位を 256 で割った剰余、不正なエスケープ（NaN）は 0 になる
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
      out[n++] = parseInt(str.charAt(i++) + str.charAt(i++), 16);
    } else {
      out[n++] = c;
    }
  }
  return out.slice(0, n);
}
