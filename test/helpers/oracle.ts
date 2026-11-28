import E from 'encoding-japanese';

export { E };

export type OracleTo = 'SJIS' | 'EUCJP' | 'JIS' | 'UTF8' | 'UTF16' | 'UTF16BE' | 'UTF16LE';

export function oracleEncode(str: string, to: OracleTo, options: object = {}): Uint8Array {
  return Uint8Array.from(E.convert(str, { to, from: 'UNICODE', type: 'array', ...options }));
}

export function oracleDecode(bytes: Uint8Array, from: string): string {
  return E.convert(Array.from(bytes), { to: 'UNICODE', from, type: 'string' });
}

/** U+0000〜U+FFFF からサロゲート U+D800〜U+DFFF を除いた全単位 */
export function allBmpString(): string {
  const parts: string[] = [];
  for (let i = 0; i <= 0xffff; i += 0x1000) {
    const units: number[] = [];
    for (let c = i; c < i + 0x1000; c++) {
      if (c >= 0xd800 && c <= 0xdfff) continue;
      units.push(c);
    }
    parts.push(String.fromCharCode(...units));
  }
  return parts.join('');
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 再現可能な乱数バイト列。pool があればその値から 70% の確率で選ぶ */
export function randomByteArrays(
  seed: number,
  count: number,
  maxLen: number,
  pool?: number[],
): Uint8Array[] {
  const rand = mulberry32(seed);
  const result: Uint8Array[] = [];
  for (let i = 0; i < count; i++) {
    const len = Math.floor(rand() * (maxLen + 1));
    const arr = new Uint8Array(len);
    for (let j = 0; j < len; j++) {
      arr[j] =
        pool && pool.length > 0 && rand() < 0.7
          ? pool[Math.floor(rand() * pool.length)]
          : Math.floor(rand() * 256);
    }
    result.push(arr);
  }
  return result;
}

/** 2 つのバイト列が違う最初の位置の説明。同じなら `null`（spec 側で `expect(...).toBeNull()` と書く） */
export function bytesMismatch(actual: Uint8Array, expected: Uint8Array): string | null {
  const n = Math.max(actual.length, expected.length);
  for (let i = 0; i < n; i++) {
    if (actual[i] !== expected[i]) {
      const from = Math.max(0, i - 8);
      const to = i + 9;
      const fmt = (a: Uint8Array) =>
        Array.from(a.subarray(from, to), (b) => b.toString(16).padStart(2, '0')).join(' ');
      return (
        `bytes differ at index ${i} (actual length ${actual.length}, expected length ${expected.length})\n` +
        `actual  [${from}..]: ${fmt(actual)}\nexpected[${from}..]: ${fmt(expected)}`
      );
    }
  }
  return null;
}

export function expectSameBytes(actual: Uint8Array, expected: Uint8Array): void {
  const diff = bytesMismatch(actual, expected);
  if (diff !== null) throw new Error(diff);
}

/** 指定した文字コードの有効な 1・2・3 バイト文字を全部並べたバイト列 */
export function codeSpaceBytes(from: 'SJIS' | 'EUCJP' | 'JIS'): Uint8Array {
  const out: number[] = [];
  for (let c = 0x20; c < 0x7f; c++) out.push(c);
  if (from === 'SJIS') {
    for (let c = 0xa1; c <= 0xdf; c++) out.push(c);
    for (let b1 = 0x81; b1 <= 0xfc; b1++) {
      if (b1 > 0x9f && b1 < 0xe0) continue;
      for (let b2 = 0x40; b2 <= 0xfc; b2++) {
        if (b2 === 0x7f) continue;
        out.push(b1, b2);
      }
    }
  } else if (from === 'EUCJP') {
    for (let c = 0xa1; c <= 0xdf; c++) out.push(0x8e, c);
    for (let b1 = 0xa1; b1 <= 0xfe; b1++) for (let b2 = 0xa1; b2 <= 0xfe; b2++) out.push(b1, b2);
    for (let b1 = 0xa1; b1 <= 0xfe; b1++) {
      for (let b2 = 0xa1; b2 <= 0xfe; b2++) out.push(0x8f, b1, b2);
    }
  } else {
    out.push(0x1b, 0x28, 0x49);
    for (let c = 0x21; c <= 0x5f; c++) out.push(c);
    out.push(0x1b, 0x24, 0x42);
    for (let b1 = 0x21; b1 <= 0x7e; b1++) for (let b2 = 0x21; b2 <= 0x7e; b2++) out.push(b1, b2);
    out.push(0x1b, 0x24, 0x28, 0x44);
    for (let b1 = 0x21; b1 <= 0x7e; b1++) for (let b2 = 0x21; b2 <= 0x7e; b2++) out.push(b1, b2);
    out.push(0x1b, 0x28, 0x42);
  }
  return Uint8Array.from(out);
}
