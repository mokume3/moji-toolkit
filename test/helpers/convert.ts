import { bytesMismatch, E, allBmpString, codeSpaceBytes, randomByteArrays } from './oracle';
import {
  allThreeByteSequences,
  allTwoByteSequences,
  sampledFourByteSequences,
  utf8Pool,
} from './utf8-sequences';

export type ConvertName = 'SJIS' | 'EUCJP' | 'JIS' | 'UTF8' | 'UTF16' | 'UTF16BE' | 'UTF16LE';

type Convert = (bytes: Uint8Array, options?: never) => Uint8Array;
type ConvertWithOptions = (bytes: Uint8Array, options?: object) => Uint8Array;

/** encoding.js の `convert` でバイト列を変換した結果 */
export function oracleConvert(
  bytes: Uint8Array,
  from: ConvertName,
  to: ConvertName,
  options: object = {},
): Uint8Array {
  return Uint8Array.from(E.convert(Array.from(bytes), { from, to, type: 'array', ...options }));
}

/** 結果か、encoding.js が投げたエラーを `'ERR ' + メッセージ` にした文字列 */
export function oracleOrError(
  bytes: Uint8Array,
  from: ConvertName,
  to: ConvertName,
  options: object,
): Uint8Array | string {
  try {
    return oracleConvert(bytes, from, to, options);
  } catch (e) {
    return 'ERR ' + (e as Error).message;
  }
}

/** 結果か、投げたエラーを `'ERR ' + メッセージ` にした文字列 */
export function runOrError(fn: () => Uint8Array): Uint8Array | string {
  try {
    return fn();
  } catch (e) {
    return 'ERR ' + (e as Error).message;
  }
}

/** 結果（バイト列またはエラー文字列）が違えばその説明、同じなら `null` */
export function resultMismatch(
  actual: Uint8Array | string,
  expected: Uint8Array | string,
): string | null {
  if (typeof actual === 'string' || typeof expected === 'string') {
    return actual === expected ? null : `actual: ${String(actual)}\nexpected: ${String(expected)}`;
  }
  return bytesMismatch(actual, expected);
}

/** SJIS・EUC-JP・JIS どうしの変換が、全コード空間とランダム入力で encoding.js と一致するか */
export function japaneseConvertMismatch(
  f: Convert,
  from: 'SJIS' | 'EUCJP' | 'JIS',
  to: 'SJIS' | 'EUCJP' | 'JIS',
): string | null {
  const inputs = [
    codeSpaceBytes(from),
    ...randomByteArrays(
      4,
      3000,
      48,
      [0x1b, 0x24, 0x28, 0x42, 0x49, 0x44, 0x81, 0x9f, 0xe0, 0xfc, 0x8e, 0x8f, 0xa1, 0xfe],
    ),
  ];
  for (const b of inputs) {
    const diff = bytesMismatch(f(b), oracleConvert(b, from, to));
    if (diff !== null) return diff;
  }
  return null;
}

const fallbackOptions = [undefined, 'html-entity', 'html-entity-hex', 'ignore'] as const;
const allFallbacks = [...fallbackOptions, 'error'] as const;

/** UTF-8 → SJIS 系: 正しい UTF-8（全 BMP と補助面）の一致 */
export function utf8ValidMismatch(f: ConvertWithOptions, to: ConvertName): string | null {
  const b = new TextEncoder().encode(allBmpString() + '😀𠮷');
  for (const fallback of fallbackOptions) {
    const diff = bytesMismatch(f(b, { fallback }), oracleConvert(b, 'UTF8', to, { fallback }));
    if (diff !== null) return diff;
  }
  return null;
}

/** UTF-8 → SJIS 系: 2・3 バイトの列のすべてと 4 バイトの列の代表の一致 */
export function utf8SequencesMismatch(f: ConvertWithOptions, to: ConvertName): string | null {
  for (const b of [allTwoByteSequences(), allThreeByteSequences(), sampledFourByteSequences()]) {
    for (const fallback of fallbackOptions) {
      const diff = bytesMismatch(f(b, { fallback }), oracleConvert(b, 'UTF8', to, { fallback }));
      if (diff !== null) return diff;
    }
  }
  return null;
}

