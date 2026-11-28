import { describe, expect, test } from 'vitest';
import * as mod from '../src/index';
import {
  E,
  allBmpString,
  codeSpaceBytes,
  expectSameBytes,
  randomByteArrays,
} from './helpers/oracle';

type Name = 'SJIS' | 'EUCJP' | 'JIS' | 'UTF8' | 'UTF16' | 'UTF16BE' | 'UTF16LE';

function oracle(bytes: Uint8Array, from: Name, to: Name, options: object = {}): Uint8Array {
  return Uint8Array.from(E.convert(Array.from(bytes), { from, to, type: 'array', ...options }));
}

function oracleOrError(
  bytes: Uint8Array,
  from: Name,
  to: Name,
  options: object,
): Uint8Array | string {
  try {
    return oracle(bytes, from, to, options);
  } catch (e) {
    return 'ERR ' + (e as Error).message;
  }
}

function runOrError(fn: () => Uint8Array): Uint8Array | string {
  try {
    return fn();
  } catch (e) {
    return 'ERR ' + (e as Error).message;
  }
}

function expectSameResult(actual: Uint8Array | string, expected: Uint8Array | string): void {
  if (typeof actual === 'string' || typeof expected === 'string') {
    expect(actual).toEqual(expected);
  } else {
    expectSameBytes(actual, expected);
  }
}

/** 先頭 0x80〜0xDF × 次の 1 バイトのすべて（encoding.js はどれも 2 バイトの列として読む） */
function allTwoByteSequences(): Uint8Array {
  const out = new Uint8Array(0x60 * 256 * 2);
  let n = 0;
  for (let b = 0x80; b <= 0xdf; b++) {
    for (let t = 0; t < 256; t++) {
      out[n++] = b;
      out[n++] = t;
    }
  }
  return out;
}

/** 先頭 0xE0〜0xEF × 続く 2 バイトのすべて（3 バイトの列） */
function allThreeByteSequences(): Uint8Array {
  const out = new Uint8Array(16 * 65536 * 3);
  let n = 0;
  for (let b = 0xe0; b <= 0xef; b++) {
    for (let t = 0; t < 65536; t++) {
      out[n++] = b;
      out[n++] = t >> 8;
      out[n++] = t & 0xff;
    }
  }
  return out;
}

/** 先頭 0xF0〜0xFF × 2 バイト目のすべて × 3・4 バイト目の代表値（4 バイトの列） */
function sampledFourByteSequences(): Uint8Array {
  const tails = [0x00, 0x41, 0x80, 0x8f, 0x90, 0xbf, 0xc0];
  const out: number[] = [];
  for (let b = 0xf0; b <= 0xff; b++) {
    for (let t = 0; t < 256; t++) {
      for (const c3 of tails) {
        for (const c4 of tails) out.push(b, t, c3, c4);
      }
    }
  }
  return Uint8Array.from(out);
}

const fallbacks = [undefined, 'html-entity', 'html-entity-hex', 'ignore', 'error'] as const;
const utf8Pool = [
  0x41, 0x7f, 0x80, 0xbf, 0xc0, 0xc2, 0xdf, 0xe0, 0xe3, 0xed, 0xef, 0xf0, 0xf4, 0xf5, 0xff, 0x81,
  0x82, 0xa0, 0x9f,
];

