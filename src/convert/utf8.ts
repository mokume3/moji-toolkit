import type { BytesInput, EncodeOptions, Fallback } from '../types';
import { pushByte, toBytes, unitsToString, type ByteSink } from '../_internal/bytes';
import type { RawFallback } from '../_internal/fallback';
import { encodeUtf8 } from '../encoding/encodeUtf8';
import { decodeSjis } from '../encoding/decodeSjis';
import { decodeEucjp } from '../encoding/decodeEucjp';
import { sjisEncode } from '../_internal/sjis';
import { eucjpEncode } from '../_internal/eucjp';
import { jisEncode, jisUtf8Bytes } from '../_internal/jis';

/** 不正な列の目印。正しい UTF-8 からは孤立した下位サロゲートは生まれない */
const MARK = 0xdc00;

type Encoder = (str: string, fallback: Fallback | undefined, raw?: RawFallback) => Uint8Array;

/**
 * encoding.js の UTF8ToSJIS / UTF8ToEUCJP / UTF8ToJIS と同じ結果を返す。
 *
 * encoding.js は先頭バイトだけで列の長さを決め（0x80〜0xDF は 2、〜0xEF は 3、それ以外は 4 バイト）、
 * 続くバイトを検査せずに読み進める。正しい列は文字として変換し、正しくない列は丸ごと 1 つの
 * 「表せない文字」として fallback に渡す。ここでは正しい列を文字に、不正な列を目印に置き換えた文字列を作り、
 * 文字列用のエンコーダに通す。目印の fallback だけは元のバイト列で書き出す
 */
function fromUtf8(
  bytes: BytesInput,
  options: EncodeOptions | undefined,
  encode: Encoder,
): Uint8Array {
  const data = toBytes(bytes);
  const len = data.length;
  const units = new Uint16Array(len);
  const bad: (number | undefined)[][] = [];
  let n = 0;
  for (let i = 0; i < len; i++) {
    const b = data[i];
    if (b < 0x80) {
      units[n++] = b;
      continue;
    }
    const size = b <= 0xdf ? 2 : b <= 0xef ? 3 : 4;
    let cp = -1;
    if (i + size <= len) {
      const c2 = data[i + 1];
      if ((c2 & 0xc0) === 0x80) {
        if (size === 2) {
          if (b >= 0xc2) cp = ((b & 0x1f) << 6) | (c2 & 0x3f);
        } else {
          const c3 = data[i + 2];
          if ((c3 & 0xc0) === 0x80) {
            if (size === 3) {
              const v = ((b & 0x0f) << 12) | ((c2 & 0x3f) << 6) | (c3 & 0x3f);
              if (v >= 0x800 && (v < 0xd800 || v > 0xdfff)) cp = v;
            } else {
              const c4 = data[i + 3];
              if ((c4 & 0xc0) === 0x80 && b <= 0xf4) {
                const v =
                  ((b & 0x07) << 18) | ((c2 & 0x3f) << 12) | ((c3 & 0x3f) << 6) | (c4 & 0x3f);
                if (v >= 0x10000 && v <= 0x10ffff) cp = v;
              }
            }
          }
        }
      }
    }
    if (cp < 0) {
      // 末尾で足りない分は undefined のまま（encoding.js のエラーメッセージ・html-entity と同じ材料）
      const seq: (number | undefined)[] = [];
      for (let k = 0; k < size; k++) seq.push(i + k < len ? data[i + k] : undefined);
      bad.push(seq);
      units[n++] = MARK;
    } else if (cp < 0x10000) {
      units[n++] = cp;
    } else {
      cp -= 0x10000;
      units[n++] = (cp >> 10) + 0xd800;
      units[n++] = (cp & 0x3ff) + 0xdc00;
    }
    i += size - 1;
  }
  const fallback = options?.fallback;
  let next = 0;
  return encode(unitsToString(units, n), fallback, (sink) =>
    writeRawFallback(sink, bad[next++]!, fallback),
  );
}

/** encoding.js の handleFallback に不正な列のバイトを渡した場合と同じ */
function writeRawFallback(
  sink: ByteSink,
  seq: (number | undefined)[],
  fallback: Fallback | undefined,
): void {
  switch (fallback) {
    case undefined:
      pushByte(sink, 0x3f);
      return;
    case 'html-entity':
    case 'html-entity-hex': {
      const cp = firstCodePoint(seq);
      if (cp) {
        const entity =
          '&#' + (fallback === 'html-entity' ? cp.toString(10) : 'x' + cp.toString(16)) + ';';
        for (let i = 0; i < entity.length; i++) pushByte(sink, entity.charCodeAt(i));
      }
      return;
    }
    case 'error':
      // 足りないバイトは空欄になる（`[164, ]` のように。encoding.js と同じ）
      throw new Error('Character cannot be represented: [' + seq.join(', ') + ']');
    default:
      return;
  }
}

/**
 * encoding.js の UTF8ToUNICODE（asCodePoint）の最初の値。続きのバイトを検査せずに組み立て、
 * 先頭の 0x80〜0xBF は読み飛ばす。値がなければ undefined
 */
function firstCodePoint(seq: (number | undefined)[]): number | undefined {
  let i = 0;
  while (i < seq.length) {
    const c = seq[i++];
    if (c === undefined) return undefined;
    const nibble = c >> 4;
    if (nibble <= 7) return c;
    if (nibble === 12 || nibble === 13) return ((c & 0x1f) << 6) | ((seq[i] ?? 0) & 0x3f);
    if (nibble === 14)
      return ((c & 0x0f) << 12) | (((seq[i] ?? 0) & 0x3f) << 6) | ((seq[i + 1] ?? 0) & 0x3f);
    if (nibble === 15) {
      return (
        ((c & 0x07) << 18) |
        (((seq[i] ?? 0) & 0x3f) << 12) |
        (((seq[i + 1] ?? 0) & 0x3f) << 6) |
        ((seq[i + 2] ?? 0) & 0x3f)
      );
    }
  }
  return undefined;
}

export function utf8ToSjis(bytes: BytesInput, options?: EncodeOptions): Uint8Array {
  return fromUtf8(bytes, options, sjisEncode);
}

export function utf8ToEucjp(bytes: BytesInput, options?: EncodeOptions): Uint8Array {
  return fromUtf8(bytes, options, eucjpEncode);
}

export function utf8ToJis(bytes: BytesInput, options?: EncodeOptions): Uint8Array {
  return fromUtf8(bytes, options, jisEncode);
}

export function sjisToUtf8(bytes: BytesInput): Uint8Array {
  return encodeUtf8(decodeSjis(bytes));
}

export function eucjpToUtf8(bytes: BytesInput): Uint8Array {
  return encodeUtf8(decodeEucjp(bytes));
}

/** 通常モードの 8 ビットのバイトはそのまま通す（encoding.js の JISToUTF8 と同じ） */
export function jisToUtf8(bytes: BytesInput): Uint8Array {
  return jisUtf8Bytes(toBytes(bytes));
}
