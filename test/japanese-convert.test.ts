import { expect, test } from 'vitest';
import * as mod from '../src/index';
import { E, codeSpaceBytes, expectSameBytes, randomByteArrays } from './helpers/oracle';

type Fn = 'sjisToEucjp' | 'sjisToJis' | 'eucjpToSjis' | 'eucjpToJis' | 'jisToSjis' | 'jisToEucjp';
type Enc = 'SJIS' | 'EUCJP' | 'JIS';

const cases: [Fn, Enc, Enc][] = [
  ['sjisToEucjp', 'SJIS', 'EUCJP'],
  ['sjisToJis', 'SJIS', 'JIS'],
  ['eucjpToSjis', 'EUCJP', 'SJIS'],
  ['eucjpToJis', 'EUCJP', 'JIS'],
  ['jisToSjis', 'JIS', 'SJIS'],
  ['jisToEucjp', 'JIS', 'EUCJP'],
];

test.each(cases)('%s は全コード空間・ランダム入力で一致', (fn, from, to) => {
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
    expectSameBytes(
      mod[fn](b),
      Uint8Array.from(E.convert(Array.from(b), { from, to, type: 'array' })),
    );
  }
});

test.each(cases)('%s は新しい Uint8Array を返し、入力型を問わない', (fn, from) => {
  const b = codeSpaceBytes(from).subarray(0, 40);
  const r = mod[fn](b);
  expect(r).toBeInstanceOf(Uint8Array);
  expect(r.buffer).not.toBe(b.buffer);
  expectSameBytes(mod[fn](Array.from(b)), r);
  expectSameBytes(mod[fn](b.slice().buffer), r);
});
