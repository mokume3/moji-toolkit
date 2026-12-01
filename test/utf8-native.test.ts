import { describe, expect, test } from 'vitest';
import { utf8ToEucjp } from '../src/convert/utf8ToEucjp';
import { utf8ToJis } from '../src/convert/utf8ToJis';
import { utf8ToSjis } from '../src/convert/utf8ToSjis';
import { decodeUtf8 } from '../src/encoding/decodeUtf8';
import { encodeUtf8 } from '../src/encoding/encodeUtf8';
import { oracleOrError, resultMismatch, runOrError } from './helpers/convert';
import { bytesMismatch, oracleDecode, oracleEncode } from './helpers/oracle';

// 長い入力では組み込みの TextDecoder / TextEncoder を使う（_internal/utf8-native.ts）。
// 組み込みが受け付ける列と拒む列の境目で、encoding.js と同じ結果になるかを確かめる。
// 組み込みを使う長さを確実に超えるよう、ASCII で前後を埋める
const pad = 'a'.repeat(300);
const padBytes = new TextEncoder().encode(pad);

function padded(seq: number[], where: 'head' | 'middle' | 'tail'): Uint8Array {
  const parts =
    where === 'head'
      ? [seq, padBytes]
      : where === 'tail'
        ? [padBytes, seq]
        : [padBytes, seq, padBytes];
  return Uint8Array.from(parts.flatMap((p) => Array.from(p)));
}

/** 組み込みの TextDecoder が受け付ける列（正しい UTF-8） */
const acceptedSequences: [string, number[]][] = [
  ['BOM', [0xef, 0xbb, 0xbf]],
  ['U+FFFE', [0xef, 0xbf, 0xbe]],
  ['U+FFFF', [0xef, 0xbf, 0xbf]],
  ['U+10000', [0xf0, 0x90, 0x80, 0x80]],
  ['U+10FFFF', [0xf4, 0x8f, 0xbf, 0xbf]],
  ['NUL と ESC', [0x00, 0x1b]],
  ['U+0080', [0xc2, 0x80]],
  ['U+FF61（半角カナ）', [0xef, 0xbd, 0xa1]],
  ['€（SJIS にない）', [0xe2, 0x82, 0xac]],
];

/** 組み込みの TextDecoder が拒む列（encoding.js は独自の規則で読む） */
const rejectedSequences: [string, number[]][] = [
  ['冗長な 2 バイト', [0xc0, 0x80]],
  ['冗長な 2 バイト（C1）', [0xc1, 0xbf]],
  ['冗長な 3 バイト', [0xe0, 0x80, 0x80]],
  ['冗長な 4 バイト', [0xf0, 0x80, 0x80, 0x80]],
  ['符号化したサロゲート', [0xed, 0xa0, 0x80]],
  ['符号化した下位サロゲート', [0xed, 0xbf, 0xbf]],
  ['U+10FFFF 超', [0xf4, 0x90, 0x80, 0x80]],
  ['単独の継続バイト', [0x80]],
  ['F5', [0xf5, 0x80, 0x80, 0x80]],
  ['FF', [0xff]],
  ['途中で切れた 3 バイト', [0xe3, 0x81]],
];

const cases = [...acceptedSequences, ...rejectedSequences].flatMap(([name, seq]) =>
  (['head', 'middle', 'tail'] as const).map(
    (where) => [`${name}（${where}）`, padded(seq, where)] as const,
  ),
);

describe('decodeUtf8 は組み込みが受け付ける列・拒む列の両方で一致', () => {
  test.each(cases)('%s', (_, b) => {
    expect(decodeUtf8(b)).toBe(oracleDecode(b, 'UTF8'));
  });
});

const converters = [
  ['utf8ToSjis', utf8ToSjis, 'SJIS'],
  ['utf8ToEucjp', utf8ToEucjp, 'EUCJP'],
  ['utf8ToJis', utf8ToJis, 'JIS'],
] as const;
const fallbacks = [undefined, 'html-entity', 'html-entity-hex', 'ignore', 'error'] as const;

describe.each(converters)('%s は組み込みが受け付ける列・拒む列の両方で一致', (_, f, to) => {
  test.each(cases)('%s', (__, b) => {
    for (const fallback of fallbacks) {
      const diff = resultMismatch(
        runOrError(() => f(b, { fallback })),
        oracleOrError(b, 'UTF8', to, { fallback }),
      );
      expect(diff, `fallback: ${String(fallback)}`).toBeNull();
    }
  });
});

describe('encodeUtf8 は孤立サロゲートの有無で経路が変わっても一致', () => {
  const inputs: [string, string][] = [
    ['サロゲートペア', pad + '🍣' + pad],
    ['先頭の孤立した上位サロゲート', '\uD800' + pad],
    ['途中の孤立した下位サロゲート', pad + '\uDC00' + pad],
    ['末尾の孤立した上位サロゲート', pad + '\uD83C'],
    ['逆順のペア', pad + '\uDC00\uD800' + pad],
    ['BOM', '﻿' + pad],
  ];

  test.each(inputs)('%s', (_, s) => {
    expect(bytesMismatch(encodeUtf8(s), oracleEncode(s, 'UTF8'))).toBeNull();
  });
});

test('encodeUtf8 / decodeUtf8 / utf8ToSjis は長い入力でも新しい Uint8Array を返す', () => {
  const s = pad + 'あ';
  const a = encodeUtf8(s);
  const b = encodeUtf8(s);
  expect(a).toBeInstanceOf(Uint8Array);
  expect(a).not.toBe(b);
  expect(a.buffer).not.toBe(b.buffer);
  const sjis = utf8ToSjis(a);
  expect(sjis).toBeInstanceOf(Uint8Array);
  expect(sjis.buffer).not.toBe(a.buffer);
  expect(decodeUtf8(a)).toBe(s);
});