/** UTF-8 → SJIS 系: ランダムな入力・途中で切れた列の一致（fallback のすべて、error のメッセージも） */
export function utf8RandomMismatch(f: ConvertWithOptions, to: ConvertName): string | null {
  const inputs = randomByteArrays(7, 4000, 12, utf8Pool);
  for (const [i, b] of inputs.entries()) {
    const fallback = allFallbacks[i % allFallbacks.length];
    const diff = resultMismatch(
      runOrError(() => f(b, { fallback })),
      oracleOrError(b, 'UTF8', to, { fallback }),
    );
    if (diff !== null) return diff;
  }
  return null;
}

/** SJIS・EUC-JP・JIS → UTF-8 の全コード空間・ランダム入力の一致 */
export function toUtf8Mismatch(f: Convert, from: 'SJIS' | 'EUCJP' | 'JIS'): string | null {
  const inputs = [
    codeSpaceBytes(from),
    ...randomByteArrays(
      11,
      3000,
      32,
      [
        0x1b, 0x24, 0x28, 0x42, 0x40, 0x49, 0x44, 0x0e, 0x80, 0x8e, 0x8f, 0xa1, 0xfe, 0xff, 0x21,
        0x7e,
      ],
    ),
  ];
  for (const b of inputs) {
    const diff = bytesMismatch(f(b), oracleConvert(b, from, 'UTF8'));
    if (diff !== null) return diff;
  }
  return null;
}

const boms = [undefined, true, 'LE', 'le', 'BE', 'b', 'x', 1] as const;

/** UTF-16 系どうし: 奇数長・BOM 付き・bom オプションを含むランダム入力の一致 */
export function utf16ConvertMismatch(
  f: ConvertWithOptions,
  from: ConvertName,
  to: ConvertName,
): string | null {
  const inputs = [
    new Uint8Array(0),
    Uint8Array.of(0xfe),
    Uint8Array.of(0xff, 0xfe),
    Uint8Array.of(0xfe, 0xff, 0x30),
    ...randomByteArrays(13, 4000, 15, [0x00, 0xfe, 0xff, 0x30, 0x42, 0xd8, 0xdc]),
  ];
  for (const [i, b] of inputs.entries()) {
    const bom = boms[i % boms.length];
    const diff = bytesMismatch(f(b, { bom }), oracleConvert(b, from, to, { bom }));
    if (diff !== null) return diff;
  }
  return null;
}

/** 新しい `Uint8Array` を返し、入力の型（配列・ArrayBuffer）を問わず、文字列と null は `TypeError` にするか */
export function outputContractMismatch(
  f: (b: never) => Uint8Array,
  b: Uint8Array = Uint8Array.of(
    0xfe,
    0xff,
    0x30,
    0x42,
    0xe3,
    0x81,
    0x82,
    0x1b,
    0x24,
    0x42,
    0x30,
    0x22,
  ),
): string | null {
  const g = f as (b: unknown) => Uint8Array;
  const r = g(b);
  if (!(r instanceof Uint8Array)) return 'Uint8Array を返さない';
  if (r.buffer === b.buffer) return '入力と同じ ArrayBuffer を返した';
  const fromArray = bytesMismatch(g(Array.from(b)), r);
  if (fromArray !== null) return 'number[] 入力: ' + fromArray;
  const fromBuffer = bytesMismatch(g(b.slice().buffer), r);
  if (fromBuffer !== null) return 'ArrayBuffer 入力: ' + fromBuffer;
  for (const bad of ['abc', null]) {
    try {
      g(bad);
      return `${String(bad)} を渡しても投げなかった`;
    } catch (e) {
      if (!(e instanceof TypeError)) return `${String(bad)} で TypeError 以外を投げた`;
    }
  }
  return null;
}
