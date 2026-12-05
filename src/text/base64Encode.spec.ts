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
  const bytes = Uint8Array.of(0x41, 0x42, 0x43, 0x44);
  Object.defineProperty(bytes, 'toBase64', {
    value: () => {
      throw new TypeError('detached');
    },
  });
  expect(base64Encode(bytes)).toBe('QUJDRA==');
});
