import { expect, test } from 'vitest';
import {
  decodeUtf16,
  decodeUtf16be,
  decodeUtf16le,
  decodeUtf8,
  encodeUtf16,
  encodeUtf16be,
  encodeUtf16le,
  encodeUtf8,
} from '../src/index';
import { utf8BytesOf } from '../src/codecs/utf8';
import {
  allBmpString,
  expectSameBytes,
  oracleDecode,
  oracleEncode,
  randomByteArrays,
} from './helpers/oracle';

test('encodeUtf8 は全 BMP と絵文字で一致', () => {
  for (const s of [allBmpString(), '🍣🍺', 'a\uD83Cb', '\uDC00x', '\uD800', '']) {
    expectSameBytes(encodeUtf8(s), oracleEncode(s, 'UTF8'));
  }
});

test.each([
  undefined,
  { bom: true },
  { bom: 'LE' },
  { bom: 'BE' },
  { bom: 'le' },
  { bom: '' },
  { bom: false },
])('UTF-16 系エンコード %o', (opt) => {
  const s = allBmpString() + '🍣\uD800';
  expectSameBytes(encodeUtf16(s, opt), oracleEncode(s, 'UTF16', opt));
  expectSameBytes(encodeUtf16be(s, opt), oracleEncode(s, 'UTF16BE', opt));
  expectSameBytes(encodeUtf16le(s, opt), oracleEncode(s, 'UTF16LE', opt));
});

test('デコードはランダム入力・途中切れで一致', () => {
  const inputs = [
    ...randomByteArrays(2, 3000, 48, [0xc2, 0xe3, 0xf0, 0x80, 0xbf, 0xfe, 0xff, 0x00]),
    new Uint8Array([0xe3, 0x81]),
    new Uint8Array([0xf0, 0x9f, 0x8d]),
    new Uint8Array([0xfe, 0xff, 0x30]),
    new Uint8Array([0xff, 0xfe, 0x30]),
    new Uint8Array([0x30]),
    new Uint8Array([0x00]),
    new Uint8Array(),
  ];
  for (const b of inputs) {
    expect(decodeUtf8(b)).toBe(oracleDecode(b, 'UTF8'));
    expect(decodeUtf16(b)).toBe(oracleDecode(b, 'UTF16'));
    expect(decodeUtf16be(b)).toBe(oracleDecode(b, 'UTF16BE'));
    expect(decodeUtf16le(b)).toBe(oracleDecode(b, 'UTF16LE'));
  }
});

test('デコードは大きな入力（チャンク境界超え）で一致', () => {
  const s = allBmpString() + '🍣'.repeat(5000);
  expect(decodeUtf8(encodeUtf8(s))).toBe(oracleDecode(oracleEncode(s, 'UTF8'), 'UTF8'));
  expect(decodeUtf16le(encodeUtf16le(s))).toBe(s);
  expect(decodeUtf16(encodeUtf16(s, { bom: 'LE' }))).toBe(s);
});

test('ArrayBuffer / 配列の入力を受け付ける', () => {
  const b = oracleEncode('あ🍣', 'UTF8');
  expect(decodeUtf8(Array.from(b))).toBe('あ🍣');
  expect(decodeUtf8(b.buffer.slice(0) as ArrayBuffer)).toBe('あ🍣');
});

test('utf8BytesOf は encoding.js のエラーメッセージ用バイト列と一致', () => {
  for (const ch of ['a', 'é', 'あ', '\uD800', '🍣']) {
    const cp = ch.codePointAt(0)!;
    expect(utf8BytesOf(cp)).toEqual(Array.from(oracleEncode(ch, 'UTF8')));
  }
});
