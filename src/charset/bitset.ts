/** U+0000〜U+FFFF の各コードポイントを 1 ビットで持つ判定用の表（8,192 バイト） */
export function createBmpBitset(): Uint8Array {
  return new Uint8Array(8192);
}

export function addToBitset(bits: Uint8Array, cp: number): void {
  bits[cp >> 3] |= 1 << (cp & 7);
}

/**
 * 文字列のすべての文字が表に含まれるか。
 * - `extra.sequences` があれば、2 単位の並びを先に調べる。並びの 2 単位目は結合用の 5 種類
 *   （U+0300・U+0301・U+309A・U+02E5・U+02E9）だけなので、次の単位がそれのときだけ調べる。
 * - 上位サロゲートに下位サロゲートが続けば補助面の文字として `extra.astral` で調べる（なければ false）。
 * - 孤立サロゲートは false。
 * - U+0080 未満は、`asciiForms` が真でビットが立っているときだけ含まれる。
 */
export function matchesAll(
  str: string,
  bits: Uint8Array,
  asciiForms: boolean,
  extra?: { astral?: ReadonlySet<number>; sequences?: ReadonlySet<string> },
): boolean {
  const sequences = extra && extra.sequences;
  const astral = extra && extra.astral;
  const n = str.length;
  for (let i = 0; i < n; i++) {
    const c = str.charCodeAt(i);
    if (sequences !== undefined && i + 1 < n) {
      const d = str.charCodeAt(i + 1);
      if (
        (d === 0x309a || d === 0x300 || d === 0x301 || d === 0x2e5 || d === 0x2e9) &&
        sequences.has(str.slice(i, i + 2))
      ) {
        i++;
        continue;
      }
    }
    if (c >= 0xd800 && c <= 0xdfff) {
      if (c < 0xdc00 && i + 1 < n) {
        const d = str.charCodeAt(i + 1);
        if (d >= 0xdc00 && d <= 0xdfff) {
          if (astral === undefined || !astral.has(((c - 0xd800) << 10) + (d - 0xdc00) + 0x10000)) {
            return false;
          }
          i++;
          continue;
        }
      }
      return false;
    }
    if (c < 0x80 && !asciiForms) return false;
    if ((bits[c >> 3] & (1 << (c & 7))) === 0) return false;
  }
  return true;
}
