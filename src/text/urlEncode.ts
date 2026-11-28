import { toBytes } from '../_internal/bytes';
import type { BytesInput } from '../types';

const HEX = '0123456789ABCDEF';

/**
 * バイト列を `encodeURIComponent` 相当でパーセントエンコードする。
 *
 * @param data - 符号化するバイト列
 * @returns パーセントエンコードした文字列
 * @throws {TypeError} `data` がバイト列として読めないとき
 *
 * @example
 * urlEncode([0x82, 0xa0, 0x41]); // '%82%A0A'
 */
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
