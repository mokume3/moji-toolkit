/** U+0000〜U+FFFF の各コードポイントを 1 ビットで持つ判定用の表（8,192 バイト） */
export function createBmpBitset(): Uint8Array {
  return new Uint8Array(8192);
}

export function addToBitset(bits: Uint8Array, cp: number): void {
  bits[cp >> 3] |= 1 << (cp & 7);
}

/**
 * 文字列のすべての文字が表に含まれるか。
 * - 上位サロゲートに下位サロゲートが続けば補助面の文字として `extra.astral` で調べる（なければ false）。
 * - 孤立サロゲートは false。
 * - U+0080 未満は、`asciiForms` が真でビットが立っているときだけ含まれる。
 * - `extra.sequences` があれば、表にない単位でも、次の単位と合わせて（1 単位目として）、または単独で含まれた
 *   直前の単位と合わせて（2 単位目として）2 単位の並びになっていれば含まれる。
 *   並びは表で外れたときだけ調べるので、外れない字では並びのない表と同じ手間で済む。並びの 1 単位目は
 *   どれも単独でも表にある（`isJisx0213.spec.ts` で確かめる）ので、先頭から並びを優先して読む場合と結果は変わらない
 */
export function matchesAll(
  str: string,
  bits: Uint8Array,
  asciiForms: boolean,
  extra?: { astral?: ReadonlySet<number>; sequences?: ReadonlySet<string> },
): boolean {
  const sequences = extra?.sequences;
  const astral = extra?.astral;
  const n = str.length;
  // 直前に、単独で表に含まれた単位の位置
  let single = -1;
  for (let i = 0; i < n; i++) {
    const c = str.charCodeAt(i);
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
    if ((c >= 0x80 || asciiForms) && (bits[c >> 3] & (1 << (c & 7))) !== 0) {
      single = i;
      continue;
    }
    if (sequences !== undefined) {
      if (i + 1 < n && sequences.has(str.slice(i, i + 2))) {
        i++;
        continue;
      }
      if (single === i - 1 && sequences.has(str.slice(i - 1, i + 1))) continue;
    }
    return false;
  }
  return true;
}
