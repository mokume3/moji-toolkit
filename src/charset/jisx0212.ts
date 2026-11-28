import { assertString } from '../_internal/bytes';
import { jis0212DecodeTable } from '../_internal/tables/views-0212';
import type { JisCharsetOptions } from '../types';
import { addToBitset, createBmpBitset, matchesAll } from '../_internal/charset/bitset';
import { JISX0212_EXTRA } from '../_internal/charset/generated/jis-charsets';

let cache: Uint8Array | undefined;

/** すべての文字が JIS X 0212 に含まれるか。ASCII の範囲の形は `asciiForms` が真のときだけ含む */
export function isJisx0212(str: string, options?: JisCharsetOptions): boolean {
  assertString(str);
  if (cache === undefined) {
    const table = jis0212DecodeTable();
    const bits = createBmpBitset();
    for (let k = 0; k < table.length; k++) {
      if (table[k] !== 0) addToBitset(bits, table[k]);
    }
    for (const cp of JISX0212_EXTRA) addToBitset(bits, cp);
    cache = bits;
  }
  return matchesAll(str, cache, !!(options && options.asciiForms));
}
