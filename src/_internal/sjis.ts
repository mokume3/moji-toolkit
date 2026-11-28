import type { Fallback } from '../types';
import { createSink, finishSink } from './bytes';
import { writeFallback, type RawFallback } from './fallback';
import { pointerToSjis } from './tables/pointer';
import { sjisEncodeTable } from './tables/views';

/** encodeSjis / utf8ToSjis の本体。`raw` は UTF-8 からの直接変換が不正な列の目印を書き出すのに使う */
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
