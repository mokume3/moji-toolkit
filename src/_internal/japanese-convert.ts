import type { BytesInput } from '../types';
import { toBytes } from './bytes';

/** 表せない文字の代わりに書く '?' */
export const FALLBACK_CHARACTER = 63;

// 範囲外の読み取りは undefined になり、算術では NaN → 書き込み時に 0 になる（encoding.js と同じ挙動）
export function at(data: Uint8Array, i: number): number {
  return data[i] as number;
}

/** JIS から SJIS / EUC-JP への変換（エスケープ区間を読み分ける） */
export function jisConvert(input: BytesInput, mode: 'sjis' | 'eucjp'): Uint8Array {
  const data = toBytes(input);
  const len = data.length;
  const results = new Uint8Array(mode === 'sjis' ? len : len * 2);
  let index = 0;
  let n = 0;

  for (let i = 0; i < len; i++) {
    while (data[i] === 0x1b) {
      if (
        (data[i + 1] === 0x24 && data[i + 2] === 0x42) ||
        (data[i + 1] === 0x24 && data[i + 2] === 0x40)
      ) {
        index = 1;
      } else if (data[i + 1] === 0x28 && data[i + 2] === 0x49) {
        index = 2;
      } else if (data[i + 1] === 0x24 && data[i + 2] === 0x28 && data[i + 3] === 0x44) {
        index = 3;
        i++;
      } else {
        index = 0;
      }
      i += 3;
      if (data[i] === undefined) return results.slice(0, n);
    }

    if (mode === 'sjis') {
      if (index === 1) {
        let b1 = at(data, i);
        let b2 = at(data, ++i);
        if (b1 & 0x01) {
          b1 >>= 1;
          if (b1 < 0x2f) b1 += 0x71;
          else b1 -= 0x4f;
          if (b2 > 0x5f) b2 += 0x20;
          else b2 += 0x1f;
        } else {
          b1 >>= 1;
          if (b1 <= 0x2f) b1 += 0x70;
          else b1 -= 0x50;
          b2 += 0x7e;
        }
        results[n++] = b1 & 0xff;
        results[n++] = b2 & 0xff;
      } else if (index === 2) {
        results[n++] = (at(data, i) + 0x80) & 0xff;
      } else if (index === 3) {
        // Shift_JIS では JIS X 0212 を表せない
        results[n++] = FALLBACK_CHARACTER;
      } else {
        results[n++] = at(data, i) & 0xff;
      }
    } else if (index === 1) {
      results[n++] = (at(data, i) + 0x80) & 0xff;
      results[n++] = (at(data, ++i) + 0x80) & 0xff;
    } else if (index === 2) {
      results[n++] = 0x8e;
      results[n++] = (at(data, i) + 0x80) & 0xff;
    } else if (index === 3) {
      results[n++] = 0x8f;
      results[n++] = (at(data, i) + 0x80) & 0xff;
      results[n++] = (at(data, ++i) + 0x80) & 0xff;
    } else {
      results[n++] = at(data, i) & 0xff;
    }
  }
  return results.slice(0, n);
}
