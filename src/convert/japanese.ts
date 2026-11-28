import type { BytesInput } from '../types';
import { toBytes } from '../_internal/bytes';

const FALLBACK_CHARACTER = 63; // '?'

// ---- CP932 の重複コードの正規化（encoding.js の sjis-ext.js 相当） ----

const IBM_EXT_SYMBOL_MAP = [
  0xeeef, 0xeef0, 0xeef1, 0xeef2, 0xeef3, 0xeef4, 0xeef5, 0xeef6, 0xeef7, 0xeef8, 0x8754, 0x8755,
  0x8756, 0x8757, 0x8758, 0x8759, 0x875a, 0x875b, 0x875c, 0x875d, 0x81ca, 0xeefa, 0xeefb, 0xeefc,
  0x878a, 0x8782, 0x8784, 0x81e6,
];
const IBM_EXT_LEN = 388;
const IBM_EXT_TRAIL_LEN = 188;

function remapIbmExt(b1: number, b2: number): number {
  const ibmExtIndex = (b1 - 0xfa) * IBM_EXT_TRAIL_LEN + (b2 - (b2 < 0x7f ? 0x40 : 0x41));
  if (ibmExtIndex < 0 || ibmExtIndex >= IBM_EXT_LEN) return (b1 << 8) | b2;
  if (ibmExtIndex < IBM_EXT_SYMBOL_MAP.length) return IBM_EXT_SYMBOL_MAP[ibmExtIndex]!;
  let offset = ibmExtIndex - IBM_EXT_SYMBOL_MAP.length;
  let lead = 0xed;
  if (offset >= IBM_EXT_TRAIL_LEN) {
    offset -= IBM_EXT_TRAIL_LEN;
    lead++;
  }
  let trail = offset + 0x40;
  if (trail >= 0x7f) trail++;
  return (lead << 8) | trail;
}

const NEC_DUPLICATE_MAP: Record<number, number> = {
  0x8790: 0x81e0,
  0x8791: 0x81df,
  0x8792: 0x81e7,
  0x8795: 0x81e3,
  0x8796: 0x81db,
  0x8797: 0x81da,
  0x879a: 0x81e6,
  0x879b: 0x81bf,
  0x879c: 0x81be,
  0xeef9: 0x81ca,
};

function remapDuplicate(b1: number, b2: number): number {
  if (b2 < 0x40 || b2 > 0xfc || b2 === 0x7f) return (b1 << 8) | (b2 & 0xff);
  if (b1 >= 0xfa) return remapIbmExt(b1, b2);
  const code = (b1 << 8) | b2;
  const r = NEC_DUPLICATE_MAP[code];
  return r == null ? code : r;
}

function hasDuplicate(b1: number): boolean {
  return b1 >= 0xfa || b1 === 0x87 || b1 === 0xee;
}

// 範囲外の読み取りは undefined になり、算術では NaN → 書き込み時に 0 になる（encoding.js と同じ挙動）
function at(data: Uint8Array, i: number): number {
  return data[i] as number;
}

