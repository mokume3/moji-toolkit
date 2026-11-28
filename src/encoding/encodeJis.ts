import { assertString } from '../_internal/bytes';
import { jisEncode } from '../_internal/jis';
import type { EncodeOptions } from '../types';

/**
 * 文字列を ISO-2022-JP 系の JIS（エスケープ付き 7 ビット）のバイト列にする。
 *
 * JIS X 0208（ESC $ B）・JIS X 0212（ESC $ ( D）・半角カナ（ESC ( I）を切り替えて書き出し、
 * 終わりは ASCII（ESC ( B）に戻す。表にない文字は `options.fallback` に従う。
 *
 * @param str - 変換する文字列
 * @param options - オプション
 * @param options.fallback - 表にない文字の扱い（`'html-entity'`・`'html-entity-hex'`・`'ignore'`・`'error'`）。省略時は `?`
 * @returns JIS のバイト列
 * @throws {TypeError} `str` が文字列でないとき
 * @throws {Error} `fallback: 'error'` で表にない文字があったとき
 *
 * @example
 * encodeJis('あ'); // Uint8Array [0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42]
 */
export function encodeJis(str: string, options?: EncodeOptions): Uint8Array {
  assertString(str);
  return jisEncode(str, options?.fallback);
}
