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
  // 2 バイト文字列から U+3000 を探す組み込みの処理（indexOf・replace）は、ひらがな・カタカナ（U+30xx）の多い
  // 文字列で遅くなる。最初の U+3000 は charCodeAt のループで探し、なければ str をそのまま返す
  const len = str.length;
  let i = 0;
  while (i < len && str.charCodeAt(i) !== 0x3000) i++;
  if (i === len) return str;
  return str.slice(0, i) + str.slice(i).replace(/\u3000/g, ' ');
}
