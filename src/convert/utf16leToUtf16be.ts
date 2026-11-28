import { swapUtf16 } from '../_internal/utf16-convert';
import type { BytesInput } from '../types';

/**
 * UTF-16LE のバイト列を UTF-16BE のバイト列に変換する。
 *
 * 先頭の BOM（どちらの向きでも）は取り除く。
 *
 * @param bytes - UTF-16LE のバイト列（`Uint8Array`・`number[]`・`ArrayBuffer`）
 * @returns UTF-16BE のバイト列（新しい `Uint8Array`）
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * utf16leToUtf16be(new Uint8Array([0x42, 0x30])); // Uint8Array [0x30, 0x42]
 */
export function utf16leToUtf16be(bytes: BytesInput): Uint8Array {
  return swapUtf16(bytes);
}
