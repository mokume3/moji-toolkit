import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  bestTime,
  fallbacks,
  oracleErrorMessage,
  stubTextDecoderToThrow,
} from '../../test/helpers/encoding';
import { allBmpString, bytesMismatch, oracleEncode } from '../../test/helpers/oracle';
import { decodeJis } from './decodeJis';
import { encodeJis } from './encodeJis';

test.each(fallbacks)('JIS encode: 全 BMP + 絵文字 + 単独サロゲートで一致（fallback: %s）', (fb) => {
  const s = allBmpString() + '🍣a🍺🀀x\uD800';
  expect(
    bytesMismatch(encodeJis(s, { fallback: fb }), oracleEncode(s, 'JIS', { fallback: fb })),
  ).toBeNull();
});

test('JIS encode: 1 文字ずつ（エスケープの出入りを含む）一致', () => {
  // 文字ごとに独立して変換することで、モード切替の前後関係に依存しない差異も検出する
  for (let c = 0; c <= 0xffff; c++) {
    if (c >= 0xd800 && c <= 0xdfff) continue;
    const s = 'a' + String.fromCharCode(c) + 'b';
    expect(bytesMismatch(encodeJis(s), oracleEncode(s, 'JIS'))).toBeNull();
  }
});

test('JIS encode: 単独サロゲート（下位・末尾の上位）も一致', () => {
  for (const s of ['\uDC00', 'a\uD83C', '\uD83Cb', '\uDC00\uD800', '\uD83C🍣', 'あ\uD800あ']) {
    for (const fb of fallbacks) {
      expect(
        bytesMismatch(encodeJis(s, { fallback: fb }), oracleEncode(s, 'JIS', { fallback: fb })),
      ).toBeNull();
    }
  }
});

test('JIS encode: モードが異なる文字の混在（0208・0212・半角カナ・ASCII・未対応）', () => {
  const s = 'あｱ丂ｲa漢字ﾝé🍣Āｱ';
  for (const fb of fallbacks) {
    expect(
      bytesMismatch(encodeJis(s, { fallback: fb }), oracleEncode(s, 'JIS', { fallback: fb })),
    ).toBeNull();
  }
});

test('JIS encode: fallback: error は encoding.js と同じメッセージで投げる', () => {
  for (const s of ['a🍣', 'a\uD800', '\u0378', 'あ\u0378']) {
    expect(() => encodeJis(s, { fallback: 'error' })).toThrow(oracleErrorMessage(s, 'JIS'));
  }
});

test('JIS encode: 1MB 級の入力でも正しく往復する', () => {
  const s = 'あいう漢字ｶﾅ丂ABC'.repeat(70_000);
  const bytes = encodeJis(s);
  expect(bytesMismatch(bytes, oracleEncode(s, 'JIS'))).toBeNull();
  expect(decodeJis(bytes)).toBe(s);
});

test('JIS encode: 空文字列', () => {
  expect(encodeJis('').length).toBe(0);
});

describe('表の遅延生成', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  test('JIS: ASCII と半角カナだけなら表を作らない', async () => {
    stubTextDecoderToThrow();
    const mod = await import('./encodeJis');
    expect(Array.from(mod.encodeJis('aｱ'))).toEqual([
      0x61, 0x1b, 0x28, 0x49, 0x31, 0x1b, 0x28, 0x42,
    ]);
  });
});

describe('JIS: フォールバックが多い入力', () => {
  test('html-entity で 10 万件の未対応文字を正しく変換する', () => {
    const s = '🍣Ā'.repeat(50_000);
    for (const fb of ['html-entity', 'html-entity-hex'] as const) {
      expect(
        bytesMismatch(encodeJis(s, { fallback: fb }), oracleEncode(s, 'JIS', { fallback: fb })),
      ).toBeNull();
    }
  });

  test.skipIf(typeof window !== 'undefined')(
    '処理時間が入力に対して線形（4 倍の入力で 10 倍未満、最小値で比較）',
    () => {
      const small = '🍣Ā'.repeat(10_000);
      const large = '🍣Ā'.repeat(40_000);
      const t1 = Math.max(
        bestTime(() => encodeJis(small, { fallback: 'html-entity' })),
        0.05,
      );
      const t2 = bestTime(() => encodeJis(large, { fallback: 'html-entity' }));
      expect(t2).toBeLessThan(t1 * 10);
    },
  );
});

test('JSDoc の例', () => {
  expect(encodeJis('あ')).toEqual(new Uint8Array([0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42]));
});
