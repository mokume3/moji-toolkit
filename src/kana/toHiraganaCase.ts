import { assertString, convertedToString } from '../_internal/bytes';

/**
 * 全角カタカナを全角ひらがなにする。
 *
 * 「ヷヸヹヺ」は「わ゛ゐ゛ゑ゛を゛」の 2 単位になる。
 *
 * @param str - 変換する文字列
 * @returns 変換後の文字列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * toHiraganaCase('アイウヴ'); // 'あいうゔ'
 */
export function toHiraganaCase(str: string): string {
  assertString(str);
  const len = str.length;
  // 「ワ゛」等は 2 単位になるが、まれなので len から始め、出てきたときに広げる
  let out = new Uint16Array(len);
  let n = 0;
  for (let i = 0; i < len; i++) {
    const c = str.charCodeAt(i);
    const d = c - 0x30a1;
    // d が 0x56〜0x59 か。符号なしにして 1 回の比較で調べる（漢字などで外れる分岐を増やさない）
    if ((d - 0x56) >>> 0 < 4) {
      // ヷヸヹヺ -> わ゛ゐ゛ゑ゛を゛。残りの入力がすべてこの字でも足りるだけ広げる
      if (out.length - n < (len - i) * 2) {
        const wider = new Uint16Array(n + (len - i) * 2);
        wider.set(out.subarray(0, n));
        out = wider;
      }
      out[n++] = d - 0x56 + 0x308f;
      out[n++] = 0x309b;
      continue;
    }
    // ァ〜ヶ（d が 0〜0x55）なら 0x60 を引く。(d | (0x55 - d)) >> 31 は範囲外で -1、範囲内で 0。
    // 漢字・かな・英字が混ざる文では「範囲内か」の分岐の予測が外れやすいので、分岐せずに書く
    out[n++] = c - (0x60 & ~((d | (0x55 - d)) >> 31));
  }
  return convertedToString(str, out, n);
}
