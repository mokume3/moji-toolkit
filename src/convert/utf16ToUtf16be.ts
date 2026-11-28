import { fromUtf16 } from '../_internal/utf16-convert';
import type { BytesInput } from '../types';

/**
 * UTF-16 のバイト列を UTF-16BE のバイト列に変換する。
 *
 * 先頭に BOM があればそれに従い（BOM は取り除く）、なければ encoding.js の `isUTF16LE` と同じく最初の 0x00 が奇数位置なら LE として読む。
 *
 * @param bytes - UTF-16 のバイト列（`Uint8Array`・`number[]`・`ArrayBuffer`）
 * @returns UTF-16BE のバイト列（新しい `Uint8Array`）
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * utf16ToUtf16be(new Uint8Array([0xff, 0xfe, 0x42, 0x30])); // Uint8Array [0x30, 0x42]
 */
export function utf16ToUtf16be(bytes: BytesInput): Uint8Array {
  return fromUtf16(bytes, false);
}
