import { assertString, unitsToString } from './bytes';

/** UTF-16 の BE / LE への本体（BOM は任意） */
export function encodeUnits(str: string, le: boolean, bom: boolean): Uint8Array {
  assertString(str);
  const len = str.length;
  const off = bom ? 2 : 0;
  const out = new Uint8Array(off + len * 2);
  if (bom) {
    out[0] = le ? 0xff : 0xfe;
    out[1] = le ? 0xfe : 0xff;
  }
  let n = off;
  for (let i = 0; i < len; i++) {
    const c = str.charCodeAt(i);
    if (le) {
      out[n++] = c & 0xff;
      out[n++] = c >> 8;
    } else {
      out[n++] = c >> 8;
      out[n++] = c & 0xff;
    }
  }
  return out;
}

/** UTF-16 の BE / LE からの本体。`start` は読み始めの位置（BOM を飛ばすときは 2） */
export function decodeUnits(data: Uint8Array, le: boolean, start: number): string {
  const len = data.length;
  const units = new Uint16Array((len >> 1) + 1);
  let n = 0;
  for (let i = start; i < len; i += 2) {
    const c1 = data[i];
    const c2 = data[i + 1];
    units[n++] = le ? (c2 << 8) | c1 : (c1 << 8) | c2;
  }
  return unitsToString(units, n);
}

/** 先頭の BOM（FE FF / FF FE）の長さ（なければ 0） */
export function skipBom(data: Uint8Array): number {
  return data.length >= 2 &&
    ((data[0] === 0xfe && data[1] === 0xff) || (data[0] === 0xff && data[1] === 0xfe))
    ? 2
    : 0;
}
