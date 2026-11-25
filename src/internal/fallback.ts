import type { Fallback } from '../types';
import { utf8BytesOf } from '../codecs/utf8';
import { pushByte, type ByteSink } from './bytes';

/** 変換先に存在しない 1 コードポイントの代替を書き出す（encoding.js の handleFallback と同じ） */
export function writeFallback(sink: ByteSink, cp: number, fallback: Fallback | undefined): void {
  switch (fallback) {
    case undefined:
      pushByte(sink, 0x3f);
      return;
    case 'html-entity':
    case 'html-entity-hex': {
      const entity = '&#' + (fallback === 'html-entity' ? cp.toString(10) : 'x' + cp.toString(16)) + ';';
      for (let i = 0; i < entity.length; i++) pushByte(sink, entity.charCodeAt(i));
      return;
    }
    case 'error':
      throw new Error('Character cannot be represented: [' + utf8BytesOf(cp).join(', ') + ']');
    default:
      // 'ignore' と、未知の値（encoding.js の handleFallback も何も書かない）
      return;
  }
}
