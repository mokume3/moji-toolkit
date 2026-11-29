import type { NumberToKanjiOptions } from '../types';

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
 * 数値（0 以上の整数）を漢数字にする。
 *
 * 戻り値は `kanjiToNumber` で同じ数に戻る。`-0` は 0 として扱う。
 *
 * @param n - 変える数。0 以上 `Number.MAX_SAFE_INTEGER` 以下の整数
 * @param options - オプション
 * @param options.style - 書き方。`'unit'`（単位を使う。既定）・`'positional'`（数字を並べる）・`'daiji'`（大字）
 * @returns 漢数字の文字列
 * @throws {TypeError} `n` が数値でないとき、`options.style` が上の 3 つ以外のとき
 * @throws {RangeError} `n` が負の数・整数でない数・`NaN`・`Number.MAX_SAFE_INTEGER` を超える数のとき
 *
 * @example
 * numberToKanji(1234); // '千二百三十四'
 * numberToKanji(2024, { style: 'positional' }); // '二〇二四'
 * numberToKanji(12000, { style: 'daiji' }); // '壱萬弐阡'
 */
export function numberToKanji(n: number, options?: NumberToKanjiOptions): string {
  if (typeof n !== 'number') {
    throw new TypeError(
      'moji-toolkit: expected a number but got ' + (n === null ? 'null' : typeof n) + '.',
    );
  }
  const style = options?.style ?? 'unit';
  if (style !== 'unit' && style !== 'positional' && style !== 'daiji') {
    throw new TypeError('moji-toolkit: style must be "unit", "positional" or "daiji".');
  }
  if (!Number.isInteger(n) || n < 0 || n > Number.MAX_SAFE_INTEGER) {
    throw new RangeError(
      'moji-toolkit: expected an integer from 0 to Number.MAX_SAFE_INTEGER but got ' +
        String(n) +
        '.',
    );
  }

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
