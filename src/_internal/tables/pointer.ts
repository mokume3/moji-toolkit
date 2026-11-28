/** SJIS の 2 バイトを 0208 ポインタ（0〜11279）にする。無効なら -1 */
export function sjisPointer(lead: number, trail: number): number {
  if (lead < 0x81 || lead > 0xfc || (lead > 0x9f && lead < 0xe0)) return -1;
  if (trail < 0x40 || trail > 0xfc || trail === 0x7f) return -1;
  return (lead - (lead < 0xa0 ? 0x81 : 0xc1)) * 188 + (trail - (trail < 0x7f ? 0x40 : 0x41));
}

/** 0208 ポインタを SJIS の 2 バイト（`lead << 8 | trail`）にする */
export function pointerToSjisCode(p: number): number {
  const row = (p / 188) | 0;
  const cell = p - row * 188;
  return ((row + (row < 0x1f ? 0x81 : 0xc1)) << 8) | (cell + (cell < 0x3f ? 0x40 : 0x41));
}

/** 0208 ポインタを SJIS の 2 バイトにする */
export function pointerToSjis(p: number): [number, number] {
  const code = pointerToSjisCode(p);
  return [code >> 8, code & 0xff];
}

/** EUC-JP の 2 バイト（区点 1〜94）をポインタにする。範囲外なら -1 */
export function eucPointer(b1: number, b2: number): number {
  if (b1 < 0xa1 || b1 > 0xfe || b2 < 0xa1 || b2 > 0xfe) return -1;
  return (b1 - 0xa1) * 94 + (b2 - 0xa1);
}

/** ポインタ（p < 8836）を JIS の 7 ビットの 2 バイト（`b1 << 8 | b2`、各 0x21〜0x7e）にする。EUC-JP は各バイトに 0x80 を足す */
export function pointerToJisCode(p: number): number {
  const row = (p / 94) | 0;
  return ((0x21 + row) << 8) | (0x21 + p - row * 94);
}

/** ポインタ（p < 8836）を EUC-JP の 2 バイトにする */
export function pointerToEuc(p: number): [number, number] {
  const code = pointerToJisCode(p) | 0x8080;
  return [code >> 8, code & 0xff];
}
