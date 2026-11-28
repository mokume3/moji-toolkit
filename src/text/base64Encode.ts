import { BASE64_CHARS } from '../_internal/base64';
import { toBytes } from '../_internal/bytes';
import type { BytesInput } from '../types';

/**
 * バイト列を Base64 文字列にする。
 *
 * @param data - 符号化するバイト列
 * @returns Base64 文字列（末尾は `=` で埋める）
 * @throws {TypeError} `data` がバイト列として読めないとき
 *
 * @example
 * base64Encode([0x41, 0x42, 0x43]); // 'QUJD'
 */
export function base64Encode(data: BytesInput): string {
  const bytes = toBytes(data);
  const len = bytes.length;
  let out = '';
  let i = 0;
  while (i < len) {
    const c1 = bytes[i++];
    if (i === len) {
      out += BASE64_CHARS[c1 >> 2] + BASE64_CHARS[(c1 & 0x3) << 4] + '==';
      break;
    }
    const c2 = bytes[i++];
    if (i === len) {
      out +=
        BASE64_CHARS[c1 >> 2] +
        BASE64_CHARS[((c1 & 0x3) << 4) | (c2 >> 4)] +
        BASE64_CHARS[(c2 & 0xf) << 2] +
        '=';
      break;
    }
    const c3 = bytes[i++];
    out +=
      BASE64_CHARS[c1 >> 2] +
      BASE64_CHARS[((c1 & 0x3) << 4) | (c2 >> 4)] +
      BASE64_CHARS[((c2 & 0xf) << 2) | (c3 >> 6)] +
      BASE64_CHARS[c3 & 0x3f];
  }
  return out;
}
