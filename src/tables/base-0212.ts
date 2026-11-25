import { decodeBaseTable } from './base';
import { pointerToEuc } from './pointer';
import { getInstalledTables } from './registry';

/** 0212 ポインタの数（94 × 94） */
const JIS0212_SIZE = 8836;

export function buildJis0212BaseFromTextDecoder(): Uint16Array | null {
  return decodeBaseTable('euc-jp', JIS0212_SIZE, 3, (q, bytes, offset) => {
    const [b1, b2] = pointerToEuc(q);
    bytes[offset] = 0x8f;
    bytes[offset + 1] = b1;
    bytes[offset + 2] = b2;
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
