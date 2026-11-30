// moji-toolkit の公開関数を 1 つずつ測る（encoding.js との比較は others.bench.ts・sjis.bench.ts）。
// 1 回分の結果を JSON で書き出す。何回か走らせて平均するのは functions-repeat.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { afterAll, describe, test } from 'vitest';
import * as M from '../dist/index.mjs';
import { TEXT_1MB } from './data';

const RUN = { time: 1000 };
const BATCH = 10_000;

interface Row {
  group: string;
  name: string;
  input: string;
  /** 1 回（1 万件をまとめて測るものは 1 件）あたりの平均時間（ms） */
  mean: number;
  perItem: boolean;
}
const rows: Row[] = [];

/** 文字列から、条件に合う文字だけを残し、TEXT_1MB と同じ長さまで繰り返す */
function filled(keep: (c: number) => boolean): string {
  let s = '';
  for (let i = 0; i < TEXT_1MB.length; i++) {
    const c = TEXT_1MB.charCodeAt(i);
    if (keep(c)) s += TEXT_1MB[i];
  }
  return s.repeat(Math.ceil(TEXT_1MB.length / s.length)).slice(0, TEXT_1MB.length);
}

function repeatTo(s: string, length: number): string {
  return s.repeat(Math.ceil(length / s.length)).slice(0, length);
}

const str = TEXT_1MB;
const isHiraganaChar = (c: number) => c >= 0x3041 && c <= 0x3096;
const isKatakanaChar = (c: number) => c >= 0x30a1 && c <= 0x30f6;
const isAsciiChar = (c: number) => c >= 0x20 && c <= 0x7e;
const isHankanaChar = (c: number) => c >= 0xff61 && c <= 0xff9f;
// isHankana が半角カナとみなすのは ｦ〜ﾟ（U+FF66〜U+FF9F）。句読点（U+FF61〜U+FF65）は含まない
const isHankanaLetter = (c: number) => c >= 0xff66 && c <= 0xff9f;
const zenkaku = filled((c) => !isAsciiChar(c) && !isHankanaChar(c));
const jisx0201 = filled((c) => isAsciiChar(c) || isHankanaChar(c));
const hiragana = filled(isHiraganaChar);
const katakana = filled(isKatakanaChar);
const hankana = filled(isHankanaLetter);
const kana = filled((c) => isHiraganaChar(c) || isKatakanaChar(c));
const ascii = filled(isAsciiChar);

// JIS X 0212 の字は、EUC-JP の 3 バイト（0x8F 区 点）を復号して集める
const jisx0212 = (() => {
  const chars: string[] = [];
  for (let ku = 0xb0; ku <= 0xed; ku++) {
    for (let ten = 0xa1; ten <= 0xfe; ten++) {
      const c = M.decodeEucjp(Uint8Array.of(0x8f, ku, ten));
      if (c.length === 1 && c !== '?' && c.charCodeAt(0) >= 0x4e00) chars.push(c);
    }
  }
  return repeatTo(chars.join(''), str.length);
})();

const sjis = M.encodeSjis(str);
const eucjp = M.encodeEucjp(str);
const jis = M.encodeJis(str);
const utf8 = M.encodeUtf8(str);
const utf16 = M.encodeUtf16(str);
const utf16be = M.encodeUtf16be(str);
const utf16le = M.encodeUtf16le(str);
const asciiBytes = M.encodeUtf8(ascii);
const utf32be = (() => {
  const out = new Uint8Array(str.length * 4);
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    out[i * 4 + 2] = c >> 8;
    out[i * 4 + 3] = c & 0xff;
  }
  return out;
})();
// 大きな文字列や配列は、使う test の中で作り、終わったら手放す。
// 生きている大きな値が多いと GC の負担で、ほかの関数まで遅く出るため（SJIS エンコードで約 1.5 倍）
const lazies: { value: unknown }[] = [];
function lazy<T>(make: () => T): () => T {
  const holder: { value: unknown } = { value: undefined };
  lazies.push(holder);
  return () => (holder.value ??= make()) as T;
}
const romaji = lazy(() => M.kanaToRomaji(kana));
const base64 = lazy(() => M.base64Encode(sjis));
const url = lazy(() => M.urlEncode(sjis));
const codes = lazy(() => M.stringToCode(str));
const numbers = lazy(() => Array.from({ length: BATCH }, (_, i) => (i * 7_919_993) % 1e12));
const kanjiNumbers = lazy(() => numbers().map((n) => M.numberToKanji(n)));
const dates = lazy(() =>
  Array.from({ length: BATCH }, (_, i) => {
    // 1873-01-01 から 13 日おきの日付
    const d = new Date(Date.UTC(1873, 0, 1 + i * 13));
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
  }),
);
const warekiStrings = lazy(() => dates().map((d) => M.toWareki(d)));

