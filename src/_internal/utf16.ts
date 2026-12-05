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

// 孤立サロゲートで投げる TextDecoder。作れない環境（ICU なしの Node.js の UTF-16BE など）では null を覚える
let leDecoder: TextDecoder | null | undefined;
let beDecoder: TextDecoder | null | undefined;

function createDecoder(label: string): TextDecoder | null {
  try {
    return new TextDecoder(label, { fatal: true, ignoreBOM: true });
  } catch {
    return null;
  }
}

/**
 * 孤立サロゲートを含まない UTF-16 なら、TextDecoder で復号した文字列を返す（下の自前の復号と同じ結果になる）。
 * 孤立サロゲートを含むとき、短いとき、奇数長のとき（自前の復号は最後の 1 バイトからも 1 単位を作る）、
 * TextDecoder を作れないときは null。
 * 孤立サロゲートを含む入力は、投げるまで読んだ分だけ遅くなる（約 1MB の末尾に 1 つで 1.8ms → 2.2ms）。
 * 先に孤立サロゲートを探すと正しい入力のたびに全体を走査することになるので、まれな不正な入力の側で払う
 */
function decodeNative(data: Uint8Array, le: boolean, start: number): string | null {
  const size = data.length - start;
  if (size < 256 || (size & 1) !== 0) return null;
  const decoder = le
    ? (leDecoder ??= createDecoder('utf-16le'))
    : (beDecoder ??= createDecoder('utf-16be'));
  if (decoder === null) return null;
  try {
    return decoder.decode(data.subarray(start));
  } catch {
    return null;
  }
}

/** UTF-16 の BE / LE からの本体。`start` は読み始めの位置（BOM を飛ばすときは 2） */
export function decodeUnits(data: Uint8Array, le: boolean, start: number): string {
  const native = decodeNative(data, le, start);
  if (native !== null) return native;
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
