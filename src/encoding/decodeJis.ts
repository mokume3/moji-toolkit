import type { BytesInput } from '../types';
import { toBytes, bmpUnitsToString } from '../_internal/bytes';
import { jisDecodeTable } from '../_internal/tables/views';
import { jis0212DecodeTable } from '../_internal/tables/views-0212';
import { jisUtf8Bytes } from '../_internal/jis';
import { decodeUtf8 } from './decodeUtf8';

/**
 * JIS（ISO-2022-JP 系のエスケープ付き 7 ビット）のバイト列を文字列にする。
 *
 * ESC $ B / ESC $ @（JIS X 0208）・ESC $ ( D（JIS X 0212）・ESC ( I（半角カナ）で切り替え、未知のシーケンスは
 * ESC を含む 4 バイトを読み飛ばして ASCII に戻る（encoding.js と同じ）。通常モードで 0x80 以上のバイトに出会うと、
 * encoding.js と同じく UTF-8 の一部として解釈し直す。JIS X 0212 の表は、ESC $ ( D に出会うまで作らない。
 *
 * @param bytes - JIS のバイト列（`Uint8Array`・`ArrayBuffer`・数値の配列）
 * @returns 復号した文字列
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * decodeJis(new Uint8Array([0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42])); // 'あ'
 */
export function decodeJis(bytes: BytesInput): string {
  const data = toBytes(bytes);
  const len = data.length;
  const units = new Uint16Array(len);
  let n = 0;
  let mode = 0;
  let table: Uint16Array | null = null;
  let table0212: Uint16Array | null = null;
  for (let i = 0; i < len; i++) {
    let b = data[i];
    while (b === 0x1b) {
      const a1 = data[i + 1];
      const a2 = data[i + 2];
      if (a1 === 0x24 && (a2 === 0x42 || a2 === 0x40)) {
        mode = 1;
      } else if (a1 === 0x28 && a2 === 0x49) {
        mode = 2;
      } else if (a1 === 0x24 && a2 === 0x28 && data[i + 3] === 0x44) {
        mode = 3;
        i++;
      } else {
        // 未知のシーケンスも ESC を含む 4 バイトを読み飛ばして ASCII に戻る（encoding.js と同じ）
        mode = 0;
      }
      i += 3;
      if (i >= len) return bmpUnitsToString(units, n);
      b = data[i];
    }
    if (mode === 0) {
      if (b >= 0x80) return decodeJisViaUtf8(data);
      units[n++] = b;
    } else if (mode === 2) {
      units[n++] = 0xff00 + ((b + 0x40) & 0xff);
    } else {
      // 先頭バイトの次は常に 1 バイト消費する（末尾なら undefined）
      const t = data[++i];
      let u = 0;
      if (b >= 0x21 && b <= 0x7e && t >= 0x21 && t <= 0x7e) {
        const k = (b - 0x21) * 94 + (t - 0x21);
        u = mode === 1 ? (table ??= jisDecodeTable())[k] : (table0212 ??= jis0212DecodeTable())[k];
      }
      units[n++] = u || 0x3f;
    }
  }
  return bmpUnitsToString(units, n);
}

/**
 * 通常モードで 0x80 以上のバイトに出会った場合。encoding.js はそのバイトを UTF-8 の一部として
 * 後続の変換結果と一緒に解釈し直すので、同じように UTF-8 バイト列を経由して復号する（まれなので速度は問わない）
 */
function decodeJisViaUtf8(data: Uint8Array): string {
  return decodeUtf8(jisUtf8Bytes(data));
}
