import type { BytesInput } from '../types';
import { toBytes, bmpUnitsToString } from '../_internal/bytes';
import { sjisDecodeTable } from '../_internal/tables/views';

/**
 * 先頭バイト 0x80〜0xFF × 末尾バイト 0x00〜0xFF の 256 列に広げた復号表（64KB）。
 * 範囲検査を省いて 1 回の参照で済ませるための高速化で、表にない組み合わせは 0 のまま
 */
let wideTable: Uint16Array | undefined;

function buildWideTable(): Uint16Array {
  const narrow = sjisDecodeTable();
  const wide = new Uint16Array(0x8000);
  for (let b = 0x81; b <= 0xfc; b++) {
    if (b >= 0xa0 && b < 0xe0) continue;
    const row = (b - (b < 0xa0 ? 0x81 : 0xc1)) * 188;
    for (let t = 0x40; t <= 0xfc; t++) {
      if (t === 0x7f) continue;
      wide[((b - 0x80) << 8) | t] = narrow[row + (t - (t < 0x7f ? 0x40 : 0x41))];
    }
  }
  return wide;
}

/**
 * Shift_JIS（Windows-31J 相当）のバイト列を文字列にする。
 *
 * 表にない列や途中で切れた列は `?` になる（encoding.js と同じ）。表は初めて必要になったときに作る。
 *
 * @param bytes - Shift_JIS のバイト列（`Uint8Array`・`ArrayBuffer`・数値の配列）
 * @returns 復号した文字列
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * decodeSjis(new Uint8Array([0x82, 0xa0])); // 'あ'
 */
export function decodeSjis(bytes: BytesInput): string {
  const data = toBytes(bytes);
  const len = data.length;
  const units = new Uint16Array(len);
  let n = 0;
  let table: Uint16Array | undefined;
  for (let i = 0; i < len; i++) {
    const b = data[i];
    if (b < 0x80) {
      units[n++] = b;
    } else if (b >= 0xa1 && b <= 0xdf) {
      units[n++] = b - 0xa1 + 0xff61;
    } else {
      // 先頭バイトの次は常に 1 バイト消費する（末尾なら undefined。`| 0` 相当で 0 番の列になり表は 0）
      const t = data[++i];
      units[n++] = (table ??= wideTable ??= buildWideTable())[((b - 0x80) << 8) | t!] || 0x3f;
    }
  }
  return bmpUnitsToString(units, n);
}
