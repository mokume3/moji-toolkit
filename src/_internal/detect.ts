// encoding.js の encoding-detect.js の移植。入力は常にバイト列なので 0xFF 超の判定は不要。
// 空入力の扱いは呼び出し側（isXxx / detect）で行う。ここの走査関数は 1 バイト以上の入力を前提にする。
// isXxx と detect の両方が使うので _internal に置く（ツリーシェイキングのため関数宣言のままにする）。

/** scanClasses の結果で、BINARY のバイト（0x00〜0x07・0xff）があることを表すビット。0x00 もこれに含まれる */
export const CLASS_BINARY = 1;
/** scanClasses の結果で、ESC（0x1b）があることを表すビット */
export const CLASS_ESC = 2;

let classTable: Uint8Array | undefined;

/**
 * 全体を 1 回だけ走査し、BINARY のバイトと ESC の有無をビットで返す。detect が UTF32・UTF16・BINARY・UTF8 の
 * 判定で使い回す。0x00 は BINARY のバイトなので、CLASS_BINARY が立たなければ 0x00 もない（UTF16・UTF32 は BOM だけ見ればよい）。
 * 分岐を重ねるより、表を引いて OR を取るほうが速い
 */
export function scanClasses(d: Uint8Array): number {
  if (classTable === undefined) {
    const t = new Uint8Array(256);
    for (let b = 0; b <= 0x07; b++) t[b] = CLASS_BINARY;
    t[0xff] = CLASS_BINARY;
    t[0x1b] = CLASS_ESC;
    classTable = t;
  }
  const t = classTable;
  let f = 0;
  for (let i = 0; i < d.length; i++) f |= t[d[i]];
  return f;
}

export function scanBinary(d: Uint8Array): boolean {
  for (let i = 0; i < d.length; i++) {
    const c = d[i];
    if (c <= 0x07 || c === 0xff) return true;
  }
  return false;
}

export function scanAscii(d: Uint8Array): boolean {
  for (let i = 0; i < d.length; i++) {
    const b = d[i];
    if (b >= 0x80 || b === 0x1b) return false;
  }
  return true;
}

export function scanJis(d: Uint8Array): boolean {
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

export function scanEucjp(d: Uint8Array): boolean {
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

export function scanSjis(d: Uint8Array): boolean {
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

export function scanUtf8(d: Uint8Array): boolean {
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

// 以下の UTF16 / UTF32 の走査は、mayHaveZero が偽なら BOM だけを見る（detect が scanClasses の結果から 0x00 がないとわかったとき）

export function scanUtf16(d: Uint8Array, mayHaveZero = true): boolean {
  if (d.length < 2) return false;
  const b1 = d[0];
  const b2 = d[1];
  if ((b1 === 0xff && b2 === 0xfe) || (b1 === 0xfe && b2 === 0xff)) return true;
  if (!mayHaveZero) return false;
  const pos = firstZero(d);
  if (pos < 0) return false;
  const next = d[pos + 1]; // BE
  if (next !== undefined && next > 0 && next < 0x80) return true;
  const prev = d[pos - 1]; // LE
  return prev !== undefined && prev > 0 && prev < 0x80;
}

export function scanUtf16be(d: Uint8Array, mayHaveZero = true): boolean {
  if (d.length < 2) return false;
  if (d[0] === 0xfe && d[1] === 0xff) return true;
  if (!mayHaveZero) return false;
  const pos = firstZero(d);
  return pos >= 0 && pos % 2 === 0;
}

export function scanUtf16le(d: Uint8Array, mayHaveZero = true): boolean {
  if (d.length < 2) return false;
  if (d[0] === 0xff && d[1] === 0xfe) return true;
  if (!mayHaveZero) return false;
  const pos = firstZero(d);
  return pos >= 0 && pos % 2 !== 0;
}

export function scanUtf32(d: Uint8Array, mayHaveZero = true): boolean {
  const len = d.length;
  if (len < 4) return false;
  const b1 = d[0];
  const b2 = d[1];
  const b3 = d[2];
  const b4 = d[3];
  if (b1 === 0 && b2 === 0 && b3 === 0xfe && b4 === 0xff) return true;
  if (b1 === 0xff && b2 === 0xfe && b3 === 0 && b4 === 0) return true;
  if (!mayHaveZero) return false;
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
