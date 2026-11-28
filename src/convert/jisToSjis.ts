import { jisConvert } from '../_internal/japanese-convert';
import type { BytesInput } from '../types';

/**
 * ISO-2022-JP（JIS）のバイト列を Shift_JIS のバイト列に変換する。
 *
 * @param bytes - JIS（ISO-2022-JP）のバイト列（`Uint8Array`・`number[]`・`ArrayBuffer`）
 * @returns Shift_JIS のバイト列（新しい `Uint8Array`）
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * jisToSjis(new Uint8Array([0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42])); // Uint8Array [0x82, 0xa0]
 */
export function jisToSjis(bytes: BytesInput): Uint8Array {
  return jisConvert(bytes, 'sjis');
}
