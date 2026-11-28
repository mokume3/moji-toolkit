import type { BytesInput, Utf16EncodeOptions } from '../types';
import { toUtf16 } from '../_internal/utf16-convert';

/**
 * UTF-16BE のバイト列を UTF-16 のバイト列に変換する。
 *
 * 入力の BOM は取り除き、`bom` を指定すれば付ける。BOM がなければ BE。
 *
 * @param bytes - UTF-16BE のバイト列（`Uint8Array`・`number[]`・`ArrayBuffer`）
 * @param options - `bom`: 出力の先頭に BOM を付ける。`true` または `'BE'` で BE、`'LE'` で LE（解釈は `encodeUtf16` と同じ）
 * @returns UTF-16 のバイト列（新しい `Uint8Array`）
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * utf16beToUtf16(new Uint8Array([0x30, 0x42]), { bom: true }); // Uint8Array [0xfe, 0xff, 0x30, 0x42]
 */
export function utf16beToUtf16(bytes: BytesInput, options?: Utf16EncodeOptions): Uint8Array {
  return toUtf16(bytes, false, options);
}
