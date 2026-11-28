import { assertString } from '../_internal/bytes';

/**
 * 全角スペースを半角スペースにする。
 *
 * 対象は U+3000。
 *
 * @param str - 変換する文字列
 * @returns 変換後の文字列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * toHankakuSpace('あ\u3000い'); // 'あ い'
 */
export function toHankakuSpace(str: string): string {
  assertString(str);
  return str.replace(/\u3000/g, ' ');
}
