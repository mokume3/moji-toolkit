import type { BytesInput, Utf16EncodeOptions } from '../types';
import { assertString, toBytes, unitsToString } from '../_internal/bytes';

function encodeUnits(str: string, le: boolean, bom: boolean): Uint8Array {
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

/** BOM なしは BE。BOM 指定は encoding.js と同じ解釈（先頭が B/b なら BE、他は LE、文字列以外の真値は BE） */
export function encodeUtf16(str: string, options?: Utf16EncodeOptions): Uint8Array {
  const bom = options && options.bom;
  if (!bom) return encodeUnits(str, false, false);
  const kind = typeof bom === 'string' ? bom : 'BE';
  return encodeUnits(str, kind.charAt(0).toUpperCase() !== 'B', true);
}

/** `options.bom` は無視される（encoding.js と同じ。BOM なしの BE を返す） */
// oxlint-disable-next-line no-unused-vars -- encoding.js と同じ形で options を受け取れるようにしている
export function encodeUtf16be(str: string, options?: Utf16EncodeOptions): Uint8Array {
  return encodeUnits(str, false, false);
}

/** `options.bom` は無視される（encoding.js と同じ。BOM なしの LE を返す） */
// oxlint-disable-next-line no-unused-vars -- encoding.js と同じ形で options を受け取れるようにしている
export function encodeUtf16le(str: string, options?: Utf16EncodeOptions): Uint8Array {
  return encodeUnits(str, true, false);
}

function decodeUnits(data: Uint8Array, le: boolean, start: number): string {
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

function skipBom(data: Uint8Array): number {
  return data.length >= 2 &&
    ((data[0] === 0xfe && data[1] === 0xff) || (data[0] === 0xff && data[1] === 0xfe))
    ? 2
    : 0;
}

export function decodeUtf16be(bytes: BytesInput): string {
  const data = toBytes(bytes);
  return decodeUnits(data, false, skipBom(data));
}

export function decodeUtf16le(bytes: BytesInput): string {
  const data = toBytes(bytes);
  return decodeUnits(data, true, skipBom(data));
}

/** BOM があればそれに従い、なければ encoding.js の isUTF16LE 相当の判定（最初の 0x00 が奇数位置なら LE） */
export function decodeUtf16(bytes: BytesInput): string {
  const data = toBytes(bytes);
  const len = data.length;
  if (len >= 2 && data[0] === 0xfe && data[1] === 0xff) return decodeUnits(data, false, 2);
  if (len >= 2 && data[0] === 0xff && data[1] === 0xfe) return decodeUnits(data, true, 2);
  let le = false;
  if (len >= 2) {
    const pos = data.indexOf(0);
    le = pos !== -1 && pos % 2 !== 0;
  }
  return decodeUnits(data, le, 0);
}
