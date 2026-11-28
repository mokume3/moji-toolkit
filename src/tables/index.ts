import { JIS0208_BASE_DATA, JIS0212_BASE_DATA } from '../_internal/tables/generated/base-data';
import { setInstalledTables, getInstalledTables } from '../_internal/tables/registry';

/** 同梱データ（scripts/gen-tables.ts が出力する差分トークン列）を基底表に展開する */
function decodeBase(data: string, size: number): Uint16Array {
  const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
  const table = new Uint16Array(size);
  let pos = 0;
  let prev = 0;
  let i = 0;
  while (i < size) {
    let v = 0;
    let shift = 0;
    for (;;) {
      const c = alphabet.indexOf(data[pos++]);
      v |= (c & 31) << shift;
      if (c < 32) break;
      shift += 5;
    }
    const n = v >>> 2;
    const kind = v & 3;
    if (kind === 2) {
      i += n;
    } else if (kind === 1) {
      for (let k = 0; k < n; k++) table[i++] = ++prev;
    } else {
      prev += (n >>> 1) ^ -(n & 1);
      table[i++] = prev;
    }
  }
  return table;
}

/**
 * 同梱の基底表を登録する。TextDecoder が shift_jis / euc-jp に対応していない環境で、
 * 変換関数を呼ぶ前に一度呼ぶ。2 回目以降は何もしない。
 */
export function installTables(): void {
  if (getInstalledTables()) return;
  setInstalledTables({
    jis0208: decodeBase(JIS0208_BASE_DATA, 11280),
    jis0212: decodeBase(JIS0212_BASE_DATA, 8836),
  });
}
