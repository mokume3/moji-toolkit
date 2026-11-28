import type { BytesInput } from '../types';
import { decodeEucjp } from '../encoding/decodeEucjp';
import { encodeUtf8 } from '../encoding/encodeUtf8';

/**
 * EUC-JP のバイト列を UTF-8 のバイト列に変換する。
 *
 * @param bytes - EUC-JP のバイト列（`Uint8Array`・`number[]`・`ArrayBuffer`）
 * @returns UTF-8 のバイト列（新しい `Uint8Array`）
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * eucjpToUtf8(new Uint8Array([0xa4, 0xa2])); // Uint8Array [0xe3, 0x81, 0x82]
 */
export function eucjpToUtf8(bytes: BytesInput): Uint8Array {
  return encodeUtf8(decodeEucjp(bytes));
}
