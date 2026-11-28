import { expect, test } from 'vitest';
import * as mod from '../src/index';
import {
  oracleOrError,
  resultMismatch,
  runOrError,
  type ConvertName as Name,
} from './helpers/convert';
import { codeSpaceBytes, randomByteArrays } from './helpers/oracle';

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
      // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- 関数の合併型のままでは opt を渡せないので広げる（ルールはこれを不要と誤判定する）
      const enc = encoders[to] as (s: string, o?: object) => Uint8Array;
      expect(
        resultMismatch(
          runOrError(() => enc(decoders[from](b), opt)),
          oracleOrError(b, from, to, opt),
        ),
      ).toBeNull();
    });
  },
);
