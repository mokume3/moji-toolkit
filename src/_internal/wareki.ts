export interface Era {
  /** 漢字 2 文字の名前 */
  name: string;
  /** 1 文字の元号（㍾ など）の文字コード */
  symbol: number;
  /** 略字の大文字の文字コード */
  letter: number;
  /** 始まりの日（西暦） */
  year: number;
  month: number;
  day: number;
}

/**
 * 元号の表（古い順）。明治の始まりは、年の計算では 1868 年を元年とするため 1868-01-01 とする。
 * 元号が変わる日は新しい元号に入れる。
 */
export const ERAS: readonly Era[] = [
  { name: '明治', symbol: 0x337e, letter: 0x4d, year: 1868, month: 1, day: 1 },
  { name: '大正', symbol: 0x337d, letter: 0x54, year: 1912, month: 7, day: 30 },
  { name: '昭和', symbol: 0x337c, letter: 0x53, year: 1926, month: 12, day: 25 },
  { name: '平成', symbol: 0x337b, letter: 0x48, year: 1989, month: 1, day: 8 },
  { name: '令和', symbol: 0x32ff, letter: 0x52, year: 2019, month: 5, day: 1 },
];

/** グレゴリオ暦での月の日数 */
export function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
  }
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

/**
 * その日を含む元号の `ERAS` の添字。明治の始まり（1868-01-01）より前の日は渡さない
 * （`toWareki` が先に `RangeError` にする）ので、大正より前はすべて明治（0）とする
 */
export function eraAt(year: number, month: number, day: number): number {
  const key = (year * 100 + month) * 100 + day;
  let i = ERAS.length - 1;
  while (i > 0) {
    const e = ERAS[i];
    if (key >= (e.year * 100 + e.month) * 100 + e.day) break;
    i--;
  }
  return i;
}
