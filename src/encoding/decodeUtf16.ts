import { toBytes } from '../_internal/bytes';
import { decodeUnits } from '../_internal/utf16';
import type { BytesInput } from '../types';

/**
 * UTF-16 のバイト列を文字列にする。
 *
 * BOM があればそれに従い（BOM は結果に含めない）、なければ encoding.js の isUTF16LE と同じ判定
 * （最初の 0x00 が奇数位置なら LE）で決める。
 *
 * @param bytes - UTF-16 のバイト列（`Uint8Array`・`ArrayBuffer`・数値の配列）
 * @returns 復号した文字列
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * decodeUtf16(new Uint8Array([0xfe, 0xff, 0x00, 0x41])); // 'A'
 * decodeUtf16(new Uint8Array([0x41, 0x00])); // 'A'
 */
export function decodeUtf16(bytes: BytesInput): string {
  const data = toBytes(bytes);
  const len = data.length;
  if (len >= 2 && data[0] === 0xfe && data[1] === 0xff) return decodeUnits(data, false, 2);
  if (len >= 2 && data[0] === 0xff && data[1] === 0xfe) return decodeUnits(data, true, 2);
  let le = false;
  if (len >= 2) {
    const pos = data.indexOf(0);
    le = pos !== -1 && pos % 2 !== 0;
  }
  return decodeUnits(data, le, 0);
}
