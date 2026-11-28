import { allBmpString, E } from './oracle';

type KanaFn = (s: string) => string;
/** fn の結果と encoding.js の結果（文字列、または文字列の配列） */
interface Comparison {
  actual: string | string[];
  expected: string | string[];
}

const oracle = E as unknown as Record<string, KanaFn>;

/** 全 BMP 文字列を fn と encoding.js に通した結果を返す */
export function runOnAllBmp(name: string, fn: KanaFn): Comparison {
  const s = allBmpString();
  return { actual: fn(s), expected: oracle[name](s) };
}

/** 濁点・半濁点の連続と末尾の入力を fn と encoding.js に通した結果を返す */
export function runOnSonantEdges(name: string, fn: KanaFn): Comparison {
  const cases = [
    'ｶﾞｷﾞﾊﾟ',
    'ﾞﾟ',
    'ｶ',
    'ｳﾞ',
    'がぱゔ',
    'ヷヺ',
    'わ゛を゛ゐ゛ゑ゛わ゛',
    'ワ゛ヰヱヲ',
    'ｦﾞｳﾞﾜﾞﾊﾟﾊ',
    '\u3000 ',
    '',
  ];
  return { actual: cases.map(fn), expected: cases.map(oracle[name]) };
}

/** 8192 単位を超える長い入力を fn と encoding.js に通した結果を返す */
export function runOnLongInput(name: string, fn: KanaFn): Comparison {
  const s = 'ｶﾞｷﾞバパヴ ！Ａあわ゛'.repeat(5000);
  return { actual: fn(s), expected: oracle[name](s) };
}
