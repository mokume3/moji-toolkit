import { afterEach, describe, expect, test, vi } from 'vitest';
import { decodeEucjp, encodeEucjp } from '../src/codecs/eucjp';
import { decodeJis, encodeJis } from '../src/codecs/jis';
import {
  E,
  allBmpString,
  codeSpaceBytes,
  expectSameBytes,
  oracleDecode,
  oracleEncode,
  randomByteArrays,
} from './helpers/oracle';

const fallbacks = [undefined, 'html-entity', 'html-entity-hex', 'ignore'] as const;

const codecs = [
  { name: 'EUC-JP', oracle: 'EUCJP', encode: encodeEucjp, decode: decodeEucjp },
  { name: 'JIS', oracle: 'JIS', encode: encodeJis, decode: decodeJis },
] as const;

describe.each(codecs)('$name encode', ({ oracle, encode, decode }) => {
  test.each(fallbacks)('全 BMP + 絵文字 + 単独サロゲートで一致（fallback: %s）', (fb) => {
    const s = allBmpString() + '🍣a🍺🀀x\uD800';
    expectSameBytes(encode(s, { fallback: fb }), oracleEncode(s, oracle, { fallback: fb }));
  });

  test('1 文字ずつ（エスケープの出入りを含む）一致', () => {
    // 文字ごとに独立して変換することで、モード切替の前後関係に依存しない差異も検出する
    for (let c = 0; c <= 0xffff; c++) {
      if (c >= 0xd800 && c <= 0xdfff) continue;
      const s = 'a' + String.fromCharCode(c) + 'b';
      expectSameBytes(encode(s), oracleEncode(s, oracle));
    }
  });

  test('単独サロゲート（下位・末尾の上位）も一致', () => {
    for (const s of ['\uDC00', 'a\uD83C', '\uD83Cb', '\uDC00\uD800', '\uD83C🍣', 'あ\uD800あ']) {
      for (const fb of fallbacks) {
        expectSameBytes(encode(s, { fallback: fb }), oracleEncode(s, oracle, { fallback: fb }));
      }
    }
  });

  test('モードが異なる文字の混在（0208・0212・半角カナ・ASCII・未対応）', () => {
    const s = 'あｱ丂ｲa漢字ﾝé🍣Āｱ';
    for (const fb of fallbacks) {
      expectSameBytes(encode(s, { fallback: fb }), oracleEncode(s, oracle, { fallback: fb }));
    }
  });

  test('fallback: error は encoding.js と同じメッセージで投げる', () => {
    for (const s of ['a🍣', 'a\uD800', '\u0378', 'あ\u0378']) {
      let expected: unknown;
      try {
        E.convert(s, { to: oracle, from: 'UNICODE', fallback: 'error' });
      } catch (e) {
        expected = e;
      }
      expect(() => encode(s, { fallback: 'error' })).toThrow((expected as Error).message);
    }
  });

  test('1MB 級の入力でも正しく往復する', () => {
    const s = 'あいう漢字ｶﾅ丂ABC'.repeat(70_000);
    const bytes = encode(s);
    expectSameBytes(bytes, oracleEncode(s, oracle));
    expect(decode(bytes)).toBe(s);
  });

  test('空文字列', () => {
    expect(encode('').length).toBe(0);
  });
});

describe('decodeEucjp', () => {
  test('全コード空間（0208・半角カナ・0212）で一致', () => {
    const b = codeSpaceBytes('EUCJP');
    // 1 文字ずつ検証するため、境界ごとに分割する
    expect(decodeEucjp(b)).toBe(oracleDecode(b, 'EUCJP'));
    for (let b1 = 0xa1; b1 <= 0xfe; b1++) {
      for (let b2 = 0xa1; b2 <= 0xfe; b2++) {
        for (const prefix of [[], [0x8f]]) {
          const x = new Uint8Array([...prefix, b1, b2]);
          expect(decodeEucjp(x)).toBe(oracleDecode(x, 'EUCJP'));
        }
      }
    }
  });

  test('単一バイト 0x00〜0xFF を全部', () => {
    for (let b = 0; b <= 0xff; b++) {
      const x = new Uint8Array([b]);
      expect(decodeEucjp(x)).toBe(oracleDecode(x, 'EUCJP'));
    }
  });

  test('先頭バイト 0x80〜0xFF × 2 バイト目 0x00〜0xFF を全部', () => {
    for (let b1 = 0x80; b1 <= 0xff; b1++) {
      for (let b2 = 0; b2 <= 0xff; b2++) {
        const x = new Uint8Array([b1, b2]);
        expect(decodeEucjp(x)).toBe(oracleDecode(x, 'EUCJP'));
      }
    }
  });

  test('0x8F + 任意の 2 バイトを全部', () => {
    for (let b1 = 0; b1 <= 0xff; b1++) {
      for (let b2 = 0; b2 <= 0xff; b2++) {
        const x = new Uint8Array([0x8f, b1, b2]);
        expect(decodeEucjp(x)).toBe(oracleDecode(x, 'EUCJP'));
      }
    }
  });

  test('末尾が先頭バイトだけでも一致', () => {
    for (const b of [[0xa4], [0x8e], [0x8f], [0x8f, 0xb0], [0x41, 0xa4], [0x41, 0x8f, 0xb0]]) {
      expect(decodeEucjp(new Uint8Array(b))).toBe(oracleDecode(new Uint8Array(b), 'EUCJP'));
    }
  });

  test('ランダム入力で一致', () => {
    const pool = [0x8e, 0x8f, 0xa1, 0xa4, 0xb0, 0xdf, 0xfe, 0xff, 0x80, 0x41, 0x00];
    for (const b of randomByteArrays(11, 5000, 64, pool)) {
      expect(decodeEucjp(b)).toBe(oracleDecode(b, 'EUCJP'));
    }
  });

  test('ArrayBuffer と配列も受け付ける', () => {
    expect(decodeEucjp(new Uint8Array([0xa4, 0xa2]).buffer)).toBe('あ');
    expect(decodeEucjp([0xa4, 0xa2])).toBe('あ');
  });
});

