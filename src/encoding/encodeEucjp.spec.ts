import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  bestTime,
  fallbacks,
  oracleErrorMessage,
  stubTextDecoderToThrow,
} from '../../test/helpers/encoding';
import { allBmpString, bytesMismatch, oracleEncode } from '../../test/helpers/oracle';
import { decodeEucjp } from './decodeEucjp';
import { encodeEucjp } from './encodeEucjp';

test.each(fallbacks)(
  'EUC-JP encode: 全 BMP + 絵文字 + 単独サロゲートで一致（fallback: %s）',
  (fb) => {
    const s = allBmpString() + '🍣a🍺🀀x\uD800';
    expect(
      bytesMismatch(encodeEucjp(s, { fallback: fb }), oracleEncode(s, 'EUCJP', { fallback: fb })),
    ).toBeNull();
  },
);

test('EUC-JP encode: 1 文字ずつ（エスケープの出入りを含む）一致', () => {
  // 文字ごとに独立して変換することで、モード切替の前後関係に依存しない差異も検出する
  for (let c = 0; c <= 0xffff; c++) {
    if (c >= 0xd800 && c <= 0xdfff) continue;
    const s = 'a' + String.fromCharCode(c) + 'b';
    expect(bytesMismatch(encodeEucjp(s), oracleEncode(s, 'EUCJP'))).toBeNull();
  }
});

test('EUC-JP encode: 単独サロゲート（下位・末尾の上位）も一致', () => {
  for (const s of ['\uDC00', 'a\uD83C', '\uD83Cb', '\uDC00\uD800', '\uD83C🍣', 'あ\uD800あ']) {
    for (const fb of fallbacks) {
      expect(
        bytesMismatch(encodeEucjp(s, { fallback: fb }), oracleEncode(s, 'EUCJP', { fallback: fb })),
      ).toBeNull();
    }
  }
});

test('EUC-JP encode: モードが異なる文字の混在（0208・0212・半角カナ・ASCII・未対応）', () => {
  const s = 'あｱ丂ｲa漢字ﾝé🍣Āｱ';
  for (const fb of fallbacks) {
    expect(
      bytesMismatch(encodeEucjp(s, { fallback: fb }), oracleEncode(s, 'EUCJP', { fallback: fb })),
    ).toBeNull();
  }
});

test('EUC-JP encode: fallback: error は encoding.js と同じメッセージで投げる', () => {
  for (const s of ['a🍣', 'a\uD800', '\u0378', 'あ\u0378']) {
    expect(() => encodeEucjp(s, { fallback: 'error' })).toThrow(oracleErrorMessage(s, 'EUCJP'));
  }
});

test('EUC-JP encode: 1MB 級の入力でも正しく往復する', () => {
  const s = 'あいう漢字ｶﾅ丂ABC'.repeat(70_000);
  const bytes = encodeEucjp(s);
  expect(bytesMismatch(bytes, oracleEncode(s, 'EUCJP'))).toBeNull();
  expect(decodeEucjp(bytes)).toBe(s);
});

test('EUC-JP encode: 空文字列', () => {
  expect(encodeEucjp('').length).toBe(0);
});

describe('表の遅延生成', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  test('EUC-JP: ASCII と半角カナだけなら表を作らない', async () => {
    stubTextDecoderToThrow();
    const mod = await import('./encodeEucjp');
    expect(Array.from(mod.encodeEucjp('abcｱ'))).toEqual([0x61, 0x62, 0x63, 0x8e, 0xb1]);
  });
});

describe('EUC-JP: フォールバックが多い入力', () => {
  test('html-entity で 10 万件の未対応文字を正しく変換する', () => {
    const s = '🍣Ā'.repeat(50_000);
    for (const fb of ['html-entity', 'html-entity-hex'] as const) {
      expect(
        bytesMismatch(encodeEucjp(s, { fallback: fb }), oracleEncode(s, 'EUCJP', { fallback: fb })),
      ).toBeNull();
    }
  });

  test.skipIf(typeof window !== 'undefined')(
    '処理時間が入力に対して線形（4 倍の入力で 10 倍未満、最小値で比較）',
    () => {
      const small = '🍣Ā'.repeat(10_000);
      const large = '🍣Ā'.repeat(40_000);
      const t1 = Math.max(
        bestTime(() => encodeEucjp(small, { fallback: 'html-entity' })),
        0.05,
      );
      const t2 = bestTime(() => encodeEucjp(large, { fallback: 'html-entity' }));
      expect(t2).toBeLessThan(t1 * 10);
    },
  );
});

test('JSDoc の例', () => {
  expect(encodeEucjp('あ')).toEqual(new Uint8Array([0xa4, 0xa2]));
});
