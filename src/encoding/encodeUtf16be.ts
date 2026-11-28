import type { Utf16EncodeOptions } from '../types';
import { encodeUnits } from '../_internal/utf16';

/**
 * 文字列を BOM なしの UTF-16BE のバイト列にする。
 *
 * `options.bom` は無視される（encoding.js と同じ）。
 *
 * @param str - 変換する文字列
 * @param options - encoding.js と同じ形で受け取るが、使わない
 * @returns BOM なしの UTF-16BE のバイト列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * encodeUtf16be('A'); // Uint8Array [0x00, 0x41]
 */
// oxlint-disable-next-line no-unused-vars -- encoding.js と同じ形で options を受け取れるようにしている
export function encodeUtf16be(str: string, options?: Utf16EncodeOptions): Uint8Array {
  return encodeUnits(str, false, false);
}
