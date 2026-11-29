import { describe, expect, test } from 'vitest';
import {
  base64Decode,
  base64Encode,
  decodeEucjp,
  decodeJis,
  decodeSjis,
  decodeUtf16,
  decodeUtf8,
  detect,
  encodeEucjp,
  encodeJis,
  encodeSjis,
  encodeUtf16,
  encodeUtf16be,
  encodeUtf16le,
  encodeUtf8,
  eucjpToSjis,
  isJisx0201,
  isJisx0208,
  isJisx0212,
  isJisx0213,
  kanaToRomaji,
  romajiToKana,
  kanjiToNumber,
  numberToKanji,
  parseWareki,
  isUtf8,
  jisToSjis,
  sjisToJis,
  stringToCode,
  toHankakuCase,
  toHankakuSpace,
  toHankanaCase,
  toHiraganaCase,
  toKatakanaCase,
  toZenkakuCase,
  toZenkakuSpace,
  toZenkanaCase,
  urlDecode,
  urlEncode,
} from '../src/index';

const bytesFns: [string, (x: any) => unknown][] = [
  ['urlEncode', urlEncode],
  ['base64Encode', base64Encode],
  ['decodeSjis', decodeSjis],
  ['decodeEucjp', decodeEucjp],
  ['decodeJis', decodeJis],
  ['decodeUtf8', decodeUtf8],
  ['decodeUtf16', decodeUtf16],
  ['sjisToJis', sjisToJis],
  ['eucjpToSjis', eucjpToSjis],
  ['jisToSjis', jisToSjis],
  ['isUtf8', isUtf8],
];

const stringFns: [string, (x: any) => unknown][] = [
  ['encodeSjis', encodeSjis],
  ['encodeEucjp', encodeEucjp],
  ['encodeJis', encodeJis],
  ['encodeUtf8', encodeUtf8],
  ['encodeUtf16', encodeUtf16],
  ['encodeUtf16be', encodeUtf16be],
  ['encodeUtf16le', encodeUtf16le],
  ['stringToCode', stringToCode],
  ['urlDecode', urlDecode],
  ['base64Decode', base64Decode],
  ['toHankakuCase', toHankakuCase],
  ['toZenkakuCase', toZenkakuCase],
  ['toHiraganaCase', toHiraganaCase],
  ['toKatakanaCase', toKatakanaCase],
  ['toHankanaCase', toHankanaCase],
  ['toZenkanaCase', toZenkanaCase],
  ['toHankakuSpace', toHankakuSpace],
  ['toZenkakuSpace', toZenkakuSpace],
  ['kanaToRomaji', kanaToRomaji],
  ['romajiToKana', romajiToKana],
  ['kanjiToNumber', kanjiToNumber],
  ['parseWareki', parseWareki],
  ['isJisx0201', isJisx0201],
  ['isJisx0208', isJisx0208],
  ['isJisx0212', isJisx0212],
  ['isJisx0213', isJisx0213],
];

describe('バイト列入力の検査', () => {
  for (const [name, fn] of bytesFns) {
    test(`${name} は文字列・null・undefined・数値で TypeError`, () => {
      expect(() => fn('abc')).toThrow(TypeError);
      expect(() => fn('abc')).toThrow(
        /expected bytes .* but got string\. To convert a string, use encodeUtf8\(str\) or stringToCode\(str\)\./,
      );
      expect(() => fn(null)).toThrow(/but got null/);
      expect(() => fn(undefined)).toThrow(/but got undefined/);
      expect(() => fn(123)).toThrow(/but got number/);
    });
  }

  test('detect(null / undefined) は false、文字列は TypeError', () => {
    expect(detect(null as any)).toBe(false);
    expect(detect(undefined as any)).toBe(false);
    expect(() => detect('abc' as any)).toThrow(TypeError);
  });

  test('detect の candidates が配列でなければ TypeError', () => {
    expect(() => detect([0x61], 'SJIS' as any)).toThrow(/detect candidates must be an array/);
    expect(detect([0x61], ['ASCII'])).toBe('ASCII');
  });

  test('DataView はオフセット付きでもそのバイト範囲として読む', () => {
    const buf = new Uint8Array([0, 0, 0x93, 0xfa, 0x96, 0x7b, 0]).buffer;
    const view = new DataView(buf, 2, 4);
    expect(decodeSjis(view as any)).toBe('日本');
    expect(urlEncode(view as any)).toBe('%93%FA%96%7B');
  });

  // ブラウザでは cross-origin isolation がないと SharedArrayBuffer が存在しない
  test.runIf(typeof SharedArrayBuffer !== 'undefined')(
    'SharedArrayBuffer をバイト列として読む',
    () => {
      const sab = new SharedArrayBuffer(3);
      new Uint8Array(sab).set([0x61, 0x62, 0x63]);
      expect(decodeUtf8(sab as any)).toBe('abc');
      expect(base64Encode(sab as any)).toBe('YWJj');
    },
  );

  test('Uint8Array と配列は従来どおり、他の TypedArray は要素ごと', () => {
    expect(decodeUtf8(new Uint8Array([0x61]))).toBe('a');
    expect(decodeUtf8(new Uint16Array([0x61, 0x62]))).toBe('ab');
    expect(decodeUtf8([0x61, 0x62])).toBe('ab');
  });
});

describe('文字列入力の検査', () => {
  for (const [name, fn] of stringFns) {
    test(`${name} は文字列以外で TypeError`, () => {
      expect(() => fn(123)).toThrow(/moji-toolkit: expected a string but got number\./);
      expect(() => fn(null)).toThrow(/but got null/);
      expect(() => fn(undefined)).toThrow(/but got undefined/);
      expect(() => fn(new Uint8Array(1))).toThrow(TypeError);
    });
  }
});

describe('数値入力の検査', () => {
  test('numberToKanji は数値以外で TypeError', () => {
    expect(() => numberToKanji('1' as any)).toThrow(
      /moji-toolkit: expected a number but got string\./,
    );
    expect(() => numberToKanji(null as any)).toThrow(/but got null/);
    expect(() => numberToKanji(1n as any)).toThrow(TypeError);
  });
});
