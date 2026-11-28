import { jisDecodeTable } from '../tables/views';
import { addToBitset, createBmpBitset } from './bitset';
import { JISX0208_EXTRA } from './generated/jis-charsets';

let cache: Uint8Array | undefined;

/** JIS X 0208 の文字の表（ASCII の範囲の形も含む）。初回に作ってキャッシュする。`isJisx0208` と `isJisx0213` が使う */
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
