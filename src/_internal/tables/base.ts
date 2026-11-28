import { getInstalledTables } from './registry';
import { pointerToSjisCode } from './pointer';

/** 0208 ポインタの数（SJIS の 0x81〜0xFC 行） */
const JIS0208_SIZE = 11280;

/**
 * 全ポインタを TextDecoder でデコードして基底表を作る。
 * 結果がちょうど 1 単位で、U+FFFD でも私用領域（U+E000〜U+F8FF）でもないときだけ値を入れる。
 * TextDecoder がそのラベルに対応していなければ null。
 */
export function decodeBaseTable(
  label: string,
  size: number,
  seqLength: number,
  writeSeq: (p: number, bytes: Uint8Array, offset: number) => void,
): Uint16Array | null {
  let decoder: TextDecoder;
  try {
    decoder = new TextDecoder(label);
  } catch {
    return null;
  }
  // 各バイト列の後ろに LF を挟んで一括でデコードし、LF で切り分ける
  const stride = seqLength + 1;
  const bytes = new Uint8Array(size * stride);
  for (let p = 0; p < size; p++) {
    writeSeq(p, bytes, p * stride);
    bytes[p * stride + seqLength] = 0x0a;
  }
  const table = new Uint16Array(size);
  const pieces = decoder.decode(bytes).split('\n');
  const bulk = pieces.length === size + 1;
  for (let p = 0; p < size; p++) {
    // 一括の結果が揃わないエンジンでは 1 つずつデコードし直す
    const s = bulk ? pieces[p] : decoder.decode(bytes.subarray(p * stride, p * stride + seqLength));
    if (s.length !== 1) continue;
    const c = s.charCodeAt(0);
    if (c !== 0xfffd && (c < 0xe000 || c > 0xf8ff)) table[p] = c;
  }
  return table;
}

export function buildJis0208BaseFromTextDecoder(): Uint16Array | null {
  return decodeBaseTable('shift_jis', JIS0208_SIZE, 2, (p, bytes, offset) => {
    const code = pointerToSjisCode(p);
    bytes[offset] = code >> 8;
    bytes[offset + 1] = code & 0xff;
  });
}

let cached: Uint16Array | null = null;

/** 登録済みの表があればそれを、なければ TextDecoder から作った表を返す（成功時のみキャッシュ） */
export function getJis0208Base(): Uint16Array | null {
  const installed = getInstalledTables();
  if (installed) return installed.jis0208;
  if (cached === null) cached = buildJis0208BaseFromTextDecoder();
  return cached;
}

/**
 * デコード表から逆引きを作る。小さいポインタが優先され、既に値のある単位は上書きしない。
 * decode が表の一部（subarray）のときは、その先頭のポインタを pointerOffset に渡す。
 */
export function deriveEncode(
  decode: Uint16Array,
  flag: number,
  into: Uint16Array,
  pointerOffset = 0,
): void {
  for (let i = 0; i < decode.length; i++) {
    const cp = decode[i];
    if (cp !== 0 && into[cp] === 0) into[cp] = flag | (pointerOffset + i + 1);
  }
}

/** 補正（要素は index * 0x10000 + value）を当てる */
export function applyOverrides(table: Uint16Array, overrides: readonly number[]): void {
  for (let i = 0; i < overrides.length; i++) {
    const o = overrides[i];
    table[o >>> 16] = o & 0xffff;
  }
}
