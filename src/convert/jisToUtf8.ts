import type { BytesInput } from '../types';
import { toBytes } from '../_internal/bytes';
import { jisUtf8Bytes } from '../_internal/jis';

/**
 * ISO-2022-JP（JIS）のバイト列を UTF-8 のバイト列に変換する。
 *
 * 通常モードの 8 ビットのバイトはそのまま通す（encoding.js の JISToUTF8 と同じ）。
 *
 * @param bytes - JIS（ISO-2022-JP）のバイト列（`Uint8Array`・`number[]`・`ArrayBuffer`）
 * @returns UTF-8 のバイト列（新しい `Uint8Array`）
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * jisToUtf8(new Uint8Array([0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42])); // Uint8Array [0xe3, 0x81, 0x82]
 */
export function jisToUtf8(bytes: BytesInput): Uint8Array {
  return jisUtf8Bytes(toBytes(bytes));
}
