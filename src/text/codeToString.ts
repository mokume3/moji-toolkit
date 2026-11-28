import { unitsToString } from '../_internal/bytes';

/**
 * 文字コード（UTF-16 コード単位）の配列を文字列にする。
 *
 * @param code - UTF-16 コード単位の配列
 * @returns 文字列
 *
 * @example
 * codeToString([0x3042, 0x3044]); // 'あい'
 */
export function codeToString(code: ArrayLike<number>): string {
  const n = code.length;
  if (!n) return '';
  return unitsToString(Uint16Array.from(code), n);
}
