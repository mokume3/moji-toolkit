import type { Utf16EncodeOptions } from '../types';
import { encodeUnits } from '../_internal/utf16';

/**
 * 文字列を UTF-16 のバイト列にする。BOM なしのときは BE。
 *
 * @param str - 変換する文字列
 * @param options - オプション
 * @param options.bom - `true` または `'BE'` で BE の BOM、`'LE'` で LE の BOM を付ける。先頭が `B` / `b` なら BE、
 *   それ以外の文字列は LE、文字列以外の真値は BE として扱う（encoding.js と同じ）
 * @returns UTF-16 のバイト列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * encodeUtf16('A'); // Uint8Array [0x00, 0x41]
 * encodeUtf16('A', { bom: true }); // Uint8Array [0xfe, 0xff, 0x00, 0x41]
 * encodeUtf16('A', { bom: 'LE' }); // Uint8Array [0xff, 0xfe, 0x41, 0x00]
 */
export function encodeUtf16(str: string, options?: Utf16EncodeOptions): Uint8Array {
  const bom = options && options.bom;
  if (!bom) return encodeUnits(str, false, false);
  const kind = typeof bom === 'string' ? bom : 'BE';
  return encodeUnits(str, kind.charAt(0).toUpperCase() !== 'B', true);
}
