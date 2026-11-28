import { scanBinary } from '../_internal/detect';
import { toBytes } from '../_internal/bytes';
import type { BytesInput } from '../types';

/**
 * バイナリ（制御文字 0x00〜0x07 または 0xFF を含む）のバイト列かどうかを調べる。
 *
 * 空入力はどの文字コードでもないものとして false を返す（encoding.js の detect と同じ）。
 *
 * @param bytes - 調べるバイト列（Uint8Array・ArrayBuffer・数値配列）
 * @returns 当てはまれば true
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * isBinary(new Uint8Array([0x00, 0x61])); // true
 * isBinary(new Uint8Array([0x61, 0x62])); // false
 */
export function isBinary(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && scanBinary(d);
}