/** JIS から SJIS / EUC-JP への変換（エスケープ区間を読み分ける） */
function jisConvert(input: BytesInput, mode: 'sjis' | 'eucjp'): Uint8Array {
  const data = toBytes(input);
  const len = data.length;
  const results = new Uint8Array(mode === 'sjis' ? len : len * 2);
  let index = 0;
  let n = 0;

  for (let i = 0; i < len; i++) {
    while (data[i] === 0x1b) {
      if (
        (data[i + 1] === 0x24 && data[i + 2] === 0x42) ||
        (data[i + 1] === 0x24 && data[i + 2] === 0x40)
      ) {
        index = 1;
      } else if (data[i + 1] === 0x28 && data[i + 2] === 0x49) {
        index = 2;
      } else if (data[i + 1] === 0x24 && data[i + 2] === 0x28 && data[i + 3] === 0x44) {
        index = 3;
        i++;
      } else {
        index = 0;
      }
      i += 3;
      if (data[i] === undefined) return results.slice(0, n);
    }

    if (mode === 'sjis') {
      if (index === 1) {
        let b1 = at(data, i);
        let b2 = at(data, ++i);
        if (b1 & 0x01) {
          b1 >>= 1;
          if (b1 < 0x2f) b1 += 0x71;
          else b1 -= 0x4f;
          if (b2 > 0x5f) b2 += 0x20;
          else b2 += 0x1f;
        } else {
          b1 >>= 1;
          if (b1 <= 0x2f) b1 += 0x70;
          else b1 -= 0x50;
          b2 += 0x7e;
        }
        results[n++] = b1 & 0xff;
        results[n++] = b2 & 0xff;
      } else if (index === 2) {
        results[n++] = (at(data, i) + 0x80) & 0xff;
      } else if (index === 3) {
        // Shift_JIS では JIS X 0212 を表せない
        results[n++] = FALLBACK_CHARACTER;
      } else {
        results[n++] = at(data, i) & 0xff;
      }
    } else if (index === 1) {
      results[n++] = (at(data, i) + 0x80) & 0xff;
      results[n++] = (at(data, ++i) + 0x80) & 0xff;
    } else if (index === 2) {
      results[n++] = 0x8e;
      results[n++] = (at(data, i) + 0x80) & 0xff;
    } else if (index === 3) {
      results[n++] = 0x8f;
      results[n++] = (at(data, i) + 0x80) & 0xff;
      results[n++] = (at(data, ++i) + 0x80) & 0xff;
    } else {
      results[n++] = at(data, i) & 0xff;
    }
  }
  return results.slice(0, n);
}

export function jisToSjis(bytes: BytesInput): Uint8Array {
  return jisConvert(bytes, 'sjis');
}

export function jisToEucjp(bytes: BytesInput): Uint8Array {
  return jisConvert(bytes, 'eucjp');
}

export function sjisToJis(bytes: BytesInput): Uint8Array {
  const data = toBytes(bytes);
  const len = data.length;
  const results = new Uint8Array(len * 4 + 4);
  let index = 0;
  let n = 0;

  for (let i = 0; i < len; i++) {
    let b1 = at(data, i);
    if (b1 >= 0xa1 && b1 <= 0xdf) {
      if (index !== 2) {
        index = 2;
        results[n++] = 0x1b;
        results[n++] = 0x28;
        results[n++] = 0x49;
      }
      results[n++] = (b1 - 0x80) & 0xff;
    } else if (b1 >= 0x80) {
      let b2 = at(data, ++i);
      if (b2 === 0x7f) {
        if (index !== 0) {
          index = 0;
          results[n++] = 0x1b;
          results[n++] = 0x28;
          results[n++] = 0x42;
        }
        results[n++] = FALLBACK_CHARACTER;
        continue;
      }
      if (index !== 1) {
        index = 1;
        results[n++] = 0x1b;
        results[n++] = 0x24;
        results[n++] = 0x42;
      }
      if (hasDuplicate(b1)) {
        const remapped = remapDuplicate(b1, b2);
        b1 = remapped >> 8;
        b2 = remapped & 0xff;
      }
      b1 <<= 1;
      if (b2 < 0x9f) {
        if (b1 < 0x13f) b1 -= 0xe1;
        else b1 -= 0x61;
        if (b2 > 0x7e) b2 -= 0x20;
        else b2 -= 0x1f;
      } else {
        if (b1 < 0x13f) b1 -= 0xe0;
        else b1 -= 0x60;
        b2 -= 0x7e;
      }
      results[n++] = b1 & 0xff;
      results[n++] = b2 & 0xff;
    } else {
      if (index !== 0) {
        index = 0;
        results[n++] = 0x1b;
        results[n++] = 0x28;
        results[n++] = 0x42;
      }
      results[n++] = b1 & 0xff;
    }
  }

  if (index !== 0) {
    results[n++] = 0x1b;
    results[n++] = 0x28;
    results[n++] = 0x42;
  }
  return results.slice(0, n);
}

