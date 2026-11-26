import { expect, test } from 'vitest';
import {
  toHankakuCase,
  toZenkakuCase,
  toHiraganaCase,
  toKatakanaCase,
  toHankanaCase,
  toZenkanaCase,
  toHankakuSpace,
  toZenkakuSpace,
} from '../src/index';
import { allBmpString, E } from './helpers/oracle';

const fns: Record<string, (s: string) => string> = {
  toHankakuCase,
  toZenkakuCase,
  toHiraganaCase,
  toKatakanaCase,
  toHankanaCase,
  toZenkanaCase,
  toHankakuSpace,
  toZenkakuSpace,
};
const oracle = E as unknown as Record<string, (s: string) => string>;

test.each(Object.keys(fns))('%s は全 BMP 文字列で一致', (name) => {
  const s = allBmpString();
  expect(fns[name](s)).toBe(oracle[name](s));
});

test.each(Object.keys(fns))('%s は濁点・半濁点の連続と末尾で一致', (name) => {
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
    '　 ',
    '',
  ];
  for (const s of cases) expect(fns[name](s)).toBe(oracle[name](s));
});

test.each(Object.keys(fns))('%s は 8192 単位を超える長い入力で一致', (name) => {
  const s = 'ｶﾞｷﾞバパヴ ！Ａあわ゛'.repeat(5000);
  expect(fns[name](s)).toBe(oracle[name](s));
});
