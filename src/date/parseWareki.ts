import { assertString } from '../_internal/bytes';
import { charValue, parseKanjiNumber } from '../_internal/kanji-number';
import { daysInMonth, ERAS } from '../_internal/wareki';
import type { WarekiDate } from '../types';

/** 空白（U+0020・U+3000）を読み飛ばして次の位置を返す */
function skipSpaces(str: string, i: number): number {
  while (i < str.length) {
    const c = str.charCodeAt(i);
    if (c !== 0x20 && c !== 0x3000) break;
    i++;
  }
  return i;
}

/** 区切り（`.`・`/`・`-` とその全角）か */
function isSeparator(c: number): boolean {
  return c === 0x2e || c === 0x2f || c === 0x2d || c === 0xff0e || c === 0xff0f || c === 0xff0d;
}

/** 略字の文字コードを半角の大文字にそろえる。英字でなければ -1 */
function normalizeLetter(c: number): number {
  if (c >= 0x41 && c <= 0x5a) return c;
  if (c >= 0x61 && c <= 0x7a) return c - 0x20;
  if (c >= 0xff21 && c <= 0xff3a) return c - 0xff21 + 0x41;
  if (c >= 0xff41 && c <= 0xff5a) return c - 0xff41 + 0x41;
  return -1;
}

/** 元号を読む。見つかれば `ERAS` の添字を返し、`end[0]` に次の位置を入れる。なければ -1 */
function readEra(str: string, i: number, end: number[]): number {
  if (i >= str.length) return -1;
  const c = str.charCodeAt(i);
  const letter = normalizeLetter(c);
  for (let k = 0; k < ERAS.length; k++) {
    const e = ERAS[k];
    if (c === e.symbol || (letter !== -1 && letter === e.letter)) {
      end[0] = i + 1;
      return k;
    }
    if (c === e.name.charCodeAt(0) && str.charCodeAt(i + 1) === e.name.charCodeAt(1)) {
      end[0] = i + 2;
      return k;
    }
  }
  return -1;
}

/** `i` から続く数を読む。読めなければ `NaN`。次の位置を `end[0]` に入れる */
function readNumber(str: string, i: number, end: number[]): number {
  let j = i;
  while (j < str.length && charValue(str.charCodeAt(j)) >= 0) j++;
  end[0] = j;
  return parseKanjiNumber(str, i, j);
}

/**
 * 和暦で書かれた日付を西暦の年月日にする。
 *
 * 「令和6年11月29日」「R6.11.29」「平成元年」「令和六年十一月」などを読む。
 * 元号が始まる前の日付、明治 5 年以前の月日、ない日付、読めない書き方は `null` を返す。
 * 元号が終わった後の年は延ばして読む（「平成32年」は 2020 年）。
 *
 * @param str - 読む文字列
 * @returns 西暦の年月日。書かれていない月・日は `undefined`。読めないときは `null`
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * parseWareki('令和6年11月29日'); // { year: 2024, month: 11, day: 29 }
 * parseWareki('R6.11.29'); // { year: 2024, month: 11, day: 29 }
 * parseWareki('平成元年'); // { year: 1989, month: undefined, day: undefined }
 * parseWareki('令和六年十一月'); // { year: 2024, month: 11, day: undefined }
 * parseWareki('平成元年1月7日'); // null
 */
export function parseWareki(str: string): WarekiDate | null {
  assertString(str);
  const end = [0];
  let i = skipSpaces(str, 0);

  const eraIndex = readEra(str, i, end);
  if (eraIndex === -1) return null;
  const era = ERAS[eraIndex];
  i = skipSpaces(str, end[0]);

  // 年。「元」は年にだけ書ける
  let y: number;
  if (str.charCodeAt(i) === 0x5143) {
    y = 1;
    i++;
  } else {
    y = readNumber(str, i, end);
    i = end[0];
  }
  if (!(y >= 1)) return null;
  const year = era.year + y - 1;
  if (year > 9999) return null;
  i = skipSpaces(str, i);

  const head = str.charCodeAt(i); // 範囲外は NaN になり、どちらにも合わない
  let sep = 0; // 区切りの形のときの区切りの文字
  if (head === 0x5e74) {
    // 年
    i = skipSpaces(str, i + 1);
    if (i === str.length) return { year, month: undefined, day: undefined };
  } else if (isSeparator(head)) {
    sep = head;
    i = skipSpaces(str, i + 1);
  } else {
    return null;
  }

  const month = readNumber(str, i, end);
  i = skipSpaces(str, end[0]);
  if (!(month >= 1 && month <= 12)) return null;

  let day: number | undefined;
  if (i === str.length) {
    // 年月日の形は「月」で閉じる必要がある
    if (sep === 0) return null;
  } else {
    const next = str.charCodeAt(i);
    if (sep === 0 ? next !== 0x6708 : next !== sep) return null; // 月
    i = skipSpaces(str, i + 1);
    if (i < str.length) {
      day = readNumber(str, i, end);
      i = skipSpaces(str, end[0]);
      // 年月日の形は「日」で閉じ、区切りの形はそのまま終わる
      if (sep === 0) {
        if (str.charCodeAt(i) !== 0x65e5) return null;
        i = skipSpaces(str, i + 1);
      }
      if (i !== str.length) return null;
      if (!(day >= 1 && day <= daysInMonth(year, month))) return null;
    } else if (sep !== 0) {
      return null; // 「R6.11.」のように区切りで終わるもの
    }
  }

  // 元号が始まる前は読まない。月だけなら、その月の終わりで比べる
  const key = (year * 100 + month) * 100 + (day === undefined ? daysInMonth(year, month) : day);
  if (key < (era.year * 100 + era.month) * 100 + era.day) return null;
  // 明治 5 年以前の月日は旧暦
  if (year < 1873) return null;
  return { year, month, day };
}
