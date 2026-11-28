import { toBytes } from '../_internal/bytes';
import type { BytesInput } from '../types';

// encoding.js の encoding-detect.js の移植。入力は常にバイト列なので 0xFF 超の判定は不要。
// 空入力はどの文字コードでもないものとして false を返す（encoding.js の detect と同じ）。

function binary(d: Uint8Array): boolean {
  for (let i = 0; i < d.length; i++) {
    const c = d[i];
    if (c <= 0x07 || c === 0xff) return true;
  }
  return false;
}

function ascii(d: Uint8Array): boolean {
  for (let i = 0; i < d.length; i++) {
    const b = d[i];
    if (b >= 0x80 || b === 0x1b) return false;
  }
  return true;
}

function jis(d: Uint8Array): boolean {
  const len = d.length;
  for (let i = 0; i < len; i++) {
    const b = d[i];
    if (b >= 0x80) return false;
    if (b === 0x1b) {
      if (i + 2 >= len) return false;
      const e1 = d[i + 1];
      const e2 = d[i + 2];
      if (e1 === 0x24) {
        if (e2 === 0x28 || e2 === 0x40 || e2 === 0x42) return true;
      } else if (e1 === 0x26 && e2 === 0x40) {
        return true;
      } else if (e1 === 0x28) {
        if (e2 === 0x42 || e2 === 0x49 || e2 === 0x4a) return true;
      }
    }
  }
  return false;
}

function eucjp(d: Uint8Array): boolean {
  const len = d.length;
  for (let i = 0; i < len; i++) {
    let b = d[i];
    if (b < 0x80) continue;
    if (b < 0x8e) return false;
    if (b === 0x8e) {
      if (i + 1 >= len) return false;
      b = d[++i];
      if (b < 0xa1 || b > 0xdf) return false;
    } else if (b === 0x8f) {
      if (i + 2 >= len) return false;
      b = d[++i];
      if (b < 0xa2 || b > 0xed) return false;
      b = d[++i];
      if (b < 0xa1 || b > 0xfe) return false;
    } else if (b >= 0xa1 && b <= 0xfe) {
      if (i + 1 >= len) return false;
      b = d[++i];
      if (b < 0xa1 || b > 0xfe) return false;
    } else {
      return false;
    }
  }
  return true;
}

function sjis(d: Uint8Array): boolean {
  const len = d.length;
  for (let i = 0; i < len; i++) {
    let b = d[i];
    if (b <= 0x80 || (b >= 0xa1 && b <= 0xdf)) continue;
    if (b === 0xa0 || b > 0xfc || i + 1 >= len) return false;
    const lead = b;
    b = d[++i];
    if (b < 0x40 || b > 0xfc || b === 0x7f || (lead === 0xfc && b > 0x4b)) return false;
  }
  return true;
}

function utf8(d: Uint8Array): boolean {
  const len = d.length;
  for (let i = 0; i < len; i++) {
    const b = d[i];
    if (b <= 0x7f && b !== 0x1b) continue;
    // 継続バイト（0x80〜0xBF）の判定は、範囲検査の呼び出しを避けるため `(x & 0xc0) === 0x80` で書く
    // （長さの検査を先にするので、範囲外の d[i + n] は読まない）
    if (b >= 0xc2 && b <= 0xdf) {
      if (i + 1 >= len || (d[i + 1] & 0xc0) !== 0x80) return false;
      i++;
    } else if (b >= 0xe0 && b <= 0xef) {
      if (i + 2 >= len) return false;
      const c1 = d[i + 1];
      if ((c1 & 0xc0) !== 0x80 || (d[i + 2] & 0xc0) !== 0x80) return false;
      if (b === 0xe0 ? c1 < 0xa0 : b === 0xed && c1 > 0x9f) return false;
      i += 2;
    } else if (b >= 0xf0 && b <= 0xf4) {
      if (i + 3 >= len) return false;
      const c1 = d[i + 1];
      if ((c1 & 0xc0) !== 0x80 || (d[i + 2] & 0xc0) !== 0x80 || (d[i + 3] & 0xc0) !== 0x80)
        return false;
      if (b === 0xf0 ? c1 < 0x90 : b === 0xf4 && c1 > 0x8f) return false;
      i += 3;
    } else {
      return false;
    }
  }
  return true;
}

function firstZero(d: Uint8Array): number {
  for (let i = 0; i < d.length; i++) if (d[i] === 0) return i;
  return -1;
}

function utf16(d: Uint8Array): boolean {
  if (d.length < 2) return false;
  const b1 = d[0];
  const b2 = d[1];
  if ((b1 === 0xff && b2 === 0xfe) || (b1 === 0xfe && b2 === 0xff)) return true;
  const pos = firstZero(d);
  if (pos < 0) return false;
  const next = d[pos + 1]; // BE
  if (next !== undefined && next > 0 && next < 0x80) return true;
  const prev = d[pos - 1]; // LE
  return prev !== undefined && prev > 0 && prev < 0x80;
}

function utf16be(d: Uint8Array): boolean {
  if (d.length < 2) return false;
  if (d[0] === 0xfe && d[1] === 0xff) return true;
  const pos = firstZero(d);
  return pos >= 0 && pos % 2 === 0;
}

function utf16le(d: Uint8Array): boolean {
  if (d.length < 2) return false;
  if (d[0] === 0xff && d[1] === 0xfe) return true;
  const pos = firstZero(d);
  return pos >= 0 && pos % 2 !== 0;
}

function utf32(d: Uint8Array): boolean {
  const len = d.length;
  if (len < 4) return false;
  const b1 = d[0];
  const b2 = d[1];
  const b3 = d[2];
  const b4 = d[3];
  if (b1 === 0 && b2 === 0 && b3 === 0xfe && b4 === 0xff) return true;
  if (b1 === 0xff && b2 === 0xfe && b3 === 0 && b4 === 0) return true;
  let pos = -1;
  for (let i = 0; i < len; i++) {
    if (d[i] === 0 && d[i + 1] === 0 && d[i + 2] === 0) {
      pos = i;
      break;
    }
  }
  if (pos < 0) return false;
  const next = d[pos + 3];
  if (next !== undefined && next > 0 && next <= 0x7f) return d[pos + 2] === 0 && d[pos + 1] === 0;
  const prev = d[pos - 1];
  if (prev !== undefined && prev > 0 && prev <= 0x7f) return d[pos + 1] === 0 && d[pos + 2] === 0;
  return false;
}

// ツリーシェイキングのため、副作用のあるトップレベル呼び出しを避けて関数宣言にする
export function isUtf32(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && utf32(d);
}

export function isUtf16(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && utf16(d);
}

export function isUtf16be(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && utf16be(d);
}

export function isUtf16le(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && utf16le(d);
}

export function isBinary(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && binary(d);
}

export function isAscii(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && ascii(d);
}

export function isJis(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && jis(d);
}

export function isUtf8(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && utf8(d);
}

export function isEucjp(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && eucjp(d);
}

export function isSjis(bytes: BytesInput): boolean {
  const d = toBytes(bytes);
  return d.length > 0 && sjis(d);
}