export function sjisToEucjp(bytes: BytesInput): Uint8Array {
  const data = toBytes(bytes);
  const len = data.length;
  const results = new Uint8Array(len * 2);
  let n = 0;

  for (let i = 0; i < len; i++) {
    let b1 = at(data, i);
    if (b1 >= 0xa1 && b1 <= 0xdf) {
      results[n++] = 0x8e;
      results[n++] = b1;
    } else if (b1 >= 0x81) {
      let b2 = at(data, ++i);
      if (b2 === 0x7f) {
        results[n++] = FALLBACK_CHARACTER;
        continue;
      }
      if (hasDuplicate(b1)) {
        const remapped = remapDuplicate(b1, b2);
        b1 = remapped >> 8;
        b2 = remapped & 0xff;
      }
      b1 <<= 1;
      if (b2 < 0x9f) {
        if (b1 < 0x13f) b1 -= 0x61;
        else b1 -= 0xe1;
        if (b2 > 0x7e) b2 += 0x60;
        else b2 += 0x61;
      } else {
        if (b1 < 0x13f) b1 -= 0x60;
        else b1 -= 0xe0;
        b2 += 0x02;
      }
      results[n++] = b1 & 0xff;
      results[n++] = b2 & 0xff;
    } else {
      results[n++] = b1 & 0xff;
    }
  }
  return results.slice(0, n);
}

export function eucjpToJis(bytes: BytesInput): Uint8Array {
  const data = toBytes(bytes);
  const len = data.length;
  const results = new Uint8Array(len * 4 + 5);
  let index = 0;
  let n = 0;

  for (let i = 0; i < len; i++) {
    const b = at(data, i);
    if (b === 0x8e) {
      if (index !== 2) {
        index = 2;
        results[n++] = 0x1b;
        results[n++] = 0x28;
        results[n++] = 0x49;
      }
      results[n++] = (at(data, ++i) - 0x80) & 0xff;
    } else if (b === 0x8f) {
      if (index !== 3) {
        index = 3;
        results[n++] = 0x1b;
        results[n++] = 0x24;
        results[n++] = 0x28;
        results[n++] = 0x44;
      }
      results[n++] = (at(data, ++i) - 0x80) & 0xff;
      results[n++] = (at(data, ++i) - 0x80) & 0xff;
    } else if (b > 0x8e) {
      if (index !== 1) {
        index = 1;
        results[n++] = 0x1b;
        results[n++] = 0x24;
        results[n++] = 0x42;
      }
      results[n++] = (b - 0x80) & 0xff;
      results[n++] = (at(data, ++i) - 0x80) & 0xff;
    } else {
      if (index !== 0) {
        index = 0;
        results[n++] = 0x1b;
        results[n++] = 0x28;
        results[n++] = 0x42;
      }
      results[n++] = b & 0xff;
    }
  }

  if (index !== 0) {
    results[n++] = 0x1b;
    results[n++] = 0x28;
    results[n++] = 0x42;
  }
  return results.slice(0, n);
}

export function eucjpToSjis(bytes: BytesInput): Uint8Array {
  const data = toBytes(bytes);
  const len = data.length;
  const results = new Uint8Array(len + 1);
  let n = 0;

  for (let i = 0; i < len; i++) {
    let b1 = at(data, i);
    if (b1 === 0x8f) {
      results[n++] = FALLBACK_CHARACTER;
      i += 2;
    } else if (b1 > 0x8e) {
      let b2 = at(data, ++i);
      if (b1 & 0x01) {
        b1 >>= 1;
        if (b1 < 0x6f) b1 += 0x31;
        else b1 += 0x71;
        if (b2 > 0xdf) b2 -= 0x60;
        else b2 -= 0x61;
      } else {
        b1 >>= 1;
        if (b1 <= 0x6f) b1 += 0x30;
        else b1 += 0x70;
        b2 -= 0x02;
      }
      results[n++] = b1 & 0xff;
      results[n++] = b2 & 0xff;
    } else if (b1 === 0x8e) {
      results[n++] = at(data, ++i) & 0xff;
    } else {
      results[n++] = b1 & 0xff;
    }
  }
  return results.slice(0, n);
}
