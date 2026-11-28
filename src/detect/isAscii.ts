import { scanAscii } from '../_internal/detect';
import { toBytes } from '../_internal/bytes';
import type { BytesInput } from '../types';

/**
 * ASCII だけのバイト列かどうかを調べる。0x80 以上のバイトと ESC（0x1B）を含むと false になる。
 *
 * 空入力はどの文字コードでもないものとして false を返す（encoding.js の detect と同じ）。
 *
 * @param bytes - 調べるバイト列（Uint8Array・ArrayBuffer・数値配列）
 * @returns 当てはまれば true
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * isAscii(new Uint8Array([0x61, 0x62])); // true
 * isAscii(new Uint8Array([0x82, 0xa0])); // false
 */
export function isAscii(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && scanAscii(d);
}
