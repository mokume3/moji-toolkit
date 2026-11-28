// CP932 の重複コードの正規化（encoding.js の sjis-ext.js 相当）。SJIS → JIS / EUC-JP の変換で使う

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

export function remapDuplicate(b1: number, b2: number): number {
  if (b2 < 0x40 || b2 > 0xfc || b2 === 0x7f) return (b1 << 8) | (b2 & 0xff);
  if (b1 >= 0xfa) return remapIbmExt(b1, b2);
  const code = (b1 << 8) | b2;
  const r = NEC_DUPLICATE_MAP[code];
  return r == null ? code : r;
}

export function hasDuplicate(b1: number): boolean {
  return b1 >= 0xfa || b1 === 0x87 || b1 === 0xee;
}
