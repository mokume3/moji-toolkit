import { assertString } from '../_internal/bytes';

/**
 * 半角スペースを全角スペースにする。
 *
 * 対象は U+0020。
 *
 * @param str - 変換する文字列
 * @returns 変換後の文字列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * toZenkakuSpace('あ い'); // 'あ\u3000い'
 */
export function toZenkakuSpace(str: string): string {
  assertString(str);
  return str.replace(/ /g, '\u3000');
}
