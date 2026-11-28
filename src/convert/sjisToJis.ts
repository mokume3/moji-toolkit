import type { BytesInput } from '../types';
import { toBytes } from '../_internal/bytes';
import { FALLBACK_CHARACTER, at } from '../_internal/japanese-convert';
import { hasDuplicate, remapDuplicate } from '../_internal/cp932-duplicate';

/**
 * Shift_JIS のバイト列を ISO-2022-JP（JIS）のバイト列に変換する。
 *
 * @param bytes - Shift_JIS のバイト列（`Uint8Array`・`number[]`・`ArrayBuffer`）
 * @returns JIS（ISO-2022-JP）のバイト列（新しい `Uint8Array`）
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * sjisToJis(new Uint8Array([0x82, 0xa0])); // Uint8Array [0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42]
 */
export function sjisToJis(bytes: BytesInput): Uint8Array {
  const data = toBytes(bytes);
  const len = data.length;
  const results = new Uint8Array(len * 4 + 4);
  let index = 0;
  let n = 0;

  for (let i = 0; i < len; i++) {
    let b1 = at(data, i);
    if (b1 >= 0xa1 && b1 <= 0xdf) {
      if (index !== 2) {
        index = 2;
        results[n++] = 0x1b;
        results[n++] = 0x28;
        results[n++] = 0x49;
      }
      results[n++] = (b1 - 0x80) & 0xff;
    } else if (b1 >= 0x80) {
      let b2 = at(data, ++i);
      if (b2 === 0x7f) {
        if (index !== 0) {
          index = 0;
          results[n++] = 0x1b;
          results[n++] = 0x28;
          results[n++] = 0x42;
        }
        results[n++] = FALLBACK_CHARACTER;
        continue;
      }
      if (index !== 1) {
        index = 1;
        results[n++] = 0x1b;
        results[n++] = 0x24;
        results[n++] = 0x42;
      }
      if (hasDuplicate(b1)) {
        const remapped = remapDuplicate(b1, b2);
        b1 = remapped >> 8;
        b2 = remapped & 0xff;
      }
      b1 <<= 1;
      if (b2 < 0x9f) {
        if (b1 < 0x13f) b1 -= 0xe1;
        else b1 -= 0x61;
        if (b2 > 0x7e) b2 -= 0x20;
        else b2 -= 0x1f;
      } else {
        if (b1 < 0x13f) b1 -= 0xe0;
        else b1 -= 0x60;
        b2 -= 0x7e;
      }
      results[n++] = b1 & 0xff;
      results[n++] = b2 & 0xff;
    } else {
      if (index !== 0) {
        index = 0;
        results[n++] = 0x1b;
        results[n++] = 0x28;
        results[n++] = 0x42;
      }
      results[n++] = b1 & 0xff;
    }
  }

  if (index !== 0) {
    results[n++] = 0x1b;
    results[n++] = 0x28;
    results[n++] = 0x42;
  }
  return results.slice(0, n);
}
