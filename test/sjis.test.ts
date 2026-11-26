import { afterEach, describe, expect, test, vi } from 'vitest';
import { decodeSjis, encodeSjis } from '../src/codecs/sjis';
import {
  E,
  allBmpString,
  expectSameBytes,
  oracleDecode,
  oracleEncode,
  randomByteArrays,
} from './helpers/oracle';

const fallbacks = [undefined, 'html-entity', 'html-entity-hex', 'ignore'] as const;

describe('encodeSjis', () => {
  test.each(fallbacks)('全 BMP + 絵文字 + 単独サロゲートで一致（fallback: %s）', (fb) => {
    const s = allBmpString() + '🍣a🍺🀀x\uD800';
    expectSameBytes(encodeSjis(s, { fallback: fb }), oracleEncode(s, 'SJIS', { fallback: fb }));
  });

  test('単独サロゲート（下位・末尾の上位）も一致', () => {
    for (const s of ['\uDC00', 'a\uD83C', '\uD83Cb', '\uDC00\uD800', '\uD83C🍣']) {
      for (const fb of fallbacks) {
        expectSameBytes(encodeSjis(s, { fallback: fb }), oracleEncode(s, 'SJIS', { fallback: fb }));
      }
    }
  });

  test('fallback: error は encoding.js と同じメッセージで投げる', () => {
    for (const s of ['a🍣', 'a\uD800', 'Ā']) {
      let expected: unknown;
      try {
        E.convert(s, { to: 'SJIS', from: 'UNICODE', fallback: 'error' });
      } catch (e) {
        expected = e;
      }
      expect(() => encodeSjis(s, { fallback: 'error' })).toThrow((expected as Error).message);
    }
  });

  test('1MB 級の入力でも正しく往復する', () => {
    const s = 'あいう漢字ｶﾅABC'.repeat(80_000);
    const bytes = encodeSjis(s);
    expectSameBytes(bytes, oracleEncode(s, 'SJIS'));
    expect(decodeSjis(bytes)).toBe(s);
  });
});

describe('decodeSjis', () => {
  test('全コード空間で 1 文字ずつ一致', () => {
    for (let lead = 0x81; lead <= 0xfc; lead++) {
      for (let t = 0x00; t <= 0xff; t++) {
        const b = new Uint8Array([lead, t]);
        expect(decodeSjis(b)).toBe(oracleDecode(b, 'SJIS'));
      }
    }
    for (let b = 0; b <= 0xff; b++) {
      expect(decodeSjis(new Uint8Array([b]))).toBe(oracleDecode(new Uint8Array([b]), 'SJIS'));
    }
  });

  test('ランダム入力・途中切れで一致', () => {
    const pool = [0x81, 0x9f, 0xe0, 0xfc, 0x40, 0x7f, 0x80, 0xa1, 0xdf, 0xf0];
    for (const b of [...randomByteArrays(5, 5000, 64, pool), new Uint8Array([0x82])]) {
      expect(decodeSjis(b)).toBe(oracleDecode(b, 'SJIS'));
    }
  });

  test('長い入力（1024 単位以上）でも一致する', () => {
    const str = allBmpString().replace(/[^\u3041-\u30f6\u4e00-\u9fff\uff61-\uff9f -~]/g, '');
    const bytes = oracleEncode(str, 'SJIS');
    expect(bytes.length).toBeGreaterThan(1024);
    expect(decodeSjis(bytes)).toBe(oracleDecode(bytes, 'SJIS'));
    // 長い入力の末尾が途中切れでも同じ結果になる
    const tail = new Uint8Array([...bytes, 0x82]);
    expect(decodeSjis(tail)).toBe(oracleDecode(tail, 'SJIS'));
  });

  test('ArrayBuffer と配列も受け付ける', () => {
    expect(decodeSjis(new Uint8Array([0x82, 0xa0]).buffer)).toBe('あ');
    expect(decodeSjis([0x82, 0xa0])).toBe('あ');
  });
});

describe('表の遅延生成', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  test('ASCII だけなら表を作らない', async () => {
    vi.resetModules();
    vi.stubGlobal(
      'TextDecoder',
      class {
        constructor() {
          throw new Error('TextDecoder must not be constructed');
        }
      },
    );
    const mod = await import('../src/codecs/sjis');
    expect(Array.from(mod.encodeSjis('abc'))).toEqual([0x61, 0x62, 0x63]);
    expect(mod.decodeSjis([0x61])).toBe('a');
    expect(Array.from(mod.encodeSjis('ｱ'))).toEqual([0xb1]);
    expect(mod.decodeSjis([0xb1])).toBe('ｱ');
  });
});

describe('フォールバックが多い入力', () => {
  const best = (f: () => void) => {
    f();
    let min = Infinity;
    for (let k = 0; k < 5; k++) {
      const a = performance.now();
      f();
      min = Math.min(min, performance.now() - a);
    }
    return min;
  };

  test('html-entity で 10 万件の未対応文字を正しく変換する', () => {
    const s = '🍣Ā'.repeat(50_000);
    expectSameBytes(
      encodeSjis(s, { fallback: 'html-entity' }),
      oracleEncode(s, 'SJIS', { fallback: 'html-entity' }),
    );
  });

  test.skipIf(typeof window !== 'undefined')(
    '処理時間が入力に対して線形（4 倍の入力で 10 倍未満）',
    () => {
      const small = '🍣'.repeat(20_000);
      const large = '🍣'.repeat(80_000);
      const t1 = Math.max(
        best(() => encodeSjis(small, { fallback: 'html-entity' })),
        0.05,
      );
      const t2 = best(() => encodeSjis(large, { fallback: 'html-entity' }));
      expect(t2).toBeLessThan(t1 * 10);
    },
  );
});