// 表の構築（初回コスト）を測定から除くため、先に 1 回ずつ呼ぶ
M.decodeSjis(sjis);
M.decodeEucjp(eucjp);
M.decodeJis(jis);

type Case = [name: string, input: string, fn: () => unknown, perItem?: boolean];

const groups: [string, Case[]][] = [
  [
    'encoding',
    [
      ['encodeSjis', '文', () => M.encodeSjis(str)],
      ['encodeEucjp', '文', () => M.encodeEucjp(str)],
      ['encodeJis', '文', () => M.encodeJis(str)],
      ['encodeUtf8', '文', () => M.encodeUtf8(str)],
      ['encodeUtf16', '文', () => M.encodeUtf16(str)],
      ['encodeUtf16be', '文', () => M.encodeUtf16be(str)],
      ['encodeUtf16le', '文', () => M.encodeUtf16le(str)],
      ['decodeSjis', 'SJIS', () => M.decodeSjis(sjis)],
      ['decodeEucjp', 'EUC-JP', () => M.decodeEucjp(eucjp)],
      ['decodeJis', 'JIS', () => M.decodeJis(jis)],
      ['decodeUtf8', 'UTF-8', () => M.decodeUtf8(utf8)],
      ['decodeUtf16', 'UTF-16（BOM 付き）', () => M.decodeUtf16(utf16)],
      ['decodeUtf16be', 'UTF-16BE', () => M.decodeUtf16be(utf16be)],
      ['decodeUtf16le', 'UTF-16LE', () => M.decodeUtf16le(utf16le)],
    ],
  ],
  [
    'convert',
    [
      ['sjisToEucjp', 'SJIS', () => M.sjisToEucjp(sjis)],
      ['sjisToJis', 'SJIS', () => M.sjisToJis(sjis)],
      ['sjisToUtf8', 'SJIS', () => M.sjisToUtf8(sjis)],
      ['eucjpToSjis', 'EUC-JP', () => M.eucjpToSjis(eucjp)],
      ['eucjpToJis', 'EUC-JP', () => M.eucjpToJis(eucjp)],
      ['eucjpToUtf8', 'EUC-JP', () => M.eucjpToUtf8(eucjp)],
      ['jisToSjis', 'JIS', () => M.jisToSjis(jis)],
      ['jisToEucjp', 'JIS', () => M.jisToEucjp(jis)],
      ['jisToUtf8', 'JIS', () => M.jisToUtf8(jis)],
      ['utf8ToSjis', 'UTF-8', () => M.utf8ToSjis(utf8)],
      ['utf8ToEucjp', 'UTF-8', () => M.utf8ToEucjp(utf8)],
      ['utf8ToJis', 'UTF-8', () => M.utf8ToJis(utf8)],
      ['utf16ToUtf16be', 'UTF-16（BOM 付き）', () => M.utf16ToUtf16be(utf16)],
      ['utf16ToUtf16le', 'UTF-16（BOM 付き）', () => M.utf16ToUtf16le(utf16)],
      ['utf16beToUtf16', 'UTF-16BE', () => M.utf16beToUtf16(utf16be)],
      ['utf16beToUtf16le', 'UTF-16BE', () => M.utf16beToUtf16le(utf16be)],
      ['utf16leToUtf16', 'UTF-16LE', () => M.utf16leToUtf16(utf16le)],
      ['utf16leToUtf16be', 'UTF-16LE', () => M.utf16leToUtf16be(utf16le)],
    ],
  ],
  [
    'detect',
    [
      ['detect', 'SJIS', () => M.detect(sjis)],
      ['detect', 'UTF-8', () => M.detect(utf8)],
      ['isAscii', 'ASCII', () => M.isAscii(asciiBytes)],
      ['isBinary', 'UTF-8', () => M.isBinary(utf8)],
      ['isSjis', 'SJIS', () => M.isSjis(sjis)],
      ['isEucjp', 'EUC-JP', () => M.isEucjp(eucjp)],
      ['isJis', 'JIS', () => M.isJis(jis)],
      ['isUtf8', 'UTF-8', () => M.isUtf8(utf8)],
      ['isUtf16', 'UTF-16（BOM 付き）', () => M.isUtf16(utf16)],
      ['isUtf16be', 'UTF-16BE', () => M.isUtf16be(utf16be)],
      ['isUtf16le', 'UTF-16LE', () => M.isUtf16le(utf16le)],
      ['isUtf32', 'UTF-32BE', () => M.isUtf32(utf32be)],
    ],
  ],
  [
    'charset',
    [
      ['isJisx0201', 'ASCII と半角カナ', () => M.isJisx0201(jisx0201)],
      ['isJisx0208', '全角だけの文', () => M.isJisx0208(zenkaku)],
      ['isJisx0212', 'JIS X 0212 の漢字', () => M.isJisx0212(jisx0212)],
      ['isJisx0213', '全角だけの文', () => M.isJisx0213(zenkaku)],
      ['isHiragana', 'ひらがな', () => M.isHiragana(hiragana)],
      ['isKatakana', 'カタカナ', () => M.isKatakana(katakana)],
      ['isHankana', '半角カナ', () => M.isHankana(hankana)],
    ],
  ],
  [
    'kana',
    [
      ['toHankakuCase', '文', () => M.toHankakuCase(str)],
      ['toZenkakuCase', '文', () => M.toZenkakuCase(str)],
      ['toHiraganaCase', '文', () => M.toHiraganaCase(str)],
      ['toKatakanaCase', '文', () => M.toKatakanaCase(str)],
      ['toHankanaCase', '文', () => M.toHankanaCase(str)],
      ['toZenkanaCase', '文', () => M.toZenkanaCase(str)],
      ['toHankakuSpace', '文', () => M.toHankakuSpace(str)],
      ['toZenkakuSpace', '文', () => M.toZenkakuSpace(str)],
      ['kanaToRomaji', '文', () => M.kanaToRomaji(str)],
      ['kanaToRomaji', 'ひらがなとカタカナ', () => M.kanaToRomaji(kana)],
      ['romajiToKana', 'ローマ字', () => M.romajiToKana(romaji())],
    ],
  ],
  [
    'number',
    [
      ['kanjiToNumber', '漢数字 1 万件', () => kanjiNumbers().map(M.kanjiToNumber), true],
      ['numberToKanji', '数値 1 万件', () => numbers().map((n) => M.numberToKanji(n)), true],
    ],
  ],
  [
    'date',
    [
      ['parseWareki', '和暦 1 万件', () => warekiStrings().map(M.parseWareki), true],
      ['toWareki', '年月日 1 万件', () => dates().map((d) => M.toWareki(d)), true],
    ],
  ],
  [
    'text',
    [
      ['base64Encode', 'SJIS', () => M.base64Encode(sjis)],
      ['base64Decode', 'Base64', () => M.base64Decode(base64())],
      ['urlEncode', 'SJIS', () => M.urlEncode(sjis)],
      ['urlDecode', 'パーセントエンコード', () => M.urlDecode(url())],
      ['stringToCode', '文', () => M.stringToCode(str)],
      ['codeToString', 'コード単位の配列', () => M.codeToString(codes())],
    ],
  ],
];

for (const [group, cases] of groups) {
  describe(group, () => {
    for (const [name, input, fn, perItem = false] of cases) {
      test(`${name}（${input}）`, async ({ bench }) => {
        // 判定の関数は、全体を調べる入力で測る（isBinary は偽のとき全体を調べる。ほかは真のとき）
        const expected = name !== 'isBinary';
        if (name.startsWith('is') && fn() !== expected) {
          throw new Error(`${name} の入力が ${String(expected)} にならない`);
        }
        fn();
        const result = await bench(name, fn).run(RUN);
        const mean = perItem ? result.latency.mean / BATCH : result.latency.mean;
        rows.push({ group, name, input, mean, perItem });
        for (const holder of lazies) holder.value = undefined;
      });
    }
  });
}

afterAll(() => {
  const out = process.env.BENCH_FUNCTIONS_OUT ?? '.vitest/bench-functions.json';
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify(rows, null, 2)}\n`);
});
