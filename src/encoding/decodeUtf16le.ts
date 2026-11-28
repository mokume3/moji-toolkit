import type { BytesInput } from '../types';
import { toBytes } from '../_internal/bytes';
import { decodeUnits, skipBom } from '../_internal/utf16';

/**
 * UTF-16LE のバイト列を文字列にする。先頭に BOM（FE FF / FF FE）があれば、向きにかかわらず読み飛ばす。
 *
 * @param bytes - UTF-16LE のバイト列（`Uint8Array`・`ArrayBuffer`・数値の配列）
 * @returns 復号した文字列
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * decodeUtf16le(new Uint8Array([0x41, 0x00])); // 'A'
 */
export function decodeUtf16le(bytes: BytesInput): string {
  const data = toBytes(bytes);
  return decodeUnits(data, true, skipBom(data));
}
