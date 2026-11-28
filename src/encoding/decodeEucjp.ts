import type { BytesInput } from '../types';
import { toBytes, bmpUnitsToString } from '../_internal/bytes';
import { eucjp0212DecodeTable } from '../_internal/tables/views-0212';
import { eucjpDecodeTable } from '../_internal/tables/views';

/**
 * EUC-JP のバイト列を文字列にする。
 *
 * 表にない列や途中で切れた列は `?` になる（encoding.js と同じ）。ただし 0x8E で始まる列は `?` にならず、末尾の 0x8E は U+FF00、後ろにバイト t が続くときは U+FF00 + ((t - 0x40) & 0xFF) になる（例: `[0x41, 0x8e]` は `'A＀'`）。JIS X 0212 の表は、
 * 0x8F に出会うまで作らない。
 *
 * @param bytes - EUC-JP のバイト列（`Uint8Array`・`ArrayBuffer`・数値の配列）
 * @returns 復号した文字列
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * decodeEucjp(new Uint8Array([0xa4, 0xa2])); // 'あ'
 */
export function decodeEucjp(bytes: BytesInput): string {
  const data = toBytes(bytes);
  const len = data.length;
  const units = new Uint16Array(len);
  let n = 0;
  let table: Uint16Array | null = null;
  let table0212: Uint16Array | null = null;
  for (let i = 0; i < len; i++) {
    const b = data[i];
    if (b < 0x80) {
      units[n++] = b;
    } else if (b === 0x8e) {
      // 次のバイトは何であっても 0xFF00 + (t - 0x40) の下位 8 ビットになる（encoding.js と同じ。末尾なら 0xFF00）
      units[n++] = 0xff00 + ((data[++i] - 0x40) & 0xff);
    } else if (b === 0x8f) {
      const t1 = data[++i];
      const t2 = data[++i];
      let u = 0;
      if (t1 >= 0xa1 && t1 <= 0xfe && t2 >= 0xa1 && t2 <= 0xfe) {
        u = (table0212 ??= eucjp0212DecodeTable())[(t1 - 0xa1) * 94 + (t2 - 0xa1)];
      }
      units[n++] = u || 0x3f;
    } else {
      // 先頭バイトの次は常に 1 バイト消費する（末尾なら undefined）
      const t = data[++i];
      let u = 0;
      if (b >= 0xa1 && b <= 0xfe && t >= 0xa1 && t <= 0xfe) {
        u = (table ??= eucjpDecodeTable())[(b - 0xa1) * 94 + (t - 0xa1)];
      }
      units[n++] = u || 0x3f;
    }
  }
  return bmpUnitsToString(units, n);
}
