import type { BytesInput, EncodeOptions, Fallback } from '../types';
import { assertString, toBytes, bmpUnitsToString, type ByteSink } from '../_internal/bytes';
import { writeFallback, type RawFallback } from '../_internal/fallback';
import { decodeUtf8 } from './utf8';
import { jisDecodeTable } from '../_internal/tables/views';
import { jis0212DecodeTable, jisEncodeTable } from '../_internal/tables/views-0212';

export function encodeJis(str: string, options?: EncodeOptions): Uint8Array {
  assertString(str);
  return jisEncode(str, options?.fallback);
}

/** encodeJis の本体。`raw` は UTF-8 からの直接変換が不正な列の目印を書き出すのに使う */
export function jisEncode(
  str: string,
  fallback: Fallback | undefined,
  raw?: RawFallback,
): Uint8Array {
  const len = str.length;
  let buf: Uint8Array = new Uint8Array(len * 2 + 16);
  const sink: ByteSink = { buf, len: 0 };
  let n = 0;
  // 0: ASCII / 1: JIS X 0208 / 2: 半角カナ / 3: JIS X 0212
  let mode = 0;
  let table: Uint16Array | null = null;
  for (let i = 0; i < len; i++) {
    // 1 単位あたり最大 6 バイト（ESC 4 + 2）。足りなければ倍に伸ばす（fallback の書き出しは ESC 3 + 十数バイト）
    if (n + 24 > buf.length) {
      const grown = new Uint8Array(Math.max(n + 24, buf.length * 2));
      grown.set(buf.subarray(0, n));
      buf = grown;
    }
    const c = str.charCodeAt(i);
    if (c < 0x80) {
      if (mode !== 0) {
        mode = 0;
        buf[n++] = 0x1b;
        buf[n++] = 0x28;
        buf[n++] = 0x42;
      }
      buf[n++] = c;
    } else if (c >= 0xff61 && c <= 0xff9f) {
      if (mode !== 2) {
        mode = 2;
        buf[n++] = 0x1b;
        buf[n++] = 0x28;
        buf[n++] = 0x49;
      }
      // 7 ビットの半角カナ（0x21〜0x5F）
      buf[n++] = c - 0xff61 + 0x21;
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
      if (cp < 0x10000) v = (table ??= jisEncodeTable())[cp];
      if (v !== 0) {
        let p = v - 1;
        if (v & 0x4000) {
          // JIS X 0212
          p = (v & 0x3fff) - 1;
          if (mode !== 3) {
            mode = 3;
            buf[n++] = 0x1b;
            buf[n++] = 0x24;
            buf[n++] = 0x28;
            buf[n++] = 0x44;
          }
        } else if (mode !== 1) {
          mode = 1;
          buf[n++] = 0x1b;
          buf[n++] = 0x24;
          buf[n++] = 0x42;
        }
        const row = (p / 94) | 0;
        buf[n++] = 0x21 + row;
        buf[n++] = 0x21 + p - row * 94;
      } else {
        if (mode !== 0) {
          mode = 0;
          buf[n++] = 0x1b;
          buf[n++] = 0x28;
          buf[n++] = 0x42;
        }
        sink.buf = buf;
        sink.len = n;
        writeFallback(sink, cp, fallback, raw);
        buf = sink.buf;
        n = sink.len;
      }
    }
  }
  if (mode !== 0) {
    buf[n++] = 0x1b;
    buf[n++] = 0x28;
    buf[n++] = 0x42;
  }
  return buf.slice(0, n);
}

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

/**
 * encoding.js の JISToUTF8 と同じバイト列。通常モードの 8 ビットのバイトはそのまま通し、
 * 半角カナのモードでは範囲外のバイトも同じ式で 3 バイトに変える
 */
export function jisUtf8Bytes(data: Uint8Array): Uint8Array {
  const len = data.length;
  // 1 バイトあたり最大 3 バイト（半角カナ）
  const out = new Uint8Array(len * 3);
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
        mode = 0;
      }
      i += 3;
      if (i >= len) return out.slice(0, n);
      b = data[i];
    }
    if (mode === 0) {
      out[n++] = b;
    } else if (mode === 2) {
      const k = b + 0x40;
      out[n++] = 0xef;
      out[n++] = 0xbc | ((k >> 6) & 3);
      out[n++] = 0x80 | (k & 0x3f);
    } else {
      const t = data[++i];
      let u = 0;
      if (b >= 0x21 && b <= 0x7e && t >= 0x21 && t <= 0x7e) {
        const k = (b - 0x21) * 94 + (t - 0x21);
        u = mode === 1 ? (table ??= jisDecodeTable())[k] : (table0212 ??= jis0212DecodeTable())[k];
      }
      if (u === 0) {
        out[n++] = 0x3f;
      } else if (u < 0x80) {
        out[n++] = u;
      } else if (u < 0x800) {
        out[n++] = 0xc0 | (u >> 6);
        out[n++] = 0x80 | (u & 0x3f);
      } else {
        out[n++] = 0xe0 | (u >> 12);
        out[n++] = 0x80 | ((u >> 6) & 0x3f);
        out[n++] = 0x80 | (u & 0x3f);
      }
    }
  }
  return out.slice(0, n);
}
