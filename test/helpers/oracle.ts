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

export function expectSameBytes(actual: Uint8Array, expected: Uint8Array): void {
  const n = Math.max(actual.length, expected.length);
  for (let i = 0; i < n; i++) {
    if (actual[i] !== expected[i]) {
      const from = Math.max(0, i - 8);
      const to = i + 9;
      const fmt = (a: Uint8Array) =>
        Array.from(a.subarray(from, to), (b) => b.toString(16).padStart(2, '0')).join(' ');
      throw new Error(
        `bytes differ at index ${i} (actual length ${actual.length}, expected length ${expected.length})\n` +
          `actual  [${from}..]: ${fmt(actual)}\nexpected[${from}..]: ${fmt(expected)}`,
      );
    }
  }
}
