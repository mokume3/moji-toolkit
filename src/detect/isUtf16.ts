import { scanUtf16 } from '../_internal/detect';
import { toBytes } from '../_internal/bytes';
import type { BytesInput } from '../types';

/**
 * UTF-16（BE / LE のどちらでもよい）のバイト列かどうかを調べる。
 *
 * 空入力はどの文字コードでもないものとして false を返す（encoding.js の detect と同じ）。
 *
 * @param bytes - 調べるバイト列（Uint8Array・ArrayBuffer・数値配列）
 * @returns 当てはまれば true
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * isUtf16(new Uint8Array([0xff, 0xfe, 0x61, 0x00])); // true
 * isUtf16(new Uint8Array([0x61])); // false
 */
export function isUtf16(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && scanUtf16(d);
}
