import { toBytes } from '../_internal/bytes';
import { scanEucjp } from '../_internal/detect';
import type { BytesInput } from '../types';

/**
 * EUC-JP として正しいバイト列かどうかを調べる。
 *
 * 空入力はどの文字コードでもないものとして false を返す（encoding.js の detect と同じ）。
 *
 * @param bytes - 調べるバイト列（Uint8Array・ArrayBuffer・数値配列）
 * @returns 当てはまれば true
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * isEucjp(new Uint8Array([0xa4, 0xa2])); // true
 * isEucjp(new Uint8Array([0x82, 0xa0])); // false
 */
export function isEucjp(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && scanEucjp(d);
}
