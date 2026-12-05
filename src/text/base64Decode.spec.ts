import { expect, test } from 'vitest';
import { E, randomByteArrays } from '../../test/helpers/oracle';
import { base64Decode } from './base64Decode';

test('base64Decode は正解と一致', () => {
  for (const bytes of randomByteArrays(1, 500, 64)) {
    const s = E.base64Encode(Array.from(bytes));
    expect(base64Decode(s)).toEqual(Uint8Array.from(E.base64Decode(s)));
  }
});

test('base64Decode は不正な文字・パディング・空白入りでも一致', () => {
  for (const s of [
    'QQ==',
    'QUI=',
    'QU\nJD',
    '!!QQ==',
    'Q',
    'QUJD====',
    '=',
    'あQQ==',
    'QU!',
    'QUJ!',
  ]) {
    expect(base64Decode(s)).toEqual(Uint8Array.from(E.base64Decode(s)));
  }
});

test('空入力', () => {
  expect(base64Decode('')).toEqual(new Uint8Array());
});

test('base64Decode は ASCII 以外の文字を読み飛ばす', () => {
  for (const s of ['QŁQ==', 'QU　JD', '０QUJD', 'QUJD\ud800']) {
    expect(base64Decode(s)).toEqual(Uint8Array.from(E.base64Decode(s)));
  }
});
