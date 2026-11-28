import { scanUtf32 } from '../_internal/detect';
import { toBytes } from '../_internal/bytes';
import type { BytesInput } from '../types';

/**
 * UTF-32（BOM 付き、または BOM なしで ASCII 範囲の文字を含む）のバイト列かどうかを調べる。
 *
 * 空入力はどの文字コードでもないものとして false を返す（encoding.js の detect と同じ）。
 *
 * @param bytes - 調べるバイト列（Uint8Array・ArrayBuffer・数値配列）
 * @returns 当てはまれば true
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * isUtf32(new Uint8Array([0x00, 0x00, 0xfe, 0xff])); // true
 * isUtf32(new Uint8Array([0x61])); // false
 */
export function isUtf32(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && scanUtf32(d);
}
