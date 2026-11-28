import { scanJis } from '../_internal/detect';
import { toBytes } from '../_internal/bytes';
import type { BytesInput } from '../types';

/**
 * ISO-2022-JP（JIS）のバイト列かどうかを調べる。文字集合を切り替えるエスケープシーケンスを含む場合に true になる。
 *
 * 空入力はどの文字コードでもないものとして false を返す（encoding.js の detect と同じ）。
 *
 * @param bytes - 調べるバイト列（Uint8Array・ArrayBuffer・数値配列）
 * @returns 当てはまれば true
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * isJis(new Uint8Array([0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42])); // true
 * isJis(new Uint8Array([0x61])); // false
 */
export function isJis(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && scanJis(d);
}
