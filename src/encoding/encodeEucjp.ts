import type { EncodeOptions } from '../types';
import { assertString } from '../_internal/bytes';
import { eucjpEncode } from '../_internal/eucjp';

/**
 * 文字列を EUC-JP のバイト列にする。JIS X 0208 と JIS X 0212（0x8F）、半角カナ（0x8E）を扱う。
 *
 * 表にない文字は `options.fallback` に従う。表は初めて必要になったときに作る（ASCII と半角カナだけなら作らない）。
 *
 * @param str - 変換する文字列
 * @param options - オプション
 * @param options.fallback - 表にない文字の扱い（`'html-entity'`・`'html-entity-hex'`・`'ignore'`・`'error'`）。省略時は `?`
 * @returns EUC-JP のバイト列
 * @throws {TypeError} `str` が文字列でないとき
 * @throws {Error} `fallback: 'error'` で表にない文字があったとき
 *
 * @example
 * encodeEucjp('あ'); // Uint8Array [0xa4, 0xa2]
 */
export function encodeEucjp(str: string, options?: EncodeOptions): Uint8Array {
  assertString(str);
  return eucjpEncode(str, options?.fallback);
}
