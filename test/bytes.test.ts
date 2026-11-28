import { expect, test } from 'vitest';
import { createSink, finishSink, pushByte, toBytes, unitsToString } from '../src/_internal/bytes';

// Buffer は Node 専用
test.skipIf(typeof Buffer === 'undefined')('toBytes はオフセット付きビューの範囲だけを読む', () => {
  const buf = new Uint8Array([1, 2, 3, 4, 5, 6]).buffer;
  expect(toBytes(new Uint8Array(buf, 2, 3))).toEqual(new Uint8Array([3, 4, 5]));
  expect(Array.from(toBytes(Buffer.from([9, 8])))).toEqual([9, 8]);
  expect(toBytes(buf)).toEqual(new Uint8Array([1, 2, 3, 4, 5, 6]));
  expect(toBytes([256, 257, Number.NaN, -1])).toEqual(new Uint8Array([0, 1, 0, 255]));
});

test('toBytes は Uint8Array をコピーしない', () => {
  const u = new Uint8Array([1, 2]);
  expect(toBytes(u)).toBe(u);
});

test('unitsToString は 200,000 単位でもスタックを溢れさせない', () => {
  const u = new Uint16Array(200_000).fill(0x3042);
  expect(unitsToString(u, u.length)).toBe('あ'.repeat(200_000));
});

test('unitsToString は length までだけを文字列にする', () => {
  const u = new Uint16Array([0x41, 0x42, 0x43]);
  expect(unitsToString(u, 2)).toBe('AB');
  expect(unitsToString(u, 0)).toBe('');
});

test('pushByte は容量不足で拡張する', () => {
  const s = createSink(2);
  for (let i = 0; i < 100; i++) pushByte(s, i);
  expect(s.len).toBe(100);
  expect(s.buf.length).toBeGreaterThanOrEqual(100);
  expect(Array.from(finishSink(s))).toEqual(Array.from({ length: 100 }, (_, i) => i));
});

test('createSink(0) でも push できる', () => {
  const s = createSink(0);
  pushByte(s, 7);
  expect(finishSink(s)).toEqual(new Uint8Array([7]));
});

test('finishSink は内部バッファと別の配列を返す', () => {
  const s = createSink(4);
  pushByte(s, 1);
  pushByte(s, 2);
  const out = finishSink(s);
  expect(out).toEqual(new Uint8Array([1, 2]));
  expect(out.buffer).not.toBe(s.buf.buffer);
  out[0] = 99;
  expect(s.buf[0]).toBe(1);
  expect(out.length).toBe(2);
});
