import * as vm from 'node:vm';
import { expect, test } from 'vitest';
import { decodeUtf8, urlEncode } from '../src/index';

// 別レルム（vm / iframe）の ArrayBuffer は instanceof では判定できない（node:vm を使うので Node 専用）
test('vm で作った ArrayBuffer をバイト列として読む', () => {
  const ab = vm.runInNewContext(
    'const b = new ArrayBuffer(3); new Uint8Array(b).set([0x61, 0x62, 0x63]); b',
  );
  expect(ab instanceof ArrayBuffer).toBe(false);
  expect(decodeUtf8(ab)).toBe('abc');
  expect(urlEncode(ab)).toBe('abc');
});
