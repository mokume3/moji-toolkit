/**
 * 1 文字を値に引く。数字は 0〜9、小さい単位は 10・100・1000、
 * 大きい単位は 10^4・10^8・10^12、ほかの文字は -1 を返す。
 * 数字と単位は値の範囲が重ならないので、1 つの数で区別できる。
 */
export function charValue(c: number): number {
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
 * `str` の `start` から `end` の手前までを漢数字として読む。
 * 読めない書き方・空の範囲・`Number.MAX_SAFE_INTEGER` を超える値は `NaN` を返す。
 * 引数の検査は呼び出し側で済ませておく。
 */
export function parseKanjiNumber(str: string, start: number, end: number): number {
  const max = Number.MAX_SAFE_INTEGER;
  if (start >= end) return Number.NaN;

  let total = 0; // 確定した節までの合計
  let lastBig = Infinity; // 直前の大きい単位。これより小さい単位だけ置ける
  // 現在の節の状態
  let section = 0; // 小さい単位で確定した値
  let lastSmall = 10000; // 直前の小さい単位
  let sawSmall = false;
  let runCount = 0; // 末尾の数字の並びの長さ
  let runValue = 0; // その並びを位取りで読んだ値
  let lastDigit = 0;

  // i === end は読む範囲の終わり。最後の節を確定するための番兵として扱う
  for (let i = start; i <= end; i++) {
    const v = i < end ? charValue(str.charCodeAt(i)) : -2;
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

const NUMERALS = '〇一二三四五六七八九';
const DAIJI_NUMERALS = '零壱弐参肆伍陸漆捌玖';

/** 小さい単位（十・百・千）。添字は桁（1: 十、2: 百、3: 千） */
const UNITS = ['', '十', '百', '千'];
const DAIJI_UNITS = ['', '拾', '佰', '阡'];

/** 大きい単位。添字は 1 万を単位にした桁（1: 万、2: 億、3: 兆） */
const BIG_UNITS = ['', '万', '億', '兆'];
const DAIJI_BIG_UNITS = ['', '萬', '億', '兆'];

/**
 * 1 万未満の節（1〜9999）を単位で書く。
 * `omitOne` が真なら、十・百・千の前の 1 を書かない。
 */
function sectionToKanji(sec: number, numerals: string, units: string[], omitOne: boolean): string {
  let out = '';
  for (let pos = 3; pos >= 0; pos--) {
    const d = Math.floor(sec / 10 ** pos) % 10;
    if (d === 0) continue;
    if (pos > 0 && d === 1 && omitOne) out += units[pos];
    else out += numerals.charAt(d) + units[pos];
  }
  return out;
}

/**
 * 0 以上の安全な整数を漢数字で書く。
 * 引数の検査は呼び出し側で済ませておく。
 */
export function formatKanjiNumber(n: number, style: 'unit' | 'positional' | 'daiji'): string {
  if (style === 'positional') {
    const digits = String(n);
    let out = '';
    for (let i = 0; i < digits.length; i++) out += NUMERALS.charAt(digits.charCodeAt(i) - 0x30);
    return out;
  }

  const daiji = style === 'daiji';
  if (n === 0) return daiji ? '零' : '〇';
  const numerals = daiji ? DAIJI_NUMERALS : NUMERALS;
  const units = daiji ? DAIJI_UNITS : UNITS;
  const bigUnits = daiji ? DAIJI_BIG_UNITS : BIG_UNITS;
  let out = '';
  for (let big = 3; big >= 0; big--) {
    const sec = Math.floor(n / 10000 ** big) % 10000;
    if (sec === 0) continue;
    out += sectionToKanji(sec, numerals, units, !daiji) + bigUnits[big];
  }
  return out;
}
