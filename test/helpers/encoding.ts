import { describe, expect, test, vi } from 'vitest';
import type { EncodeOptions } from '../../src/types';
import {
  E,
  allBmpString,
  bytesMismatch,
  oracleEncode,
  randomByteArrays,
  type OracleTo,
} from './oracle';

export const fallbacks = [undefined, 'html-entity', 'html-entity-hex', 'ignore'] as const;

/** `fallback: 'error'` で encoding.js が投げるエラーのメッセージ */
export function oracleErrorMessage(s: string, to: OracleTo): string {
  try {
    E.convert(s, { to, from: 'UNICODE', fallback: 'error' });
  } catch (e) {
    return (e as Error).message;
  }
  throw new Error('encoding.js が投げなかった');
}

/** 1 回ならしてから 5 回測った最小時間（ミリ秒）。処理時間が線形かを見る検査に使う */
export function bestTime(f: () => void): number {
  f();
  let min = Infinity;
  for (let k = 0; k < 5; k++) {
    const a = performance.now();
    f();
    min = Math.min(min, performance.now() - a);
  }
  return min;
}

/** 全 BMP から、ひらがな・カタカナ・漢字・（任意で半角カナ）・ASCII だけを残した長い文字列（復号の長い入力の検査用） */
export function longKanaString(withHankakuKana: boolean): string {
  return allBmpString().replace(withHankakuKana ? /[^ぁ-ヶ一-鿿｡-ﾟ -~]/g : /[^ぁ-ヶ一-鿿 -~]/g, '');
}

/** UTF-8 / UTF-16 の復号の検査用（ランダム入力と途中切れ） */
export function unicodeDecodeInputs(): Uint8Array[] {
  return [
    ...randomByteArrays(2, 3000, 48, [0xc2, 0xe3, 0xf0, 0x80, 0xbf, 0xfe, 0xff, 0x00]),
    new Uint8Array([0xe3, 0x81]),
    new Uint8Array([0xf0, 0x9f, 0x8d]),
    new Uint8Array([0xfe, 0xff, 0x30]),
    new Uint8Array([0xff, 0xfe, 0x30]),
    new Uint8Array([0x30]),
    new Uint8Array([0x00]),
    new Uint8Array(),
  ];
}

/** 大きな入力（チャンク境界を超える長さ） */
export function largeUnicodeString(): string {
  return allBmpString() + '🍣'.repeat(5000);
}

/** UTF-16 のエンコードオプションの検査用 */
export const utf16Options = [
  undefined,
  { bom: true },
  { bom: 'LE' },
  { bom: 'BE' },
  { bom: 'le' },
  { bom: '' },
  { bom: false },
] as const;

/** モジュールを読み直す準備をして、TextDecoder を作ろうとすると投げるものに差し替える（表の遅延生成の検査用） */
export function stubTextDecoderToThrow(): void {
  vi.resetModules();
  vi.stubGlobal(
    'TextDecoder',
    class {
      constructor() {
        throw new Error('TextDecoder must not be constructed');
      }
    },
  );
}

/**
 * EUC-JP と JIS の encode に共通の、encoding.js との一致の検査を登録する。
 * 2 つは対応する文字（JIS X 0208・0212・半角カナ）が同じで、違うのはバイト列の形だけなので、同じ入力で確かめる
 */
export function describeJisFamilyEncode(
  to: 'EUCJP' | 'JIS',
  encode: (str: string, options?: EncodeOptions) => Uint8Array,
  decode: (bytes: Uint8Array) => string,
): void {
  const expectSameEncode = (s: string, fallback?: EncodeOptions['fallback']) =>
    expect(bytesMismatch(encode(s, { fallback }), oracleEncode(s, to, { fallback }))).toBeNull();

  describe(`${to} encode（encoding.js との一致）`, () => {
    test.each(fallbacks)('全 BMP + 絵文字 + 単独サロゲートで一致（fallback: %s）', (fb) => {
      expectSameEncode(allBmpString() + '🍣a🍺🀀x\uD800', fb);
    });

    test('1 文字ずつ（エスケープの出入りを含む）一致', () => {
      // 文字ごとに独立して変換することで、モード切替の前後関係に依存しない差異も検出する
      for (let c = 0; c <= 0xffff; c++) {
        if (c >= 0xd800 && c <= 0xdfff) continue;
        const s = 'a' + String.fromCharCode(c) + 'b';
        expect(bytesMismatch(encode(s), oracleEncode(s, to))).toBeNull();
      }
    });

    test('単独サロゲート（下位・末尾の上位）も一致', () => {
      for (const s of ['\uDC00', 'a\uD83C', '\uD83Cb', '\uDC00\uD800', '\uD83C🍣', 'あ\uD800あ'])
        for (const fb of fallbacks) expectSameEncode(s, fb);
    });

    test('モードが異なる文字の混在（0208・0212・半角カナ・ASCII・未対応）', () => {
      for (const fb of fallbacks) expectSameEncode('あｱ丂ｲa漢字ﾝé🍣Āｱ', fb);
    });

    test('fallback: error は encoding.js と同じメッセージで投げる', () => {
      for (const s of ['a🍣', 'a\uD800', '\u0378', 'あ\u0378']) {
        expect(() => encode(s, { fallback: 'error' })).toThrow(oracleErrorMessage(s, to));
      }
    });

    test('1MB 級の入力でも正しく往復する', () => {
      const s = 'あいう漢字ｶﾅ丂ABC'.repeat(70_000);
      const bytes = encode(s);
      expect(bytesMismatch(bytes, oracleEncode(s, to))).toBeNull();
      expect(decode(bytes)).toBe(s);
    });

    test('空文字列', () => {
      expect(encode('').length).toBe(0);
    });

    test('html-entity で 10 万件の未対応文字を正しく変換する', () => {
      const s = '🍣Ā'.repeat(50_000);
      for (const fb of ['html-entity', 'html-entity-hex'] as const) expectSameEncode(s, fb);
    });

    test.skipIf(typeof window !== 'undefined')(
      '処理時間が入力に対して線形（4 倍の入力で 10 倍未満、最小値で比較）',
      () => {
        const small = '🍣Ā'.repeat(10_000);
        const large = '🍣Ā'.repeat(40_000);
        const t1 = Math.max(
          bestTime(() => encode(small, { fallback: 'html-entity' })),
          0.05,
        );
        const t2 = bestTime(() => encode(large, { fallback: 'html-entity' }));
        expect(t2).toBeLessThan(t1 * 10);
      },
    );
  });
}

/**
 * TextDecoder で復号する長さ（256 バイト以上）の UTF-16 の入力。正しい列のほか、孤立サロゲート・
 * 途中の BOM（U+FEFF・U+FFFE）・奇数長（最後の 1 バイト）を含む、自前の復号に戻るべき列も入れる
 */
export function longUtf16Inputs(encode: (str: string) => Uint8Array): Uint8Array[] {
  const base = 'あいうえおカキクケコ漢字ABC🍣'.repeat(40);
  const odd = encode(base);
  return [
    encode(base),
    encode(base + '﻿' + base + '￾'),
    encode(base + '\ud800' + base),
    encode(base + '\udc00'),
    encode('\ud83c' + base),
    Uint8Array.of(...odd, 0x41),
    Uint8Array.of(...odd.subarray(0, odd.length - 1)),
  ];
}
