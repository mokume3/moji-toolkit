import { afterEach, describe, expect, test, vi } from 'vitest';
import { oracleConvert } from './helpers/convert';
import { bytesMismatch, oracleDecode, oracleEncode } from './helpers/oracle';
import { restoreInstalledTablesAfterEach } from './helpers/tables';

// 組み込みの TextDecoder / TextEncoder / String.prototype.isWellFormed が使えない環境でも、
// 長い入力を自前の処理で同じ結果に変換できるか。モジュールが組み込みを最初の利用時に覚えるので、毎回読み直す
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});
restoreInstalledTablesAfterEach();

const str = 'あいう漢字ｱｲｳ abc🍣'.repeat(100);
const bytes = new TextEncoder().encode(str);

const unavailable = {
  未定義: undefined,
  コンストラクタが例外を投げる: class {
    constructor() {
      throw new Error('unavailable');
    }
  },
};

describe.each(Object.entries(unavailable))('TextDecoder が%s', (_, stub) => {
  test('decodeUtf8', async () => {
    vi.stubGlobal('TextDecoder', stub);
    const { decodeUtf8 } = await import('../src/encoding/decodeUtf8');
    expect(decodeUtf8(bytes)).toBe(oracleDecode(bytes, 'UTF8'));
  });

  test('detect', async () => {
    vi.stubGlobal('TextDecoder', stub);
    const { detect } = await import('../src/detect/detect');
    const withEsc = Uint8Array.from([...bytes, 0x1b, ...bytes]);
    expect(detect(bytes)).toBe('UTF8');
    expect(detect(bytes, ['UTF8'])).toBe('UTF8');
    expect(detect(withEsc, ['UTF8'])).toBe(false);
  });

  test('utf8ToSjis（変換表は同梱表から作る）', async () => {
    const { installTables } = await import('../src/tables');
    installTables();
    vi.stubGlobal('TextDecoder', stub);
    const { utf8ToSjis } = await import('../src/convert/utf8ToSjis');
    expect(bytesMismatch(utf8ToSjis(bytes), oracleConvert(bytes, 'UTF8', 'SJIS'))).toBeNull();
  });
});

describe.each(Object.entries(unavailable))('TextEncoder が%s', (_, stub) => {
  test('encodeUtf8', async () => {
    vi.stubGlobal('TextEncoder', stub);
    const { encodeUtf8 } = await import('../src/encoding/encodeUtf8');
    expect(bytesMismatch(encodeUtf8(str), oracleEncode(str, 'UTF8'))).toBeNull();
  });
});

test('String.prototype.isWellFormed がなくても encodeUtf8 は一致する', async () => {
  const proto = String.prototype as { isWellFormed?: unknown };
  const original = proto.isWellFormed;
  proto.isWellFormed = undefined;
  try {
    const { encodeUtf8 } = await import('../src/encoding/encodeUtf8');
    expect(bytesMismatch(encodeUtf8(str), oracleEncode(str, 'UTF8'))).toBeNull();
  } finally {
    proto.isWellFormed = original;
  }
});

test('TextDecoder が SharedArrayBuffer 上の列を拒んでも decodeUtf8 は一致する', async () => {
  const sab = new SharedArrayBuffer(bytes.length);
  new Uint8Array(sab).set(bytes);
  const { decodeUtf8 } = await import('../src/encoding/decodeUtf8');
  vi.spyOn(TextDecoder.prototype, 'decode').mockImplementation(() => {
    throw new TypeError('The provided ArrayBufferView value must not be shared.');
  });
  expect(decodeUtf8(new Uint8Array(sab))).toBe(oracleDecode(bytes, 'UTF8'));
});