describe('長い入力（1024 単位以上）の復号', () => {
  const str = allBmpString().replace(/[^\u3041-\u30f6\u4e00-\u9fff -~]/g, '');

  test('EUC-JP', () => {
    const bytes = oracleEncode(str, 'EUCJP');
    expect(bytes.length).toBeGreaterThan(1024);
    expect(decodeEucjp(bytes)).toBe(oracleDecode(bytes, 'EUCJP'));
  });

  test('JIS', () => {
    const bytes = oracleEncode(str, 'JIS');
    expect(bytes.length).toBeGreaterThan(1024);
    expect(decodeJis(bytes)).toBe(oracleDecode(bytes, 'JIS'));
  });
});

describe('decodeJis', () => {
  test('全コード空間（0208・0212・半角カナ）で一致', () => {
    const b = codeSpaceBytes('JIS');
    expect(decodeJis(b)).toBe(oracleDecode(b, 'JIS'));
  });

  test('各エスケープの内側で 2 バイトの全域を 1 文字ずつ', () => {
    const escapes: number[][] = [
      [0x1b, 0x24, 0x42],
      [0x1b, 0x24, 0x40],
      [0x1b, 0x24, 0x28, 0x44],
    ];
    for (const esc of escapes) {
      for (let b1 = 0x20; b1 <= 0x7f; b1++) {
        for (let b2 = 0; b2 <= 0xff; b2++) {
          const x = new Uint8Array([...esc, b1, b2]);
          expect(decodeJis(x)).toBe(oracleDecode(x, 'JIS'));
        }
      }
    }
  });

  test('単一バイト 0x00〜0xFF を全部（エスケープなし、各エスケープの内側）', () => {
    const escapes: number[][] = [
      [],
      [0x1b, 0x28, 0x42],
      [0x1b, 0x24, 0x42],
      [0x1b, 0x28, 0x49],
      [0x1b, 0x24, 0x28, 0x44],
    ];
    for (const esc of escapes) {
      for (let b = 0; b <= 0xff; b++) {
        const x = new Uint8Array([...esc, b]);
        expect(decodeJis(x)).toBe(oracleDecode(x, 'JIS'));
        const y = new Uint8Array([...esc, b, 0x41]);
        expect(decodeJis(y)).toBe(oracleDecode(y, 'JIS'));
        const z = new Uint8Array([...esc, 0x41, b, 0x42]);
        expect(decodeJis(z)).toBe(oracleDecode(z, 'JIS'));
      }
    }
  });

  test('ESC の次の 2 バイトを全部（未知のシーケンスを含む）', () => {
    for (let a = 0; a <= 0xff; a++) {
      for (let c = 0; c <= 0xff; c++) {
        const x = new Uint8Array([0x1b, a, c, 0x30, 0x21]);
        expect(decodeJis(x)).toBe(oracleDecode(x, 'JIS'));
      }
    }
  });

  test('0x80 以上のバイトが通常モードにあるとき（UTF-8 として解釈される挙動）も一致', () => {
    const cases = [
      [0xe3, 0x81, 0x82],
      [0xc3, 0x41],
      [0xf0, 0x9f],
      [0xe3],
      [0x80, 0x41],
      [0x41, 0xe3, 0x1b, 0x24, 0x42, 0x30, 0x21],
      [0x1b, 0x24, 0x42, 0x30, 0x21, 0x1b, 0x28, 0x42, 0xc3, 0x1b, 0x28, 0x49, 0x31],
    ];
    for (const b of cases)
      expect(decodeJis(new Uint8Array(b))).toBe(oracleDecode(new Uint8Array(b), 'JIS'));
  });

  test('途中で切れたエスケープシーケンスでも一致', () => {
    const cases = [
      [0x1b],
      [0x1b, 0x24],
      [0x1b, 0x24, 0x28],
      [0x1b, 0x24, 0x42],
      [0x1b, 0x24, 0x42, 0x30],
      [0x1b, 0x28, 0x49, 0x31],
      [0x1b, 0x24, 0x28, 0x44],
      [0x1b, 0x24, 0x28, 0x44, 0x22],
      [0x41, 0x1b, 0x1b, 0x1b],
      [0x1b, 0x24, 0x42, 0x1b, 0x28, 0x42],
    ];
    for (const b of cases)
      expect(decodeJis(new Uint8Array(b))).toBe(oracleDecode(new Uint8Array(b), 'JIS'));
  });

  test('ランダム入力で一致（エスケープ多め）', () => {
    const pool = [0x1b, 0x24, 0x28, 0x42, 0x40, 0x44, 0x49, 0x21, 0x30, 0x7e, 0x41, 0x00, 0x5f];
    for (const b of randomByteArrays(21, 5000, 64, pool)) {
      expect(decodeJis(b)).toBe(oracleDecode(b, 'JIS'));
    }
    for (const b of randomByteArrays(22, 2000, 64)) {
      expect(decodeJis(b)).toBe(oracleDecode(b, 'JIS'));
    }
  });

  test('ArrayBuffer と配列も受け付ける', () => {
    expect(decodeJis(new Uint8Array([0x1b, 0x24, 0x42, 0x24, 0x22]).buffer)).toBe('あ');
    expect(decodeJis([0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42])).toBe('あ');
  });
});

