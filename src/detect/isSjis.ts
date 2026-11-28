import { toBytes } from '../_internal/bytes';
import { scanSjis } from '../_internal/detect';
import type { BytesInput } from '../types';

/**
 * Shift_JIS として正しいバイト列かどうかを調べる。
 *
 * 空入力はどの文字コードでもないものとして false を返す（encoding.js の detect と同じ）。
 *
 * @param bytes - 調べるバイト列（Uint8Array・ArrayBuffer・数値配列）
 * @returns 当てはまれば true
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * isSjis(new Uint8Array([0x82, 0xa0])); // true
 * isSjis(new Uint8Array([0xe3, 0x81, 0x82])); // false
 */
export function isSjis(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && scanSjis(d);
}
