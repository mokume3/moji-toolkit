import { assertString } from '../_internal/bytes';

/**
 * すべての文字が JIS X 0201 に含まれるか。
 *
 * ローマ字（U+0020〜U+007E と ¥・‾）と片仮名（U+FF61〜U+FF9F）だけを含む。制御文字は含まない。
 *
 * @param str - 調べる文字列
 * @returns すべての文字が JIS X 0201 に含まれれば `true`（空文字列も `true`）
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * isJisx0201('ｶﾞｯｺｳ ABC'); // true
 * isJisx0201('ア'); // false
 */
export function isJisx0201(str: string): boolean {
  assertString(str);
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (!((c >= 0x20 && c <= 0x7e) || c === 0xa5 || c === 0x203e || (c >= 0xff61 && c <= 0xff9f))) {
      return false;
    }
  }
  return true;
}
