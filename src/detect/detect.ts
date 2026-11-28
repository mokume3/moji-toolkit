import { toBytes } from '../_internal/bytes';
import {
  scanAscii,
  scanBinary,
  scanEucjp,
  scanJis,
  scanSjis,
  scanUtf16,
  scanUtf16be,
  scanUtf16le,
  scanUtf32,
  scanUtf8,
} from '../_internal/detect';
import type { BytesInput, DetectedEncoding } from '../types';

const DEFAULT_ORDER: readonly DetectedEncoding[] = [
  'UTF32',
  'UTF16',
  'BINARY',
  'ASCII',
  'JIS',
  'UTF8',
  'EUCJP',
  'SJIS',
];

// 空入力は呼び出し元で除いてあるので、走査関数を直接呼ぶ
function test(name: DetectedEncoding, d: Uint8Array): boolean {
  switch (name) {
    case 'UTF32':
      return scanUtf32(d);
    case 'UTF16':
      return scanUtf16(d);
    case 'UTF16BE':
      return scanUtf16be(d);
    case 'UTF16LE':
      return scanUtf16le(d);
    case 'BINARY':
      return scanBinary(d);
    case 'ASCII':
      return scanAscii(d);
    case 'JIS':
      return scanJis(d);
    case 'UTF8':
      return scanUtf8(d);
    case 'EUCJP':
      return scanEucjp(d);
    case 'SJIS':
      return scanSjis(d);
    default:
      throw new Error('Undefined encoding: ' + name);
  }
}

/**
 * 候補を順に試し、最初に当てはまった文字コード名を返す。
 *
 * 空入力・該当なしは false を返す。null / undefined も encoding.js と同じく false（空入力扱い）。
 * encoding.js は既定順の末尾に UNICODE を持ち、どれにも当たらない入力で 'UNICODE' を返すが、
 * moji-toolkit は UNICODE を提供しないので、その場合は false になる。
 *
 * @param bytes - 調べるバイト列（Uint8Array・ArrayBuffer・数値配列）
 * @param candidates - 試す文字コード名を優先順に並べた配列。省略時は UTF32, UTF16, BINARY, ASCII, JIS, UTF8, EUCJP, SJIS の順
 * @returns 最初に当てはまった文字コード名。なければ false
 * @throws {TypeError} `bytes` がバイト列として扱えないとき（null / undefined は除く）
 * @throws {TypeError} candidates が配列でないとき
 * @throws {Error} candidates に未知の文字コード名があり、そこまで試したとき
 *
 * @example
 * detect(new Uint8Array([0x82, 0xa0])); // 'SJIS'
 * detect(new Uint8Array([0xe3, 0x81, 0x82]), ['SJIS', 'UTF8']); // 'UTF8'
 * detect(new Uint8Array()); // false
 */
export function detect(
  bytes: BytesInput,
  candidates: readonly DetectedEncoding[] = DEFAULT_ORDER,
): DetectedEncoding | false {
  // encoding.js と同じく null / undefined は false（空入力扱い）
  if (bytes == null) return false;
  if (!Array.isArray(candidates)) {
    throw new TypeError(
      "moji-toolkit: detect candidates must be an array of encoding names such as ['SJIS', 'UTF8'].",
    );
  }
  const data = toBytes(bytes);
  if (data.length === 0) return false;
  for (let i = 0; i < candidates.length; i++) {
    if (test(candidates[i], data)) return candidates[i];
  }
  return false;
}
