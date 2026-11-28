import { describe, expect, test } from 'vitest';
import { toHankakuCase } from '../src/kana/toHankakuCase';
import { toHankanaCase } from '../src/kana/toHankanaCase';
import { toHiraganaCase } from '../src/kana/toHiraganaCase';
import { toKatakanaCase } from '../src/kana/toKatakanaCase';
import { toZenkakuCase } from '../src/kana/toZenkakuCase';
import { toZenkanaCase } from '../src/kana/toZenkanaCase';
import { E } from './helpers/oracle';

// かな変換は、入力が孤立サロゲートを含まず長いときだけ UTF-16LE の TextDecoder で文字列にする
// （_internal/bytes.ts の convertedToString）。経路が切り替わる入力で encoding.js と一致するかを確かめる
const fns = {
  toHankakuCase,
  toZenkakuCase,
  toHiraganaCase,
  toKatakanaCase,
  toHankanaCase,
  toZenkanaCase,
};
const oracle = E as unknown as Record<string, (s: string) => string>;

// 変換の対象（全角・半角・かな・濁点）を混ぜた、速い経路を使う長さを超える文字列
const body = 'ｶﾞｷﾞバパヴ ！Ａaあわ゛ヷ'.repeat(200);

const inputs: [string, string][] = [
  ['サロゲートペアと先頭・途中の U+FEFF', '﻿' + body + '🍣𠮷﻿' + body],
  ['先頭の孤立した上位サロゲート', '\uD800' + body],
  ['途中の孤立した下位サロゲート', body + '\uDC00' + body],
  ['末尾の孤立した上位サロゲート', body + '\uD83C'],
  ['逆順のペア', body + '\uDC00\uD800' + body],
  ['濁点の直前の孤立サロゲート', body + '\uD800ﾞ\uDC00' + body],
  ['短い入力の孤立サロゲート', 'ｶﾞ\uD800あ'],
];

describe.each(Object.entries(fns))('%s はサロゲートを含む入力で一致', (name, fn) => {
  test.each(inputs)('%s', (_, s) => {
    expect(fn(s)).toBe(oracle[name](s));
  });
});

test('String.prototype.isWellFormed がなくても一致する', () => {
  const proto = String.prototype as { isWellFormed?: unknown };
  const original = proto.isWellFormed;
  proto.isWellFormed = undefined;
  try {
    for (const [name, fn] of Object.entries(fns)) {
      expect(fn(inputs[0][1])).toBe(oracle[name](inputs[0][1]));
    }
  } finally {
    proto.isWellFormed = original;
  }
});
