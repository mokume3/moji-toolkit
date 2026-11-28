import { assertString, convertedToString } from '../_internal/bytes';

/**
 * 半角英数記号を全角にする。
 *
 * 対象は U+0021〜U+007E。
 *
 * @param str - 変換する文字列
 * @returns 変換後の文字列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * toZenkakuCase('Abc1!'); // 'Ａｂｃ１！'
 */
export function toZenkakuCase(str: string): string {
  assertString(str);
  const len = str.length;
  const out = new Uint16Array(len);
  for (let i = 0; i < len; i++) {
    const c = str.charCodeAt(i);
    out[i] = c >= 0x21 && c <= 0x7e ? c + 0xfee0 : c;
  }
  return convertedToString(str, out, len);
}
