import { afterEach, describe, expect, test, vi } from 'vitest';
import { longKanaString, stubTextDecoderToThrow } from '../../test/helpers/encoding';
import {
  codeSpaceBytes,
  oracleDecode,
  oracleEncode,
  randomByteArrays,
} from '../../test/helpers/oracle';
import { decodeEucjp } from './decodeEucjp';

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

test('長い入力（1024 単位以上）の復号', () => {
  const bytes = oracleEncode(longKanaString(false), 'EUCJP');
  expect(bytes.length).toBeGreaterThan(1024);
  expect(decodeEucjp(bytes)).toBe(oracleDecode(bytes, 'EUCJP'));
});

describe('表の遅延生成', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  test('EUC-JP: ASCII と半角カナだけなら表を作らない', async () => {
    stubTextDecoderToThrow();
    const mod = await import('./decodeEucjp');
    expect(mod.decodeEucjp([0x61, 0x8e, 0xb1])).toBe('aｱ');
  });

  // ブラウザモードでは ESM の名前空間を spyOn できず、vi.resetModules も効かない
  test.skipIf(typeof window !== 'undefined')(
    '0212 のデコード表は 0x8F に出会うまで取得しない',
    async () => {
      vi.resetModules();
      const views0212 = await import('../_internal/tables/views-0212');
      const spy = vi.spyOn(views0212, 'eucjp0212DecodeTable');
      const mod = await import('./decodeEucjp');
      mod.decodeEucjp([0xa4, 0xa2]);
      expect(spy).not.toHaveBeenCalled();
      mod.decodeEucjp([0x8f, 0xb0, 0xa1]);
      expect(spy.mock.calls.length).toBeGreaterThan(0);
    },
  );
});

test('JSDoc の例', () => {
  expect(decodeEucjp(new Uint8Array([0xa4, 0xa2]))).toBe('あ');
});
