import type { BytesInput } from '../types';
import { toBytes } from '../_internal/bytes';
import { FALLBACK_CHARACTER, at } from '../_internal/japanese-convert';

/**
 * EUC-JP のバイト列を Shift_JIS のバイト列に変換する。
 *
 * @param bytes - EUC-JP のバイト列（`Uint8Array`・`number[]`・`ArrayBuffer`）
 * @returns Shift_JIS のバイト列（新しい `Uint8Array`）
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * eucjpToSjis(new Uint8Array([0xa4, 0xa2])); // Uint8Array [0x82, 0xa0]
 */
export function eucjpToSjis(bytes: BytesInput): Uint8Array {
  const data = toBytes(bytes);
  const len = data.length;
  const results = new Uint8Array(len + 1);
  let n = 0;

  for (let i = 0; i < len; i++) {
    let b1 = at(data, i);
    if (b1 === 0x8f) {
      results[n++] = FALLBACK_CHARACTER;
      i += 2;
    } else if (b1 > 0x8e) {
      let b2 = at(data, ++i);
      if (b1 & 0x01) {
        b1 >>= 1;
        if (b1 < 0x6f) b1 += 0x31;
        else b1 += 0x71;
        if (b2 > 0xdf) b2 -= 0x60;
        else b2 -= 0x61;
      } else {
        b1 >>= 1;
        if (b1 <= 0x6f) b1 += 0x30;
        else b1 += 0x70;
        b2 -= 0x02;
      }
      results[n++] = b1 & 0xff;
      results[n++] = b2 & 0xff;
    } else if (b1 === 0x8e) {
      results[n++] = at(data, ++i) & 0xff;
    } else {
      results[n++] = b1 & 0xff;
    }
  }
  return results.slice(0, n);
}
