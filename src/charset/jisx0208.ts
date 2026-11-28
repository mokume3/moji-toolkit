import { assertString } from '../_internal/bytes';
import { jisDecodeTable } from '../_internal/tables/views';
import type { JisCharsetOptions } from '../types';
import { addToBitset, createBmpBitset, matchesAll } from '../_internal/charset/bitset';
import { JISX0208_EXTRA } from '../_internal/charset/generated/jis-charsets';

let cache: Uint8Array | undefined;

/** JIS X 0208 の文字の表（ASCII の範囲の形も含む）。初回に作ってキャッシュする */
export function jisx0208Bitset(): Uint8Array {
  if (cache === undefined) {
    const table = jisDecodeTable();
    const bits = createBmpBitset();
    for (let row = 1; row <= 84; row++) {
      if (row > 8 && row < 16) continue;
      for (let k = (row - 1) * 94, end = k + 94; k < end; k++) {
        if (table[k] !== 0) addToBitset(bits, table[k]);
      }
    }
    for (const cp of JISX0208_EXTRA) addToBitset(bits, cp);
    cache = bits;
  }
  return cache;
}

/** すべての文字が JIS X 0208 に含まれるか。ASCII の範囲の形は `asciiForms` が真のときだけ含む */
export function isJisx0208(str: string, options?: JisCharsetOptions): boolean {
  assertString(str);
  return matchesAll(str, jisx0208Bitset(), !!(options && options.asciiForms));
}
