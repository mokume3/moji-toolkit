import { expect, test } from 'vitest';
import * as mod from '../src/index';
import { detect } from '../src/index';
import { E, oracleEncode, randomByteArrays } from './helpers/oracle';

const pool = [0x1b, 0x24, 0x42, 0x28, 0x8e, 0x8f, 0xa4, 0x82, 0xe3, 0xfe, 0xff, 0x00, 0x0d];
const inputs = [
  ...randomByteArrays(3, 5000, 64, pool),
  new Uint8Array(),
  oracleEncode('日本語テキスト', 'SJIS'),
  oracleEncode('日本語', 'EUCJP'),
  oracleEncode('日本語', 'JIS'),
  oracleEncode('日本語', 'UTF8'),
  oracleEncode('日本語', 'UTF16', { bom: true }),
];

test('detect（既定順）が一致', () => {
  // 既知の差分: encoding.js は既定順の末尾に UNICODE を持ち、どれにも当たらない入力で 'UNICODE' を返す。
  // moji-toolkit は UNICODE を提供しないので、その場合は false になる（設計書 8 章）
  for (const b of inputs) {
    const expected = E.detect(Array.from(b));
    expect(detect(b)).toBe(expected === 'UNICODE' ? false : expected);
  }
});

test('detect（候補指定）が一致', () => {
  for (const c of [
    ['SJIS', 'UTF8'],
    ['EUCJP'],
    ['UTF16LE', 'UTF16BE'],
    ['ASCII', 'BINARY'],
  ] as const)
    for (const b of inputs) expect(detect(b, c)).toBe(E.detect(Array.from(b), [...c]));
});

test('個別の判定関数が一致', () => {
  const pairs = {
    isUtf32: 'UTF32',
    isUtf16: 'UTF16',
    isUtf16be: 'UTF16BE',
    isUtf16le: 'UTF16LE',
    isBinary: 'BINARY',
    isAscii: 'ASCII',
    isJis: 'JIS',
    isUtf8: 'UTF8',
    isEucjp: 'EUCJP',
    isSjis: 'SJIS',
  };
  const fns = mod as unknown as Record<string, (b: Uint8Array) => boolean>;
  for (const b of inputs)
    for (const [fn, name] of Object.entries(pairs))
      expect(fns[fn](b)).toBe(E.detect(Array.from(b), [name]) === name);
});

test('ArrayBuffer と配列の入力も同じ結果', () => {
  const b = oracleEncode('日本語', 'EUCJP');
  expect(detect(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer)).toBe(
    'EUCJP',
  );
  expect(detect(Array.from(b))).toBe('EUCJP');
});
