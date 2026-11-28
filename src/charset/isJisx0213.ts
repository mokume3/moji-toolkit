import { assertString } from '../_internal/bytes';
import { addToBitset, matchesAll } from '../_internal/charset/bitset';
import { JISX0213_ONLY, JISX0213_SEQUENCES } from '../_internal/charset/generated/jis-charsets';
import { jisx0208Bitset } from '../_internal/charset/jisx0208';
import { unpackCodePoints } from '../_internal/charset/pack';
import type { JisCharsetOptions } from '../types';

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

/**
 * すべての文字が JIS X 0213 に含まれるか。
 *
 * ASCII の範囲の形は `asciiForms` が真のときだけ含む。サロゲートペアと、合成用の 2 単位目を持つ並び（か゚ など）も扱う。
 *
 * @param str - 調べる文字列
 * @param options - オプション
 * @param options.asciiForms - `true` のとき、ASCII の範囲の形（`'` など）も含める
 * @returns すべての文字が JIS X 0213 に含まれれば `true`（空文字列も `true`）
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * isJisx0213('𠮟'); // true
 * isJisx0213('髙'); // false
 * isJisx0213("'", { asciiForms: true }); // true
 */
export function isJisx0213(str: string, options?: JisCharsetOptions): boolean {
  assertString(str);
  const { bits, astral, sequences } = jisx0213Sets();
  return matchesAll(str, bits, !!(options && options.asciiForms), { astral, sequences });
}