describe('表の遅延生成', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  const stub = () => {
    vi.resetModules();
    vi.stubGlobal(
      'TextDecoder',
      class {
        constructor() {
          throw new Error('TextDecoder must not be constructed');
        }
      },
    );
  };

  test('EUC-JP: ASCII と半角カナだけなら表を作らない', async () => {
    stub();
    const mod = await import('../src/codecs/eucjp');
    expect(Array.from(mod.encodeEucjp('abcｱ'))).toEqual([0x61, 0x62, 0x63, 0x8e, 0xb1]);
    expect(mod.decodeEucjp([0x61, 0x8e, 0xb1])).toBe('aｱ');
  });

  test('JIS: ASCII と半角カナだけなら表を作らない', async () => {
    stub();
    const mod = await import('../src/codecs/jis');
    expect(Array.from(mod.encodeJis('aｱ'))).toEqual([
      0x61, 0x1b, 0x28, 0x49, 0x31, 0x1b, 0x28, 0x42,
    ]);
    expect(mod.decodeJis([0x61, 0x1b, 0x28, 0x49, 0x31])).toBe('aｱ');
  });

  // ブラウザモードでは ESM の名前空間を spyOn できず、vi.resetModules も効かない
  test.skipIf(typeof window !== 'undefined')(
    '0212 のデコード表は 0x8F / ESC $ ( D に出会うまで取得しない',
    async () => {
      vi.resetModules();
      const views0212 = await import('../src/_internal/tables/views-0212');
      const spy = vi.spyOn(views0212, 'eucjp0212DecodeTable');
      const spyJis = vi.spyOn(views0212, 'jis0212DecodeTable');
      const euc = await import('../src/codecs/eucjp');
      const jis = await import('../src/codecs/jis');
      euc.decodeEucjp([0xa4, 0xa2]);
      jis.decodeJis([0x1b, 0x24, 0x42, 0x24, 0x22]);
      expect(spy).not.toHaveBeenCalled();
      expect(spyJis).not.toHaveBeenCalled();
      euc.decodeEucjp([0x8f, 0xb0, 0xa1]);
      jis.decodeJis([0x1b, 0x24, 0x28, 0x44, 0x30, 0x21]);
      expect(spy.mock.calls.length + spyJis.mock.calls.length).toBeGreaterThan(0);
    },
  );
});

describe.each(codecs)('$name: フォールバックが多い入力', ({ oracle, encode }) => {
  test('html-entity で 10 万件の未対応文字を正しく変換する', () => {
    const s = '🍣Ā'.repeat(50_000);
    for (const fb of ['html-entity', 'html-entity-hex'] as const) {
      expectSameBytes(encode(s, { fallback: fb }), oracleEncode(s, oracle, { fallback: fb }));
    }
  });

  test.skipIf(typeof window !== 'undefined')(
    '処理時間が入力に対して線形（4 倍の入力で 10 倍未満、最小値で比較）',
    () => {
      const small = '🍣Ā'.repeat(10_000);
      const large = '🍣Ā'.repeat(40_000);
      const best = (s: string) => {
        encode(s, { fallback: 'html-entity' });
        let min = Infinity;
        for (let k = 0; k < 5; k++) {
          const a = performance.now();
          encode(s, { fallback: 'html-entity' });
          min = Math.min(min, performance.now() - a);
        }
        return min;
      };
      const t1 = Math.max(best(small), 0.05);
      const t2 = best(large);
      expect(t2).toBeLessThan(t1 * 10);
    },
  );
});
