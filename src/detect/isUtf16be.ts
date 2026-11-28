import { scanUtf16be } from '../_internal/detect';
import { toBytes } from '../_internal/bytes';
import type { BytesInput } from '../types';

/**
 * UTF-16BE のバイト列かどうかを調べる。
 *
 * 空入力はどの文字コードでもないものとして false を返す（encoding.js の detect と同じ）。
 *
 * @param bytes - 調べるバイト列（Uint8Array・ArrayBuffer・数値配列）
 * @returns 当てはまれば true
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * isUtf16be(new Uint8Array([0xfe, 0xff, 0x00, 0x61])); // true
 * isUtf16be(new Uint8Array([0xff, 0xfe, 0x61, 0x00])); // false
 */
export function isUtf16be(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && scanUtf16be(d);
}