describe.each([
  ['utf8ToSjis', 'SJIS'],
  ['utf8ToEucjp', 'EUCJP'],
  ['utf8ToJis', 'JIS'],
] as const)('%s', (fn, to) => {
  const f = mod[fn];

  test('正しい UTF-8（全 BMP と補助面）で一致', () => {
    const b = mod.encodeUtf8(allBmpString() + '😀𠮷');
    for (const fallback of [undefined, 'html-entity', 'html-entity-hex', 'ignore'] as const) {
      expectSameBytes(f(b, { fallback }), oracle(b, 'UTF8', to, { fallback }));
    }
  });

  // CI では 2.3〜4.7 秒かかり、既定の 5 秒の制限に近いので、長めに取る
  test('2・3 バイトの列のすべてと 4 バイトの列の代表で一致', { timeout: 30_000 }, () => {
    for (const b of [allTwoByteSequences(), allThreeByteSequences(), sampledFourByteSequences()]) {
      for (const fallback of [undefined, 'html-entity', 'html-entity-hex', 'ignore'] as const) {
        expectSameBytes(f(b, { fallback }), oracle(b, 'UTF8', to, { fallback }));
      }
    }
  });

  test('ランダムな入力・途中で切れた列で一致（fallback のすべて、error のメッセージも）', () => {
    const inputs = randomByteArrays(7, 4000, 12, utf8Pool);
    inputs.forEach((b, i) => {
      const fallback = fallbacks[i % fallbacks.length];
      expectSameResult(
        runOrError(() => f(b, { fallback })),
        oracleOrError(b, 'UTF8', to, { fallback }),
      );
    });
  });

  test('末尾で切れた列の error メッセージは足りないバイトを空欄にする', () => {
    expect(() => f(Uint8Array.of(0x61, 0xe3, 0x81), { fallback: 'error' })).toThrow(
      'Character cannot be represented: [227, 129, ]',
    );
  });
});

describe.each([
  ['sjisToUtf8', 'SJIS'],
  ['eucjpToUtf8', 'EUCJP'],
  ['jisToUtf8', 'JIS'],
] as const)('%s', (fn, from) => {
  test('全コード空間・ランダム入力で一致', () => {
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
    for (const b of inputs) expectSameBytes(mod[fn](b), oracle(b, from, 'UTF8'));
  });
});

test('jisToUtf8 は通常モードの 8 ビットのバイトをそのまま通す', () => {
  const b = Uint8Array.of(0x41, 0xe3, 0x81, 0x82, 0x9c);
  expectSameBytes(mod.jisToUtf8(b), b);
  expectSameBytes(mod.jisToUtf8(b), oracle(b, 'JIS', 'UTF8'));
});

describe.each([
  ['utf16ToUtf16be', 'UTF16', 'UTF16BE'],
  ['utf16ToUtf16le', 'UTF16', 'UTF16LE'],
  ['utf16beToUtf16le', 'UTF16BE', 'UTF16LE'],
  ['utf16leToUtf16be', 'UTF16LE', 'UTF16BE'],
  ['utf16beToUtf16', 'UTF16BE', 'UTF16'],
  ['utf16leToUtf16', 'UTF16LE', 'UTF16'],
] as const)('%s', (fn, from, to) => {
  const boms = [undefined, true, 'LE', 'le', 'BE', 'b', 'x', 1] as const;
  test('奇数長・BOM 付き・bom オプションを含むランダム入力で一致', () => {
    const inputs = [
      new Uint8Array(0),
      Uint8Array.of(0xfe),
      Uint8Array.of(0xff, 0xfe),
      Uint8Array.of(0xfe, 0xff, 0x30),
      ...randomByteArrays(13, 4000, 15, [0x00, 0xfe, 0xff, 0x30, 0x42, 0xd8, 0xdc]),
    ];
    inputs.forEach((b, i) => {
      const bom = boms[i % boms.length];
      const f = mod[fn] as (b: Uint8Array, o?: object) => Uint8Array;
      expectSameBytes(f(b, { bom }), oracle(b, from, to, { bom }));
    });
  });
});

const allDirect = [
  'utf8ToSjis',
  'utf8ToEucjp',
  'utf8ToJis',
  'sjisToUtf8',
  'eucjpToUtf8',
  'jisToUtf8',
  'utf16ToUtf16be',
  'utf16ToUtf16le',
  'utf16beToUtf16le',
  'utf16leToUtf16be',
  'utf16beToUtf16',
  'utf16leToUtf16',
] as const;

