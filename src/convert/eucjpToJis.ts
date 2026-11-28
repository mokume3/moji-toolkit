import type { BytesInput } from '../types';
import { toBytes } from '../_internal/bytes';
import { at } from '../_internal/japanese-convert';

/**
 * EUC-JP のバイト列を ISO-2022-JP（JIS）のバイト列に変換する。
 *
 * @param bytes - EUC-JP のバイト列（`Uint8Array`・`number[]`・`ArrayBuffer`）
 * @returns JIS（ISO-2022-JP）のバイト列（新しい `Uint8Array`）
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * eucjpToJis(new Uint8Array([0xa4, 0xa2])); // Uint8Array [0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42]
 */
export function eucjpToJis(bytes: BytesInput): Uint8Array {
  const data = toBytes(bytes);
  const len = data.length;
  const results = new Uint8Array(len * 4 + 5);
  let index = 0;
  let n = 0;

  for (let i = 0; i < len; i++) {
    const b = at(data, i);
    if (b === 0x8e) {
      if (index !== 2) {
        index = 2;
        results[n++] = 0x1b;
        results[n++] = 0x28;
        results[n++] = 0x49;
      }
      results[n++] = (at(data, ++i) - 0x80) & 0xff;
    } else if (b === 0x8f) {
      if (index !== 3) {
        index = 3;
        results[n++] = 0x1b;
        results[n++] = 0x24;
        results[n++] = 0x28;
        results[n++] = 0x44;
      }
      results[n++] = (at(data, ++i) - 0x80) & 0xff;
      results[n++] = (at(data, ++i) - 0x80) & 0xff;
    } else if (b > 0x8e) {
      if (index !== 1) {
        index = 1;
        results[n++] = 0x1b;
        results[n++] = 0x24;
        results[n++] = 0x42;
      }
      results[n++] = (b - 0x80) & 0xff;
      results[n++] = (at(data, ++i) - 0x80) & 0xff;
    } else {
      if (index !== 0) {
        index = 0;
        results[n++] = 0x1b;
        results[n++] = 0x28;
        results[n++] = 0x42;
      }
      results[n++] = b & 0xff;
    }
  }

  if (index !== 0) {
    results[n++] = 0x1b;
    results[n++] = 0x28;
    results[n++] = 0x42;
  }
  return results.slice(0, n);
}
