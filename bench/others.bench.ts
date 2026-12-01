import E from 'encoding-japanese';
import { describe, test } from 'vitest';
import {
  decodeEucjp,
  decodeJis,
  decodeUtf16,
  decodeUtf8,
  detect,
  encodeEucjp,
  encodeJis,
  encodeUtf16,
  encodeUtf8,
  sjisToUtf8,
  toHankakuCase,
  toHankanaCase,
  toHiraganaCase,
  toKatakanaCase,
  toZenkakuCase,
  toZenkanaCase,
  utf8ToSjis,
} from '../dist/index.mjs';
import { compare, TEXT_1MB } from './data';

const str = TEXT_1MB;
const eucjp = encodeEucjp(str);
const jis = encodeJis(str);
const utf8 = encodeUtf8(str);
const utf16 = encodeUtf16(str);

// 表の構築（初回コスト）を測定から除くため、先に 1 回ずつ呼ぶ
decodeEucjp(eucjp);
decodeJis(jis);
const conv = (to: string, from: string, input: string | Uint8Array, type: string) =>
  E.convert(input as never, { to, from, type } as never);

const pairs: [string, string, (s: string) => unknown, (b: Uint8Array) => unknown, Uint8Array][] = [
  ['EUCJP', 'EUC-JP', (s) => encodeEucjp(s), decodeEucjp, eucjp],
  ['JIS', 'JIS', (s) => encodeJis(s), decodeJis, jis],
  ['UTF8', 'UTF-8', encodeUtf8, decodeUtf8, utf8],
  ['UTF16', 'UTF-16', (s) => encodeUtf16(s), decodeUtf16, utf16],
];

for (const [code, label, enc, dec, data] of pairs) {
  conv(code, 'UNICODE', str, 'arraybuffer');
  conv('UNICODE', code, data, 'string');

  describe(label, () => {
    compare(
      test,
      'encode',
      () => enc(str),
      () => conv(code, 'UNICODE', str, 'arraybuffer'),
    );
    compare(
      test,
      'decode',
      () => dec(data),
      () => conv('UNICODE', code, data, 'string'),
    );
  });
}

const sjisBytes = Uint8Array.from(E.convert(str, { to: 'SJIS', from: 'UNICODE', type: 'array' }));

// 表の構築（初回コスト）を測定から除くため、先に 1 回ずつ呼ぶ
utf8ToSjis(utf8);
sjisToUtf8(sjisBytes);

describe('UTF-8 と SJIS の付け替え', () => {
  compare(
    test,
    'utf8ToSjis',
    () => utf8ToSjis(utf8),
    () => E.convert(utf8, { to: 'SJIS', from: 'UTF8', type: 'arraybuffer' }),
  );
  compare(
    test,
    'sjisToUtf8',
    () => sjisToUtf8(sjisBytes),
    () => E.convert(sjisBytes, { to: 'UTF8', from: 'SJIS', type: 'arraybuffer' }),
  );
});

describe('detect', () => {
  compare(
    test,
    'SJIS 1MB',
    () => detect(sjisBytes),
    () => E.detect(sjisBytes),
  );
  compare(
    test,
    'UTF-8 1MB',
    () => detect(utf8),
    () => E.detect(utf8),
  );
});

const kana = {
  toHankakuCase,
  toZenkakuCase,
  toHiraganaCase,
  toKatakanaCase,
  toHankanaCase,
  toZenkanaCase,
};
const oracleKana = E as unknown as Record<string, (s: string) => string>;

describe('かな', () => {
  for (const [name, fn] of Object.entries(kana)) {
    compare(
      test,
      name,
      () => fn(str),
      () => oracleKana[name](str),
    );
  }
});
