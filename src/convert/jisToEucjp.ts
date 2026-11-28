import type { BytesInput } from '../types';
import { jisConvert } from '../_internal/japanese-convert';

/**
 * ISO-2022-JP（JIS）のバイト列を EUC-JP のバイト列に変換する。
 *
 * @param bytes - JIS（ISO-2022-JP）のバイト列（`Uint8Array`・`number[]`・`ArrayBuffer`）
 * @returns EUC-JP のバイト列（新しい `Uint8Array`）
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * jisToEucjp(new Uint8Array([0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42])); // Uint8Array [0xa4, 0xa2]
 */
export function jisToEucjp(bytes: BytesInput): Uint8Array {
  return jisConvert(bytes, 'eucjp');
}
