import { jisDecodeTable } from '../tables/views';
import { allowedAt } from './allow';
import { addToBitset, createBmpBitset } from './bitset';

let level1: Uint8Array | undefined;
let level2: Uint8Array | undefined;

/** JIS X 0208 の第 1 水準の漢字（16〜47 区）の表。初回に作ってキャッシュする */
export function jisLevel1Bitset(): Uint8Array {
  level1 ??= rowsBitset(16, 47);
  return level1;
}

/** JIS X 0208 の第 2 水準の漢字（48〜84 区）の表。第 1 水準は含まない。初回に作ってキャッシュする */
export function jisLevel2Bitset(): Uint8Array {
  level2 ??= rowsBitset(48, 84);
  return level2;
}

/**
 * 区 `first`〜`last` の文字の表。漢字の区には CP932 と規格書側とで Unicode の当て方が違う字がないので、
 * `jisx0208Bitset` と違って別の形（`JISX0208_EXTRA`）を足さなくてよい
 */
function rowsBitset(first: number, last: number): Uint8Array {
  const table = jisDecodeTable();
  const bits = createBmpBitset();
  for (let k = (first - 1) * 94, end = last * 94; k < end; k++) {
    // 47 区と 84 区の後ろは空き（0）
    if (table[k] !== 0) addToBitset(bits, table[k]);
  }
  return bits;
}

/**
 * 文字列のすべての文字が、`a` か `b` の表に含まれるか、`allow` の文字か。
 * 表は漢字だけ（BMP の U+0080 以上）なので、サロゲートと ASCII は表を引いても外れ、`allow` だけで決まる
 */
export function matchesKanjiLevels(
  str: string,
  a: Uint8Array,
  b: Uint8Array | undefined,
  allow: ReadonlySet<number> | undefined,
): boolean {
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    const byte = c >> 3;
    const bit = 1 << (c & 7);
    if ((a[byte] & bit) !== 0 || (b !== undefined && (b[byte] & bit) !== 0)) continue;
    const n = allowedAt(str, i, allow);
    if (n === 0) return false;
    i += n - 1;
  }
  return true;
}
