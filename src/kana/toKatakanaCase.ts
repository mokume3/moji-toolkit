import { assertString, convertedToString } from '../_internal/bytes';

/**
 * 全角ひらがなを全角カタカナにする。
 *
 * 「わ゛ゐ゛ゑ゛を゛」は「ヷヸヹヺ」に結合する。
 *
 * @param str - 変換する文字列
 * @returns 変換後の文字列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * toKatakanaCase('あいう'); // 'アイウ'
 */
export function toKatakanaCase(str: string): string {
  assertString(str);
  const len = str.length;
  const out = new Uint16Array(len);
  let n = 0;
  for (let i = 0; i < len; i++) {
    const c = str.charCodeAt(i);
    // c が わゐゑを（U+308F〜U+3092）か。符号なしにして 1 回の比較で調べる（漢字などで外れる分岐を増やさない）。
    // 末尾の次の charCodeAt は NaN なので、゛ との比較で外れる
    if ((c - 0x308f) >>> 0 < 4 && str.charCodeAt(i + 1) === 0x309b) {
      out[n++] = c - 0x308f + 0x30f7; // わ゛ゐ゛ゑ゛を゛ -> ヷヸヹヺ
      i++;
      continue;
    }
    // ぁ〜ゖ（d が 0〜0x55）なら 0x60 を足す。(d | (0x55 - d)) >> 31 は範囲外で -1、範囲内で 0。
    // 漢字・かな・英字が混ざる文では「範囲内か」の分岐の予測が外れやすいので、分岐せずに書く
    const d = c - 0x3041;
    out[n++] = c + (0x60 & ~((d | (0x55 - d)) >> 31));
  }
  return convertedToString(str, out, n);
}
