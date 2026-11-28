/** 先頭 0x80〜0xDF × 次の 1 バイトのすべて（encoding.js はどれも 2 バイトの列として読む） */
export function allTwoByteSequences(): Uint8Array {
  const out = new Uint8Array(0x60 * 256 * 2);
  let n = 0;
  for (let b = 0x80; b <= 0xdf; b++) {
    for (let t = 0; t < 256; t++) {
      out[n++] = b;
      out[n++] = t;
    }
  }
  return out;
}

/** 先頭 0xE0〜0xEF × 続く 2 バイトのすべて（3 バイトの列） */
export function allThreeByteSequences(): Uint8Array {
  const out = new Uint8Array(16 * 65536 * 3);
  let n = 0;
  for (let b = 0xe0; b <= 0xef; b++) {
    for (let t = 0; t < 65536; t++) {
      out[n++] = b;
      out[n++] = t >> 8;
      out[n++] = t & 0xff;
    }
  }
  return out;
}

/** 先頭 0xF0〜0xFF × 2 バイト目のすべて × 3・4 バイト目の代表値（4 バイトの列） */
export function sampledFourByteSequences(): Uint8Array {
  const tails = [0x00, 0x41, 0x80, 0x8f, 0x90, 0xbf, 0xc0];
  const out: number[] = [];
  for (let b = 0xf0; b <= 0xff; b++) {
    for (let t = 0; t < 256; t++) {
      for (const c3 of tails) {
        for (const c4 of tails) out.push(b, t, c3, c4);
      }
    }
  }
  return Uint8Array.from(out);
}

/** ランダムな UTF-8 入力に混ぜる、境界になるバイトの候補 */
export const utf8Pool = [
  0x41, 0x7f, 0x80, 0xbf, 0xc0, 0xc2, 0xdf, 0xe0, 0xe3, 0xed, 0xef, 0xf0, 0xf4, 0xf5, 0xff, 0x81,
  0x82, 0xa0, 0x9f,
];