test.each(allDirect)('%s は新しい Uint8Array を返し、入力型を問わない', (fn) => {
  const f = mod[fn] as (b: unknown) => Uint8Array;
  const b = Uint8Array.of(0xfe, 0xff, 0x30, 0x42, 0xe3, 0x81, 0x82, 0x1b, 0x24, 0x42, 0x30, 0x22);
  const r = f(b);
  expect(r).toBeInstanceOf(Uint8Array);
  expect(r.buffer).not.toBe(b.buffer);
  expectSameBytes(f(Array.from(b)), r);
  expectSameBytes(f(b.slice().buffer), r);
  expect(() => f('abc')).toThrow(TypeError);
  expect(() => f(null)).toThrow(TypeError);
});

/** 移行ガイドで「文字列を経由する」とした組み合わせ。不正な入力を含めて encoding.js と一致することを確かめる */
const decoders = {
  SJIS: mod.decodeSjis,
  EUCJP: mod.decodeEucjp,
  JIS: mod.decodeJis,
  UTF8: mod.decodeUtf8,
  UTF16: mod.decodeUtf16,
  UTF16BE: mod.decodeUtf16be,
  UTF16LE: mod.decodeUtf16le,
} as const;
const encoders = {
  SJIS: mod.encodeSjis,
  EUCJP: mod.encodeEucjp,
  JIS: mod.encodeJis,
  UTF8: mod.encodeUtf8,
  UTF16: mod.encodeUtf16,
  UTF16BE: mod.encodeUtf16be,
  UTF16LE: mod.encodeUtf16le,
} as const;
const compositions: [Name, Name][] = [
  ['SJIS', 'UTF16'],
  ['SJIS', 'UTF16BE'],
  ['SJIS', 'UTF16LE'],
  ['EUCJP', 'UTF16'],
  ['EUCJP', 'UTF16BE'],
  ['EUCJP', 'UTF16LE'],
  ['JIS', 'UTF16'],
  ['JIS', 'UTF16BE'],
  ['JIS', 'UTF16LE'],
  ['UTF16', 'SJIS'],
  ['UTF16BE', 'SJIS'],
  ['UTF16LE', 'SJIS'],
  ['UTF16', 'EUCJP'],
  ['UTF16BE', 'EUCJP'],
  ['UTF16LE', 'EUCJP'],
  ['UTF16', 'JIS'],
  ['UTF16BE', 'JIS'],
  ['UTF16LE', 'JIS'],
  ['UTF8', 'UTF16'],
  ['UTF8', 'UTF16BE'],
  ['UTF8', 'UTF16LE'],
  ['UTF16', 'UTF8'],
  ['UTF16BE', 'UTF8'],
  ['UTF16LE', 'UTF8'],
];

test.each(compositions)(
  '%s → %s の文字列経由の組み合わせはランダム入力・オプション付きで一致',
  (from, to) => {
    const options = [
      {},
      { fallback: 'html-entity' },
      { fallback: 'html-entity-hex' },
      { fallback: 'ignore' },
      { fallback: 'error' },
      { bom: true },
      { bom: 'LE' },
    ];
    const inputs = [
      ...(from === 'SJIS' || from === 'EUCJP' || from === 'JIS' ? [codeSpaceBytes(from)] : []),
      ...randomByteArrays(
        17,
        3000,
        16,
        [
          0x00, 0x1b, 0x24, 0x28, 0x42, 0x49, 0x80, 0x8e, 0x8f, 0xa1, 0xd8, 0xdc, 0xe3, 0xed, 0xf0,
          0xfe, 0xff,
        ],
      ),
    ];
    inputs.forEach((b, i) => {
      const opt = options[i % options.length];
      const enc = encoders[to] as (s: string, o?: object) => Uint8Array;
      expectSameResult(
        runOrError(() => enc(decoders[from](b), opt)),
        oracleOrError(b, from, to, opt),
      );
    });
  },
);
