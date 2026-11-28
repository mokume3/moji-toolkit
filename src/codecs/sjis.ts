import type { BytesInput, EncodeOptions, Fallback } from '../types';
import {
  assertString,
  createSink,
  finishSink,
  toBytes,
  bmpUnitsToString,
} from '../_internal/bytes';
import { writeFallback, type RawFallback } from '../_internal/fallback';
import { pointerToSjis } from '../_internal/tables/pointer';
import { sjisDecodeTable, sjisEncodeTable } from '../_internal/tables/views';

export function encodeSjis(str: string, options?: EncodeOptions): Uint8Array {
  assertString(str);
  return sjisEncode(str, options?.fallback);
}

/** encodeSjis の本体。`raw` は UTF-8 からの直接変換が不正な列の目印を書き出すのに使う */
export function sjisEncode(
  str: string,
  fallback: Fallback | undefined,
  raw?: RawFallback,
): Uint8Array {
  const len = str.length;
  const sink = createSink(len * 2);
  // 通常文字は 1 単位あたり最大 2 バイトなので、残りの単位数 * 2 の余裕を保てば境界確認は要らない
  let buf = sink.buf;
  let n = 0;
  let table: Uint16Array | null = null;
  for (let i = 0; i < len; i++) {
    const c = str.charCodeAt(i);
    if (c < 0x80) {
      buf[n++] = c;
    } else if (c >= 0xff61 && c <= 0xff9f) {
      buf[n++] = c - 0xff61 + 0xa1;
    } else {
      let cp = c;
      let v = 0;
      if (c >= 0xd800 && c <= 0xdbff && i + 1 < len) {
        const second = str.charCodeAt(i + 1);
        if (second >= 0xdc00 && second <= 0xdfff) {
          // サロゲートペアは表にない（BMP のみ）
          cp = (c - 0xd800) * 0x400 + second - 0xdc00 + 0x10000;
          i++;
        }
      }
      if (cp < 0x10000) v = (table ??= sjisEncodeTable())[cp];
      if (v !== 0) {
        const [lead, trail] = pointerToSjis(v - 1);
        buf[n++] = lead;
        buf[n++] = trail;
      } else {
        sink.len = n;
        writeFallback(sink, cp, fallback, raw);
        n = sink.len;
        const need = n + (len - i) * 2;
        if (sink.buf.length < need) {
          const grown = new Uint8Array(Math.max(need, sink.buf.length * 2));
          grown.set(sink.buf.subarray(0, n));
          sink.buf = grown;
        }
        buf = sink.buf;
      }
    }
  }
  sink.len = n;
  return finishSink(sink);
}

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
