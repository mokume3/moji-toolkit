import { assertString, unitsToString } from '../_internal/bytes';

/** 文字コード（UTF-16 コード単位）の配列を文字列にする */
export function codeToString(code: ArrayLike<number>): string {
  const n = code.length;
  if (!n) return '';
  return unitsToString(Uint16Array.from(code), n);
}

/** 文字列を UTF-16 コード単位の配列にする */
export function stringToCode(str: string): number[] {
  assertString(str);
  const n = str.length;
  // oxlint-disable-next-line unicorn/no-new-array -- 長さを先に確保して速くする
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = str.charCodeAt(i);
  return out;
}
