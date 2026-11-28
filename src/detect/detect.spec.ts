import { expect, test } from 'vitest';
import { detectInputs, oracleDetect } from '../../test/helpers/detect';
import { oracleEncode } from '../../test/helpers/oracle';
import { detect } from './detect';

test('detect（既定順）が一致', () => {
  // 既知の差分: encoding.js は既定順の末尾に UNICODE を持ち、どれにも当たらない入力で 'UNICODE' を返す。
  // moji-toolkit は UNICODE を提供しないので、その場合は false になる（設計書 8 章）
  for (const b of detectInputs) expect(detect(b)).toBe(oracleDetect(b));
});

test('detect（候補指定）が一致', () => {
  for (const c of [
    ['SJIS', 'UTF8'],
    ['EUCJP'],
    ['UTF16LE', 'UTF16BE'],
    ['ASCII', 'BINARY'],
  ] as const)
    for (const b of detectInputs) expect(detect(b, c)).toBe(oracleDetect(b, c));
});

test('ArrayBuffer と配列の入力も同じ結果', () => {
  const b = oracleEncode('日本語', 'EUCJP');
  expect(detect(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer)).toBe(
    'EUCJP',
  );
  expect(detect(Array.from(b))).toBe('EUCJP');
});
