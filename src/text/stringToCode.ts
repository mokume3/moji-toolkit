import { assertString } from '../_internal/bytes';

/**
 * 文字列を UTF-16 コード単位の配列にする。
 *
 * @param str - 文字列
 * @returns UTF-16 コード単位の配列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * stringToCode('あい'); // [0x3042, 0x3044]
 */
export function stringToCode(str: string): number[] {
  assertString(str);
  const n = str.length;
  // oxlint-disable-next-line unicorn/no-new-array -- 長さを先に確保して速くする
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = str.charCodeAt(i);
  return out;
}
