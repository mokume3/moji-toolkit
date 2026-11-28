import type { BytesInput } from '../types';
import { assertString, toBytes, unitsToString } from '../_internal/bytes';

/** コードポイントの UTF-8 バイト列（`fallback: 'error'` のメッセージ用） */
export function utf8BytesOf(cp: number): number[] {
  if (cp < 0x80) return [cp];
  if (cp < 0x800) return [0xc0 | (cp >> 6), 0x80 | (cp & 0x3f)];
  if (cp < 0x10000) return [0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f)];
  return [
    0xf0 | (cp >> 18),
    0x80 | ((cp >> 12) & 0x3f),
    0x80 | ((cp >> 6) & 0x3f),
    0x80 | (cp & 0x3f),
  ];
}

export function encodeUtf8(str: string): Uint8Array {
  assertString(str);
  const len = str.length;
  const out = new Uint8Array(len * 3);
  let n = 0;
  for (let i = 0; i < len; i++) {
    let c = str.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < len) {
      const second = str.charCodeAt(i + 1);
      if (second >= 0xdc00 && second <= 0xdfff) {
        c = (c - 0xd800) * 0x400 + second - 0xdc00 + 0x10000;
        i++;
      }
    }
    if (c < 0x80) {
      out[n++] = c;
    } else if (c < 0x800) {
      out[n++] = 0xc0 | (c >> 6);
      out[n++] = 0x80 | (c & 0x3f);
    } else if (c < 0x10000) {
      out[n++] = 0xe0 | (c >> 12);
      out[n++] = 0x80 | ((c >> 6) & 0x3f);
      out[n++] = 0x80 | (c & 0x3f);
    } else {
      out[n++] = 0xf0 | (c >> 18);
      out[n++] = 0x80 | ((c >> 12) & 0x3f);
      out[n++] = 0x80 | ((c >> 6) & 0x3f);
      out[n++] = 0x80 | (c & 0x3f);
    }
  }
  return out.slice(0, n);
}

export function decodeUtf8(bytes: BytesInput): string {
  const data = toBytes(bytes);
  const len = data.length;
  const units = new Uint16Array(len * 2);
  let n = 0;
  let i = 0;
  while (i < len) {
    const c = data[i++];
    const nibble = c >> 4;
    let code: number;
    if (nibble <= 7) {
      code = c;
    } else if (nibble === 12 || nibble === 13) {
      code = ((c & 0x1f) << 6) | (data[i++] & 0x3f);
    } else if (nibble === 14) {
      const c2 = data[i++];
      const c3 = data[i++];
      code = ((c & 0x0f) << 12) | ((c2 & 0x3f) << 6) | (c3 & 0x3f);
    } else if (nibble === 15) {
      const c2 = data[i++];
      const c3 = data[i++];
      const c4 = data[i++];
      code = ((c & 0x7) << 18) | ((c2 & 0x3f) << 12) | ((c3 & 0x3f) << 6) | (c4 & 0x3f);
    } else {
      continue;
    }
    if (code <= 0xffff) {
      units[n++] = code;
    } else {
      code -= 0x10000;
      units[n++] = (code >> 10) + 0xd800;
      units[n++] = (code % 0x400) + 0xdc00;
    }
  }
  return unitsToString(units, n);
}
