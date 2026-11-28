import { eucjpEncode } from '../_internal/eucjp';
import { fromUtf8 } from '../_internal/from-utf8';
import type { BytesInput, EncodeOptions } from '../types';

/**
 * UTF-8 のバイト列を EUC-JP のバイト列に変換する。
 *
 * encoding.js の `convert` に `from: 'UTF8'` を渡した場合と同じ結果を返す。不正な UTF-8 の列は
 * 丸ごと 1 つの「表せない文字」として `fallback` に従って扱う。
 *
 * @param bytes - UTF-8 のバイト列（`Uint8Array`・`number[]`・`ArrayBuffer`）
 * @param options - `fallback`: EUC-JP に表せない文字の扱い（`'html-entity'`・`'html-entity-hex'`・`'ignore'`・`'error'`）
 * @returns EUC-JP のバイト列（新しい `Uint8Array`）
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 * @throws {Error} `fallback: 'error'` で表にない文字があったとき
 *
 * @example
 * utf8ToEucjp(new Uint8Array([0xe3, 0x81, 0x82])); // Uint8Array [0xa4, 0xa2]
 */
export function utf8ToEucjp(bytes: BytesInput, options?: EncodeOptions): Uint8Array {
  return fromUtf8(bytes, options, eucjpEncode);
}
