import { toBytes } from '../_internal/bytes';
import type { BytesInput, DetectedEncoding } from '../types';
import {
  isAscii,
  isBinary,
  isEucjp,
  isJis,
  isSjis,
  isUtf16,
  isUtf16be,
  isUtf16le,
  isUtf32,
  isUtf8,
} from './is';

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

function test(name: DetectedEncoding, bytes: Uint8Array): boolean {
  switch (name) {
    case 'UTF32':
      return isUtf32(bytes);
    case 'UTF16':
      return isUtf16(bytes);
    case 'UTF16BE':
      return isUtf16be(bytes);
    case 'UTF16LE':
      return isUtf16le(bytes);
    case 'BINARY':
      return isBinary(bytes);
    case 'ASCII':
      return isAscii(bytes);
    case 'JIS':
      return isJis(bytes);
    case 'UTF8':
      return isUtf8(bytes);
    case 'EUCJP':
      return isEucjp(bytes);
    case 'SJIS':
      return isSjis(bytes);
    default:
      throw new Error('Undefined encoding: ' + name);
  }
}

/** 候補を順に試し、最初に当てはまった文字コード名を返す。空入力・該当なしは false */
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
