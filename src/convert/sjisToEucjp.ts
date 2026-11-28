import { toBytes } from '../_internal/bytes';
import { hasDuplicate, remapDuplicate } from '../_internal/cp932-duplicate';
import { FALLBACK_CHARACTER, at } from '../_internal/japanese-convert';
import type { BytesInput } from '../types';

/**
 * Shift_JIS のバイト列を EUC-JP のバイト列に変換する。
 *
 * @param bytes - Shift_JIS のバイト列（`Uint8Array`・`number[]`・`ArrayBuffer`）
 * @returns EUC-JP のバイト列（新しい `Uint8Array`）
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * sjisToEucjp(new Uint8Array([0x82, 0xa0])); // Uint8Array [0xa4, 0xa2]
 */
export function sjisToEucjp(bytes: BytesInput): Uint8Array {
  const data = toBytes(bytes);
  const len = data.length;
  const results = new Uint8Array(len * 2);
  let n = 0;

  for (let i = 0; i < len; i++) {
    let b1 = at(data, i);
    if (b1 >= 0xa1 && b1 <= 0xdf) {
      results[n++] = 0x8e;
      results[n++] = b1;
    } else if (b1 >= 0x81) {
      let b2 = at(data, ++i);
      if (b2 === 0x7f) {
        results[n++] = FALLBACK_CHARACTER;
        continue;
      }
      if (hasDuplicate(b1)) {
        const remapped = remapDuplicate(b1, b2);
        b1 = remapped >> 8;
        b2 = remapped & 0xff;
      }
      b1 <<= 1;
      if (b2 < 0x9f) {
        if (b1 < 0x13f) b1 -= 0x61;
        else b1 -= 0xe1;
        if (b2 > 0x7e) b2 += 0x60;
        else b2 += 0x61;
      } else {
        if (b1 < 0x13f) b1 -= 0x60;
        else b1 -= 0xe0;
        b2 += 0x02;
      }
      results[n++] = b1 & 0xff;
      results[n++] = b2 & 0xff;
    } else {
      results[n++] = b1 & 0xff;
    }
  }
  return results.slice(0, n);
}
