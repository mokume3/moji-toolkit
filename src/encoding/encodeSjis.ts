import type { EncodeOptions } from '../types';
import { assertString } from '../_internal/bytes';
import { sjisEncode } from '../_internal/sjis';

/**
 * 文字列を Shift_JIS（Windows-31J 相当）のバイト列にする。
 *
 * 表にない文字は `options.fallback` に従う。表は初めて必要になったときに作る（ASCII と半角カナだけなら作らない）。
 *
 * @param str - 変換する文字列
 * @param options - オプション
 * @param options.fallback - 表にない文字の扱い（`'html-entity'`・`'html-entity-hex'`・`'ignore'`・`'error'`）。省略時は `?`
 * @returns Shift_JIS のバイト列
 * @throws {TypeError} `str` が文字列でないとき
 * @throws {Error} `fallback: 'error'` で表にない文字があったとき
 *
 * @example
 * encodeSjis('あ'); // Uint8Array [0x82, 0xa0]
 */
export function encodeSjis(str: string, options?: EncodeOptions): Uint8Array {
  assertString(str);
  return sjisEncode(str, options?.fallback);
}
