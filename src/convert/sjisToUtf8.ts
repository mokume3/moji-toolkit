import { decodeSjis } from '../encoding/decodeSjis';
import { encodeUtf8 } from '../encoding/encodeUtf8';
import type { BytesInput } from '../types';

/**
 * Shift_JIS のバイト列を UTF-8 のバイト列に変換する。
 *
 * @param bytes - Shift_JIS のバイト列（`Uint8Array`・`number[]`・`ArrayBuffer`）
 * @returns UTF-8 のバイト列（新しい `Uint8Array`）
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * sjisToUtf8(new Uint8Array([0x82, 0xa0])); // Uint8Array [0xe3, 0x81, 0x82]
 */
export function sjisToUtf8(bytes: BytesInput): Uint8Array {
  return encodeUtf8(decodeSjis(bytes));
}
