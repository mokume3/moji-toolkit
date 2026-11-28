import { decodeBaseTable, deriveEncode } from './base';
import { pointerToJisCode } from './pointer';
import { getInstalledTables } from './registry';

/** 0212 ポインタの数（94 × 94） */
const JIS0212_SIZE = 8836;

export function buildJis0212BaseFromTextDecoder(): Uint16Array | null {
  return decodeBaseTable('euc-jp', JIS0212_SIZE, 3, (q, bytes, offset) => {
    const code = pointerToJisCode(q);
    bytes[offset] = 0x8f;
    bytes[offset + 1] = (code >> 8) | 0x80;
    bytes[offset + 2] = (code & 0xff) | 0x80;
  });
}

let cached: Uint16Array | null = null;

/** 登録済みの表があればそれを、なければ TextDecoder から作った表を返す（成功時のみキャッシュ） */
export function getJis0212Base(): Uint16Array | null {
  const installed = getInstalledTables();
  if (installed) return installed.jis0212;
  if (cached === null) cached = buildJis0212BaseFromTextDecoder();
  return cached;
}

/** 0208 の 89 区（ポインタ 8272）以降は 0212 より後回しにする（encoding.js は両方にある字を 0212 で出す） */
const ROW89 = 8272;

/** EUC-JP / JIS のエンコード表を導出する: 0208 の 1〜88 区 → 0212 → 0208 の 89〜94 区 */
export function deriveEucjpEncode(decode0208: Uint16Array, decode0212: Uint16Array): Uint16Array {
  const t = new Uint16Array(65536);
  deriveEncode(decode0208.subarray(0, ROW89), 0, t);
  deriveEncode(decode0212, 0x4000, t);
  deriveEncode(decode0208.subarray(ROW89), 0, t, ROW89);
  return t;
}
