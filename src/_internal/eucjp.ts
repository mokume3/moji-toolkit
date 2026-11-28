import type { Fallback } from '../types';
import type { ByteSink } from './bytes';
import { writeFallback, type RawFallback } from './fallback';
import { jisCodeEncodeTable } from './tables/views-0212';

/** encodeEucjp / utf8ToEucjp の本体。`raw` は UTF-8 からの直接変換が不正な列の目印を書き出すのに使う */
export function eucjpEncode(
  str: string,
  fallback: Fallback | undefined,
  raw?: RawFallback,
): Uint8Array {
  const len = str.length;
  let buf: Uint8Array = new Uint8Array(len * 2 + 16);
  const sink: ByteSink = { buf, len: 0 };
  let n = 0;
  let table: Uint16Array | null = null;
  for (let i = 0; i < len; i++) {
    // 1 単位あたり最大 3 バイト。足りなければ倍に伸ばす（fallback の書き出しは最大でも十数バイト）
    if (n + 16 > buf.length) {
      const grown = new Uint8Array(Math.max(n + 16, buf.length * 2));
      grown.set(buf.subarray(0, n));
      buf = grown;
    }
    const c = str.charCodeAt(i);
    if (c < 0x80) {
      buf[n++] = c;
    } else if (c >= 0xff61 && c <= 0xff9f) {
      buf[n++] = 0x8e;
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
      if (cp < 0x10000) v = (table ??= jisCodeEncodeTable())[cp];
      if (v !== 0) {
        // 表の値は JIS の 2 バイト。0x8000 が立っていれば JIS X 0212（0x8f + 2 バイト）、なければ JIS X 0208。
        // 0212 の印は上位バイトの最上位ビットにあるので、0x80 を足すのと同じく | 0x80 でそのまま消える
        if (v & 0x8000) buf[n++] = 0x8f;
        buf[n++] = (v >> 8) | 0x80;
        buf[n++] = (v & 0xff) | 0x80;
      } else {
        sink.buf = buf;
        sink.len = n;
        writeFallback(sink, cp, fallback, raw);
        buf = sink.buf;
        n = sink.len;
      }
    }
  }
  return buf.slice(0, n);
}
