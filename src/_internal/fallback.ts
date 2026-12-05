import type { Fallback } from '../types';
import { pushByte, type ByteSink } from './bytes';
import { utf8BytesOf } from './utf8';

/**
 * 不正な UTF-8 の列の代わりに文字列へ置いた目印（孤立した下位サロゲート）を書き出す関数。
 * UTF-8 → SJIS などの直接変換だけが渡す（`_internal/from-utf8.ts`）
 */
export type RawFallback = (sink: ByteSink) => void;

/** 変換先に存在しない 1 コードポイントの代替を書き出す（encoding.js の handleFallback と同じ） */
export function writeFallback(
  sink: ByteSink,
  cp: number,
  fallback: Fallback | undefined,
  raw?: RawFallback,
): void {
  if (raw !== undefined && cp >= 0xdc00 && cp <= 0xdfff) {
    raw(sink);
    return;
  }
  switch (fallback) {
    case undefined:
      pushByte(sink, 0x3f);
      return;
    case 'html-entity':
    case 'html-entity-hex': {
      const entity =
        '&#' + (fallback === 'html-entity' ? cp.toString(10) : 'x' + cp.toString(16)) + ';';
      for (let i = 0; i < entity.length; i++) pushByte(sink, entity.charCodeAt(i));
      return;
    }
    case 'error':
      throw new Error('Character cannot be represented: [' + utf8BytesOf(cp).join(', ') + ']');
    case 'ignore':
    default:
      // 'ignore' と、未知の値（encoding.js の handleFallback も何も書かない）
      return;
  }
}
