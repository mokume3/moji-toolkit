import { assertString } from '../_internal/bytes';
import type { JisCharsetOptions } from '../types';
import { addToBitset, matchesAll } from '../_internal/charset/bitset';
import { JISX0213_ONLY, JISX0213_SEQUENCES } from '../_internal/charset/generated/jis-charsets';
import { jisx0208Bitset } from './jisx0208';
import { unpackCodePoints } from '../_internal/charset/pack';

interface Jisx0213Sets {
  bits: Uint8Array;
  astral: ReadonlySet<number>;
  sequences: ReadonlySet<string>;
}

let cache: Jisx0213Sets | undefined;

/** JIS X 0213 の文字の表。JIS X 0208 の表の写しに足して作り、初回に作ってキャッシュする */
function jisx0213Sets(): Jisx0213Sets {
  if (cache === undefined) {
    const bits = jisx0208Bitset().slice();
    const astral = new Set<number>();
    for (const cp of unpackCodePoints(JISX0213_ONLY)) {
      if (cp > 0xffff) astral.add(cp);
      else addToBitset(bits, cp);
    }
    cache = { bits, astral, sequences: new Set(JISX0213_SEQUENCES) };
  }
  return cache;
}

/** すべての文字が JIS X 0213 に含まれるか。ASCII の範囲の形は `asciiForms` が真のときだけ含む */
export function isJisx0213(str: string, options?: JisCharsetOptions): boolean {
  assertString(str);
  const { bits, astral, sequences } = jisx0213Sets();
  return matchesAll(str, bits, !!(options && options.asciiForms), { astral, sequences });
}
