import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  bestTime,
  fallbacks,
  oracleErrorMessage,
  stubTextDecoderToThrow,
} from '../../test/helpers/encoding';
import { allBmpString, bytesMismatch, oracleEncode } from '../../test/helpers/oracle';
import { decodeSjis } from './decodeSjis';
import { encodeSjis } from './encodeSjis';

test.each(fallbacks)('全 BMP + 絵文字 + 単独サロゲートで一致（fallback: %s）', (fb) => {
  const s = allBmpString() + '🍣a🍺🀀x\uD800';
  expect(
    bytesMismatch(encodeSjis(s, { fallback: fb }), oracleEncode(s, 'SJIS', { fallback: fb })),
  ).toBeNull();
});

test('単独サロゲート（下位・末尾の上位）も一致', () => {
  for (const s of ['\uDC00', 'a\uD83C', '\uD83Cb', '\uDC00\uD800', '\uD83C🍣']) {
    for (const fb of fallbacks) {
      expect(
        bytesMismatch(encodeSjis(s, { fallback: fb }), oracleEncode(s, 'SJIS', { fallback: fb })),
      ).toBeNull();
    }
  }
});

test('fallback: error は encoding.js と同じメッセージで投げる', () => {
  for (const s of ['a🍣', 'a\uD800', 'Ā']) {
    expect(() => encodeSjis(s, { fallback: 'error' })).toThrow(oracleErrorMessage(s, 'SJIS'));
  }
});

test('1MB 級の入力でも正しく往復する', () => {
  const s = 'あいう漢字ｶﾅABC'.repeat(80_000);
  const bytes = encodeSjis(s);
  expect(bytesMismatch(bytes, oracleEncode(s, 'SJIS'))).toBeNull();
  expect(decodeSjis(bytes)).toBe(s);
});

describe('表の遅延生成', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  test('ASCII だけなら表を作らない', async () => {
    stubTextDecoderToThrow();
    const mod = await import('./encodeSjis');
    expect(Array.from(mod.encodeSjis('abc'))).toEqual([0x61, 0x62, 0x63]);
    expect(Array.from(mod.encodeSjis('ｱ'))).toEqual([0xb1]);
  });
});

describe('フォールバックが多い入力', () => {
  test('html-entity で 10 万件の未対応文字を正しく変換する', () => {
    const s = '🍣Ā'.repeat(50_000);
    expect(
      bytesMismatch(
        encodeSjis(s, { fallback: 'html-entity' }),
        oracleEncode(s, 'SJIS', { fallback: 'html-entity' }),
      ),
    ).toBeNull();
  });

  test.skipIf(typeof window !== 'undefined')(
    '処理時間が入力に対して線形（4 倍の入力で 10 倍未満）',
    () => {
      const small = '🍣'.repeat(20_000);
      const large = '🍣'.repeat(80_000);
      const t1 = Math.max(
        bestTime(() => encodeSjis(small, { fallback: 'html-entity' })),
        0.05,
      );
      const t2 = bestTime(() => encodeSjis(large, { fallback: 'html-entity' }));
      expect(t2).toBeLessThan(t1 * 10);
    },
  );
});

test('JSDoc の例', () => {
  expect(encodeSjis('あ')).toEqual(new Uint8Array([0x82, 0xa0]));
});
