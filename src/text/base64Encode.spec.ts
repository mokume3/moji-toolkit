import { expect, test } from 'vitest';
import { E, randomByteArrays } from '../../test/helpers/oracle';
import { base64Encode } from './base64Encode';

test('base64Encode は正解と一致', () => {
  for (const bytes of randomByteArrays(1, 500, 64)) {
    expect(base64Encode(bytes)).toBe(E.base64Encode(Array.from(bytes)));
  }
});

test('空入力', () => {
  expect(base64Encode([])).toBe('');
});

test('base64Encode は長い入力でも正解と一致', () => {
  for (const bytes of randomByteArrays(2, 20, 3000)) {
    expect(base64Encode(bytes)).toBe(E.base64Encode(Array.from(bytes)));
  }
});

test('base64Encode は組み込みの toBase64 がない環境でも正解と一致', () => {
  const proto = Uint8Array.prototype as { toBase64?: unknown };
  const saved = Object.getOwnPropertyDescriptor(proto, 'toBase64');
  delete proto.toBase64;
  try {
    for (const bytes of [...randomByteArrays(3, 300, 64), ...randomByteArrays(4, 20, 3000)]) {
      expect(base64Encode(bytes)).toBe(E.base64Encode(Array.from(bytes)));
    }
    expect(base64Encode([])).toBe('');
  } finally {
    if (saved) Object.defineProperty(proto, 'toBase64', saved);
  }
});

test('base64Encode は toBase64 が投げたときも自前の書き出しで返す', () => {
  const proto = Uint8Array.prototype as { toBase64?: unknown };
  const saved = Object.getOwnPropertyDescriptor(proto, 'toBase64');
  Object.defineProperty(proto, 'toBase64', {
    configurable: true,
    writable: true,
    value: () => {
      throw new TypeError('detached');
    },
  });
  try {
    expect(base64Encode(Uint8Array.of(0x41, 0x42, 0x43, 0x44))).toBe('QUJDRA==');
  } finally {
    if (saved) Object.defineProperty(proto, 'toBase64', saved);
    else delete proto.toBase64;
  }
});

test('base64Encode は toBase64 を上書きしたサブクラスでも標準の Base64 を返す', () => {
  class Url extends Uint8Array {
    toBase64(): string {
      return 'overridden';
    }
  }
  const bytes = new Url([0xfb, 0xff, 0xbf]);
  expect(base64Encode(bytes)).toBe('+/+/');
  const own = Uint8Array.of(0xfb, 0xff);
  Object.defineProperty(own, 'toBase64', { value: () => 'own' });
  expect(base64Encode(own)).toBe('+/8=');
});
