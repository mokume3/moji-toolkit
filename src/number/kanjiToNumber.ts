import { assertString } from '../_internal/bytes';

/**
 * 1 文字を値に引く。数字は 0〜9、小さい単位は 10・100・1000、
 * 大きい単位は 10^4・10^8・10^12、ほかの文字は -1 を返す。
 * 数字と単位は値の範囲が重ならないので、1 つの数で区別できる。
 */
function charValue(c: number): number {
  if (c >= 0x30 && c <= 0x39) return c - 0x30; // 0-9
  if (c >= 0xff10 && c <= 0xff19) return c - 0xff10; // ０-９
  switch (c) {
    case 0x3007: // 〇
    case 0x96f6: // 零
      return 0;
    case 0x4e00: // 一
    case 0x58f1: // 壱
    case 0x58f9: // 壹
      return 1;
    case 0x4e8c: // 二
    case 0x5f10: // 弐
    case 0x8cb3: // 貳
      return 2;
    case 0x4e09: // 三
    case 0x53c2: // 参
    case 0x53c3: // 參
      return 3;
    case 0x56db: // 四
    case 0x8086: // 肆
      return 4;
    case 0x4e94: // 五
    case 0x4f0d: // 伍
      return 5;
    case 0x516d: // 六
    case 0x9678: // 陸
      return 6;
    case 0x4e03: // 七
    case 0x6f06: // 漆
    case 0x67d2: // 柒
      return 7;
    case 0x516b: // 八
    case 0x634c: // 捌
      return 8;
    case 0x4e5d: // 九
    case 0x7396: // 玖
      return 9;
    case 0x5341: // 十
    case 0x62fe: // 拾
      return 10;
    case 0x767e: // 百
    case 0x4f70: // 佰
    case 0x964c: // 陌
      return 100;
    case 0x5343: // 千
    case 0x4edf: // 仟
    case 0x9621: // 阡
      return 1000;
    case 0x4e07: // 万
    case 0x842c: // 萬
      return 1e4;
    case 0x5104: // 億
      return 1e8;
    case 0x5146: // 兆
      return 1e12;
    default:
      return -1;
  }
}

/**
 * 漢数字（算用数字・全角数字・大字との混ぜ書きも可）を数値にする。
 *
 * 読めない書き方、空文字列、`Number.MAX_SAFE_INTEGER` を超える値は `NaN` を返す。
 * 単位の並び（「千二百三十四」）と数字の並び（「二〇二四」）のどちらも読める。
 *
 * @param str - 読む文字列
 * @returns 数値。読めないときは `NaN`
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * kanjiToNumber('千二百三十四'); // 1234
 * kanjiToNumber('二〇二四'); // 2024
 * kanjiToNumber('1万2千'); // 12000
 * kanjiToNumber('壱萬弐阡'); // 12000
 * kanjiToNumber('十百'); // NaN
 */
export function kanjiToNumber(str: string): number {
  assertString(str);
  const len = str.length;
  const max = Number.MAX_SAFE_INTEGER;
  if (len === 0) return Number.NaN;

  let total = 0; // 確定した節までの合計
  let lastBig = Infinity; // 直前の大きい単位。これより小さい単位だけ置ける
  // 現在の節の状態
  let section = 0; // 小さい単位で確定した値
  let lastSmall = 10000; // 直前の小さい単位
  let sawSmall = false;
  let runCount = 0; // 末尾の数字の並びの長さ
  let runValue = 0; // その並びを位取りで読んだ値
  let lastDigit = 0;

  // i === len は文字列の終わり。最後の節を確定するための番兵として扱う
  for (let i = 0; i <= len; i++) {
    const v = i < len ? charValue(str.charCodeAt(i)) : -2;
    if (v === -1) return Number.NaN;
    if (v >= 0 && v < 10) {
      runCount++;
      lastDigit = v;
      runValue = runValue * 10 + v;
      if (runValue > max) return Number.NaN;
      continue;
    }
    if (v >= 10 && v < 1e4) {
      // 小さい単位。前の数字は 0 でない 1 つだけ置ける（なければ 1）
      if (v >= lastSmall || runCount > 1 || (runCount === 1 && lastDigit === 0)) return Number.NaN;
      section += (runCount === 0 ? 1 : lastDigit) * v;
      lastSmall = v;
      sawSmall = true;
      runCount = 0;
      runValue = 0;
      continue;
    }
    // 大きい単位か終端。ここで節を確定する
    const final = v === -2;
    const sawBig = lastBig !== Infinity;
    let value: number;
    if (sawSmall) {
      // 最後の単位のあとに置ける数字は 1 つだけ
      if (runCount > 1) return Number.NaN;
      value = section + (runCount === 1 ? lastDigit : 0);
    } else {
      // 大きい単位を含む文字列では数字の並びは 4 桁まで
      if (runCount > 4 && (!final || sawBig)) return Number.NaN;
      value = runValue;
    }
    if (final) {
      // 大きい単位のない文字列は節が空であってはいけない
      if (!sawBig && !sawSmall && runCount === 0) return Number.NaN;
      total += value;
    } else {
      // 大きい単位は大きい順で、前の節は省略できず 0 でもいけない
      if (v >= lastBig || value === 0) return Number.NaN;
      total += value * v;
      lastBig = v;
    }
    if (total > max) return Number.NaN;
    section = 0;
    lastSmall = 10000;
    sawSmall = false;
    runCount = 0;
    runValue = 0;
  }
  return total;
}
