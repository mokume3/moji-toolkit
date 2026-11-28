import { describe, expect, test } from 'vitest';
import { detect } from '../src/detect/detect';
import type { DetectedEncoding } from '../src/types';
import { oracleDetect } from './helpers/detect';
import { oracleEncode } from './helpers/oracle';

// detect は、長い入力（256 バイト以上）の UTF8 の判定に組み込みの TextDecoder を使い、
// UTF32・UTF16・BINARY の全体の走査を 1 回にまとめる（_internal/detect.ts の scanClasses）。
// 乱数の入力（detectInputs）は短いので、経路が切り替わる長い入力で encoding.js と一致するかをここで確かめる
const text = '日本語のテキスト、ｶﾀｶﾅ と ASCII を混ぜる。'.repeat(20);
const utf8 = oracleEncode(text, 'UTF8');

function join(...parts: (Uint8Array | number[])[]): Uint8Array {
  return Uint8Array.from(parts.flatMap((p) => Array.from(p)));
}

const inputs: [string, Uint8Array][] = [
  ['UTF-8', utf8],
  ['UTF-8（BOM 付き）', join([0xef, 0xbb, 0xbf], utf8)],
  ['UTF-8 の途中に ESC', join(utf8, [0x1b], utf8)],
  ['UTF-8 の途中に JIS のエスケープ', join(utf8, [0x1b, 0x24, 0x42], utf8)],
  ['UTF-8 の途中に 0x00', join(utf8, [0x00], utf8)],
  ['UTF-8 の途中に 0x01', join(utf8, [0x01], utf8)],
  ['UTF-8 の途中に 0x00 が 3 つ', join(utf8, [0x00, 0x00, 0x00, 0x41], utf8)],
  ['UTF-8 の末尾に不正なバイト', join(utf8, [0xff])],
  ['UTF-8 の末尾に単独の継続バイト', join(utf8, [0x80])],
  ['UTF-8 の末尾で切れた列', join(utf8, [0xe3, 0x81])],
  ['UTF-8 の冗長な表現', join(utf8, [0xc0, 0x80], utf8)],
  ['UTF-8 で符号化したサロゲート', join(utf8, [0xed, 0xa0, 0x80], utf8)],
  ['ASCII', oracleEncode('abc '.repeat(100), 'UTF8')],
  ['ASCII と ESC', join(oracleEncode('abc '.repeat(100), 'UTF8'), [0x1b, 0x28, 0x42])],
  ['SJIS', oracleEncode(text, 'SJIS')],
  ['EUC-JP', oracleEncode(text, 'EUCJP')],
  ['JIS', oracleEncode(text, 'JIS')],
  ['UTF-16（BOM 付き）', oracleEncode(text, 'UTF16', { bom: true })],
  ['UTF-16BE', oracleEncode(text, 'UTF16BE')],
  ['UTF-16LE', oracleEncode(text, 'UTF16LE')],
  ['UTF-32 風（0x00 が 3 つ並ぶ）', join(...Array.from({ length: 100 }, () => [0, 0, 0, 0x41]))],
];

const names: DetectedEncoding[] = [
  'UTF32',
  'UTF16',
  'UTF16BE',
  'UTF16LE',
  'BINARY',
  'ASCII',
  'JIS',
  'UTF8',
  'EUCJP',
  'SJIS',
];
const orders: (readonly DetectedEncoding[] | undefined)[] = [
  undefined,
  ...names.map((n) => [n]),
  ['UTF8', 'UTF32'],
  ['UTF8', 'BINARY'],
  ['SJIS', 'UTF8'],
  ['UTF16LE', 'UTF16BE', 'UTF8'],
];

describe('detect は長い入力で encoding.js と一致', () => {
  test.each(inputs)('%s', (_, b) => {
    expect(b.length).toBeGreaterThanOrEqual(256);
    for (const c of orders) {
      expect(detect(b, c), `候補: ${c ? c.join(', ') : '既定順'}`).toBe(oracleDetect(b, c));
    }
  });
});
