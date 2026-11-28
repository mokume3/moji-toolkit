import type { KanaCharsetOptions } from '../../types';

/**
 * `options.allow` を検査して、含まれるコードポイントの Set にする。`allow` がない・空なら undefined
 * （`allow` を渡さない呼び出しでは Set を作らない）。文字列でも undefined でもなければ TypeError
 */
export function allowSet(options: KanaCharsetOptions | undefined): ReadonlySet<number> | undefined {
  const allow = options?.allow;
  if (allow === undefined) return undefined;
  if (typeof allow !== 'string') {
    throw new TypeError('moji-toolkit: allow must be a string of characters to accept.');
  }
  if (allow.length === 0) return undefined;
  const set = new Set<number>();
  for (let i = 0; i < allow.length; i++) {
    const cp = codePointAt(allow, i);
    set.add(cp);
    if (cp > 0xffff) i++;
  }
  return set;
}

/**
 * `str` の添字 `i` から始まる 1 文字が `allow` に含まれれば、その文字の単位数（サロゲートペアは 2）を返す。
 * 含まれなければ 0。孤立サロゲートは 1 単位の文字として扱う
 */
export function allowedAt(str: string, i: number, allow: ReadonlySet<number> | undefined): number {
  if (allow === undefined) return 0;
  const cp = codePointAt(str, i);
  if (!allow.has(cp)) return 0;
  return cp > 0xffff ? 2 : 1;
}

/** 添字 `i` のコードポイント。上位サロゲートに下位サロゲートが続けば補助面の値、それ以外は単位の値 */
function codePointAt(str: string, i: number): number {
  const c = str.charCodeAt(i);
  if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
    const d = str.charCodeAt(i + 1);
    if (d >= 0xdc00 && d <= 0xdfff) return ((c - 0xd800) << 10) + (d - 0xdc00) + 0x10000;
  }
  return c;
}
