import type { BytesInput, Utf16EncodeOptions } from '../types';
import { toBytes } from '../_internal/bytes';

/*
 * UTF-16 どうしのバイト列変換。encoding.js はバイトの組を並べ替えるだけで、文字列を経由しない。
 * 奇数長の入力では最後の組の欠けたバイトが 0 になり、出力が確保した長さ
 * （BOM を足す場合は入力長 + 2、それ以外は入力長）を超えた分は捨てられる。ここでも同じ長さに切る
 */

function hasBom(data: Uint8Array): boolean {
  return (
    data.length >= 2 &&
    ((data[0] === 0xfe && data[1] === 0xff) || (data[0] === 0xff && data[1] === 0xfe))
  );
}

/** data[start] から 2 バイトずつ、swap なら前後を入れ替えて out[off] 以降に書く */
function copyPairs(
  data: Uint8Array,
  start: number,
  out: Uint8Array,
  off: number,
  swap: boolean,
): Uint8Array {
  const len = data.length;
  let n = off;
  for (let i = start; i < len; i += 2) {
    const c1 = data[i];
    const c2 = i + 1 < len ? data[i + 1] : 0;
    out[n++] = swap ? c2 : c1;
    out[n++] = swap ? c1 : c2;
  }
  // 確保した長さを超えた書き込みは型付き配列が無視する
  return n >= out.length ? out : out.slice(0, n);
}

/** BOM があればそれに従って読み飛ばし、なければ encoding.js の isUTF16LE（最初の 0x00 が奇数位置なら LE） */
function fromUtf16(bytes: BytesInput, toLe: boolean): Uint8Array {
  const data = toBytes(bytes);
  const len = data.length;
  let le: boolean;
  let start = 0;
  if (len >= 2 && data[0] === 0xfe && data[1] === 0xff) {
    le = false;
    start = 2;
  } else if (len >= 2 && data[0] === 0xff && data[1] === 0xfe) {
    le = true;
    start = 2;
  } else {
    const pos = len >= 2 ? data.indexOf(0) : -1;
    le = pos !== -1 && pos % 2 !== 0;
  }
  return copyPairs(data, start, new Uint8Array(len), 0, le !== toLe);
}

export function utf16ToUtf16be(bytes: BytesInput): Uint8Array {
  return fromUtf16(bytes, false);
}

export function utf16ToUtf16le(bytes: BytesInput): Uint8Array {
  return fromUtf16(bytes, true);
}

/** 先頭の BOM（どちらの向きでも）は取り除く */
export function utf16beToUtf16le(bytes: BytesInput): Uint8Array {
  const data = toBytes(bytes);
  return copyPairs(data, hasBom(data) ? 2 : 0, new Uint8Array(data.length), 0, true);
}

/** 先頭の BOM（どちらの向きでも）は取り除く */
export function utf16leToUtf16be(bytes: BytesInput): Uint8Array {
  return utf16beToUtf16le(bytes);
}

/** 入力の BOM は取り除き、`bom` を指定すれば付ける（解釈は encodeUtf16 と同じ）。BOM がなければ BE */
function toUtf16(
  bytes: BytesInput,
  fromLe: boolean,
  options: Utf16EncodeOptions | undefined,
): Uint8Array {
  const data = toBytes(bytes);
  const bom = options && options.bom;
  const out = new Uint8Array(data.length + 2);
  let off = 0;
  let le = false;
  if (bom) {
    const kind = typeof bom === 'string' ? bom : 'BE';
    le = kind.charAt(0).toUpperCase() !== 'B';
    out[0] = le ? 0xff : 0xfe;
    out[1] = le ? 0xfe : 0xff;
    off = 2;
  }
  return copyPairs(data, hasBom(data) ? 2 : 0, out, off, le !== fromLe);
}

export function utf16beToUtf16(bytes: BytesInput, options?: Utf16EncodeOptions): Uint8Array {
  return toUtf16(bytes, false, options);
}

export function utf16leToUtf16(bytes: BytesInput, options?: Utf16EncodeOptions): Uint8Array {
  return toUtf16(bytes, true, options);
}
