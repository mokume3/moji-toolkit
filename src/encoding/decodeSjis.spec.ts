import { afterEach, describe, expect, test, vi } from 'vitest';
import { longKanaString, stubTextDecoderToThrow } from '../../test/helpers/encoding';
import { oracleDecode, oracleEncode, randomByteArrays } from '../../test/helpers/oracle';
import { decodeSjis } from './decodeSjis';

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
  const str = longKanaString(true);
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

describe('表の遅延生成', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  test('ASCII だけなら表を作らない', async () => {
    stubTextDecoderToThrow();
    const mod = await import('./decodeSjis');
    expect(mod.decodeSjis([0x61])).toBe('a');
    expect(mod.decodeSjis([0xb1])).toBe('ｱ');
  });
});

test('JSDoc の例', () => {
  expect(decodeSjis(new Uint8Array([0x82, 0xa0]))).toBe('あ');
});
