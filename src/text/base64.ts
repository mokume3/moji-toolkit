import { assertString, toBytes } from '../_internal/bytes';
import type { BytesInput } from '../types';

const ENC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function decodeChar(c: number): number {
  if (c >= 0x41 && c <= 0x5a) return c - 0x41;
  if (c >= 0x61 && c <= 0x7a) return c - 0x61 + 26;
  if (c >= 0x30 && c <= 0x39) return c - 0x30 + 52;
  if (c === 0x2b) return 62;
  if (c === 0x2f) return 63;
  return -1;
}

export function base64Encode(data: BytesInput): string {
  const bytes = toBytes(data);
  const len = bytes.length;
  let out = '';
  let i = 0;
  while (i < len) {
    const c1 = bytes[i++];
    if (i === len) {
      out += ENC[c1 >> 2] + ENC[(c1 & 0x3) << 4] + '==';
      break;
    }
    const c2 = bytes[i++];
    if (i === len) {
      out += ENC[c1 >> 2] + ENC[((c1 & 0x3) << 4) | (c2 >> 4)] + ENC[(c2 & 0xf) << 2] + '=';
      break;
    }
    const c3 = bytes[i++];
    out +=
      ENC[c1 >> 2] +
      ENC[((c1 & 0x3) << 4) | (c2 >> 4)] +
      ENC[((c2 & 0xf) << 2) | (c3 >> 6)] +
      ENC[c3 & 0x3f];
  }
  return out;
}

/**
 * Base64 文字列をバイト列にする。不正な文字は読み飛ばし、`=` で終了する
 * （encoding.js と同じ解釈）
 */
export function base64Decode(str: string): Uint8Array {
  assertString(str);
  const len = str.length;
  const out = new Uint8Array(Math.ceil(len / 4) * 3 + 3);
  let n = 0;
  let i = 0;
  while (i < len) {
    let c1: number;
    do {
      c1 = decodeChar(str.charCodeAt(i++));
    } while (i < len && c1 === -1);
    if (c1 === -1) break;

    let c2: number;
    do {
      c2 = decodeChar(str.charCodeAt(i++));
    } while (i < len && c2 === -1);
    if (c2 === -1) break;

    out[n++] = (c1 << 2) | ((c2 & 0x30) >> 4);

    let c3: number;
    do {
      c3 = str.charCodeAt(i++);
      if (c3 === 61) return out.slice(0, n);
      c3 = decodeChar(c3);
    } while (i < len && c3 === -1);
    if (c3 === -1) break;

    out[n++] = ((c2 & 0xf) << 4) | ((c3 & 0x3c) >> 2);

    let c4: number;
    do {
      c4 = str.charCodeAt(i++);
      if (c4 === 61) return out.slice(0, n);
      c4 = decodeChar(c4);
    } while (i < len && c4 === -1);
    if (c4 === -1) break;

    out[n++] = ((c3 & 0x03) << 6) | c4;
  }
  return out.slice(0, n);
}
