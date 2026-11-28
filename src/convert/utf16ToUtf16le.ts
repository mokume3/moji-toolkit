import type { BytesInput } from '../types';
import { fromUtf16 } from '../_internal/utf16-convert';

/**
 * UTF-16 のバイト列を UTF-16LE のバイト列に変換する。
 *
 * 先頭に BOM があればそれに従い（BOM は取り除く）、なければ encoding.js の `isUTF16LE` と同じく最初の 0x00 が奇数位置なら LE として読む。
 *
 * @param bytes - UTF-16 のバイト列（`Uint8Array`・`number[]`・`ArrayBuffer`）
 * @returns UTF-16LE のバイト列（新しい `Uint8Array`）
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * utf16ToUtf16le(new Uint8Array([0xfe, 0xff, 0x30, 0x42])); // Uint8Array [0x42, 0x30]
 */
export function utf16ToUtf16le(bytes: BytesInput): Uint8Array {
  return fromUtf16(bytes, true);
}
