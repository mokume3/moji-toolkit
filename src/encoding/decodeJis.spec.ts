import { afterEach, describe, expect, test, vi } from 'vitest';
import { longKanaString, stubTextDecoderToThrow } from '../../test/helpers/encoding';
import {
  codeSpaceBytes,
  oracleDecode,
  oracleEncode,
  randomByteArrays,
} from '../../test/helpers/oracle';
import { decodeJis } from './decodeJis';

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

test('長い入力（1024 単位以上）の復号', () => {
  const bytes = oracleEncode(longKanaString(false), 'JIS');
  expect(bytes.length).toBeGreaterThan(1024);
  expect(decodeJis(bytes)).toBe(oracleDecode(bytes, 'JIS'));
});

describe('表の遅延生成', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  test('JIS: ASCII と半角カナだけなら表を作らない', async () => {
    stubTextDecoderToThrow();
    const mod = await import('./decodeJis');
    expect(mod.decodeJis([0x61, 0x1b, 0x28, 0x49, 0x31])).toBe('aｱ');
  });

  // ブラウザモードでは ESM の名前空間を spyOn できず、vi.resetModules も効かない
  test.skipIf(typeof window !== 'undefined')(
    '0212 のデコード表は ESC $ ( D に出会うまで取得しない',
    async () => {
      vi.resetModules();
      const views0212 = await import('../_internal/tables/views-0212');
      const spy = vi.spyOn(views0212, 'jis0212DecodeTable');
      const mod = await import('./decodeJis');
      mod.decodeJis([0x1b, 0x24, 0x42, 0x24, 0x22]);
      expect(spy).not.toHaveBeenCalled();
      mod.decodeJis([0x1b, 0x24, 0x28, 0x44, 0x30, 0x21]);
      expect(spy.mock.calls.length).toBeGreaterThan(0);
    },
  );
});

test('JSDoc の例', () => {
  expect(decodeJis(new Uint8Array([0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42]))).toBe('あ');
});
