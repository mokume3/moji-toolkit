import type { BytesInput, EncodeOptions } from '../types';
import { createSink, finishSink, toBytes, unitsToString } from '../internal/bytes';
import { writeFallback } from '../internal/fallback';
import { pointerToSjis } from '../tables/pointer';
import { sjisDecodeTable, sjisEncodeTable } from '../tables/views';

export function encodeSjis(str: string, options?: EncodeOptions): Uint8Array {
  const fallback = options?.fallback;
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
        writeFallback(sink, cp, fallback);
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

export function decodeSjis(bytes: BytesInput): string {
  const data = toBytes(bytes);
  const len = data.length;
  const units = new Uint16Array(len);
  let n = 0;
  let table: Uint16Array | null = null;
  for (let i = 0; i < len; i++) {
    const b = data[i];
    if (b < 0x80) {
      units[n++] = b;
    } else if (b >= 0xa1 && b <= 0xdf) {
      units[n++] = b - 0xa1 + 0xff61;
    } else {
      // 先頭バイトの次は常に 1 バイト消費する（末尾なら undefined）
      const t = data[++i];
      // sjisPointer と同じ式をインライン化している（呼び出し分を省き 1MB のデコードが約 3.3ms → 5.4ms になるのを避けるため）
      let u = 0;
      if (
        t !== undefined &&
        b >= 0x81 &&
        b <= 0xfc &&
        (b < 0xa0 || b >= 0xe0) &&
        t >= 0x40 &&
        t <= 0xfc &&
        t !== 0x7f
      ) {
        u = (table ??= sjisDecodeTable())[
          (b - (b < 0xa0 ? 0x81 : 0xc1)) * 188 + (t - (t < 0x7f ? 0x40 : 0x41))
        ];
      }
      units[n++] = u || 0x3f;
    }
  }
  return unitsToString(units, n);
}
