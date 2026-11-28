/**
 * 変換表の補正データを生成する（pnpm gen:tables）。
 *
 * 1. Node の TextDecoder で基底表（0208 / 0212）を作る
 * 2. encoding.js から正解ビューを作る（scripts/oracle-views.ts）
 * 3. 実行時と同じ手順で基底からビューを導出し、正解との差を補正として列挙する
 * 4. 正解ビューのチェックサムとともに src/_internal/tables/generated/ に書き出す
 *
 * JIS のビューは EUC-JP のビューと同一であることを確かめ、EUC-JP の分だけを出力する
 * （src/_internal/tables/views*.ts の jis* getter は eucjp* のビューをそのまま返す）。
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  applyOverrides,
  buildJis0208BaseFromTextDecoder,
  deriveEncode,
} from '../src/_internal/tables/base';
import {
  buildJis0212BaseFromTextDecoder,
  deriveEucjpEncode,
} from '../src/_internal/tables/base-0212';
import { checksum } from '../src/_internal/tables/checksum';
import { oracleDecodeView, oracleEncodeView, type ViewName } from './oracle-views';

/** どれかのビューの補正がこれを超えたら、この方式は成り立たないとみなして止める */
const MAX_OVERRIDES = 400;

const base0208 = buildJis0208BaseFromTextDecoder();
const base0212 = buildJis0212BaseFromTextDecoder();
if (!base0208 || !base0212) {
  console.error('TextDecoder does not support shift_jis / euc-jp in this Node build.');
  process.exit(1);
}

type GeneratedView =
  | 'sjisDecode'
  | 'eucjpDecode'
  | 'eucjp0212Decode'
  | 'sjisEncode'
  | 'eucjpEncode';

const oracle = {
  sjisDecode: oracleDecodeView('sjisDecode'),
  eucjpDecode: oracleDecodeView('eucjpDecode'),
  eucjp0212Decode: oracleDecodeView('eucjp0212Decode'),
  sjisEncode: oracleEncodeView('sjisEncode'),
  eucjpEncode: oracleEncodeView('eucjpEncode'),
} satisfies Record<GeneratedView, Uint16Array>;

// JIS の正解ビューが EUC-JP と同一であることを確かめる（違えば jis* getter の共用が成り立たない）
const jisPairs: [ViewName, Uint16Array, Uint16Array][] = [
  ['jisDecode', oracleDecodeView('jisDecode'), oracle.eucjpDecode],
  ['jis0212Decode', oracleDecodeView('jis0212Decode'), oracle.eucjp0212Decode],
  ['jisEncode', oracleEncodeView('jisEncode'), oracle.eucjpEncode],
];
let jisDiffers = false;
for (const [name, jis, euc] of jisPairs) {
  let n = jis.length === euc.length ? 0 : Math.abs(jis.length - euc.length);
  for (let i = 0; i < Math.min(jis.length, euc.length); i++) if (jis[i] !== euc[i]) n++;
  console.log(`${name.padEnd(16)} differs from EUC-JP at ${n} indices`);
  if (n > 0) jisDiffers = true;
}
if (jisDiffers) {
  console.error(
    'JIS views differ from EUC-JP views. Separate JIS constants are required; stop and report.',
  );
  process.exit(1);
}

/** 実行時（src/_internal/tables/views*.ts）と同じ導出。エンコード系は補正済みのデコードビュー（= 正解）から作る */
const sjisEncodeDerived = new Uint16Array(65536);
deriveEncode(oracle.sjisDecode, 0, sjisEncodeDerived);
const derived: Record<GeneratedView, Uint16Array> = {
  sjisDecode: base0208.slice(),
  eucjpDecode: base0208.slice(0, 8836),
  eucjp0212Decode: base0212.slice(),
  sjisEncode: sjisEncodeDerived,
  eucjpEncode: deriveEucjpEncode(oracle.eucjpDecode, oracle.eucjp0212Decode),
};

interface ViewResult {
  overrides: number[];
  checksum: number;
}
const results = {} as Record<GeneratedView, ViewResult>;
for (const name of Object.keys(oracle) as GeneratedView[]) {
  const want = oracle[name];
  const got = derived[name];
  const overrides: number[] = [];
  for (let i = 0; i < want.length; i++) {
    if (got[i] !== want[i]) overrides.push(i * 0x10000 + want[i]);
  }
  const sum = checksum(want);
  applyOverrides(got, overrides);
  if (checksum(got) !== sum) throw new Error(`${name}: overrides do not reproduce the oracle view`);
  results[name] = { overrides, checksum: sum };
}

for (const name of Object.keys(results) as GeneratedView[]) {
  console.log(
    `${name.padEnd(16)} overrides: ${String(results[name].overrides.length).padStart(4)}`,
  );
}
const tooMany = (Object.keys(results) as GeneratedView[]).filter(
  (n) => results[n].overrides.length > MAX_OVERRIDES,
);
if (tooMany.length > 0) {
  console.error(
    `Too many overrides (> ${MAX_OVERRIDES}): ${tooMany.join(', ')}. Stop and report to the designer.`,
  );
  process.exit(1);
}

const HEADER = `// 生成物・手で編集しない（scripts/gen-tables.ts を pnpm gen:tables で実行して再生成する）
//
// encoding.js (encoding-japanese) の変換結果から導いた補正データを含む。
// encoding.js: Copyright (c) 2012-present polygonplanet
// Released under the MIT license: https://github.com/polygonplanet/encoding.js/blob/master/LICENSE
`;

function constName(view: GeneratedView): string {
  return view
    .replace(/([a-z])([A-Z0-9])/g, '$1_$2')
    .replace(/(\d)([A-Z])/g, '$1_$2')
    .toUpperCase();
}

function hex(n: number): string {
  return '0x' + n.toString(16).padStart(8, '0');
}

function renderView(view: GeneratedView): string {
  const { overrides, checksum: sum } = results[view];
  const name = constName(view);
  const lines: string[] = [];
  for (let i = 0; i < overrides.length; i += 8) {
    lines.push(
      '  ' +
        overrides
          .slice(i, i + 8)
          .map(hex)
          .join(', ') +
        ',',
    );
  }
  const body = lines.length === 0 ? '[]' : `[\n${lines.join('\n')}\n]`;
  return (
    `/** ${view} の補正（index * 0x10000 + value）。${overrides.length} 件 */\n` +
    `export const ${name}_OVERRIDES: readonly number[] = ${body};\n` +
    `export const ${name}_CHECKSUM: number = ${hex(sum)};\n`
  );
}

function writeGenerated(file: string, views: GeneratedView[]): void {
  const path = fileURLToPath(new URL(`../src/_internal/tables/generated/${file}`, import.meta.url));
  writeFileSync(path, HEADER + '\n' + views.map(renderView).join('\n'));
  console.log(`wrote ${path}`);
}

writeGenerated('overrides-0208.ts', ['sjisDecode', 'eucjpDecode', 'sjisEncode']);
writeGenerated('overrides-0212.ts', ['eucjp0212Decode', 'eucjpEncode']);

// ---- 基底表の同梱データ（moji-toolkit/tables 用）----
//
// 値の列をトークン列にして文字列化する。トークンは (n << 2) | kind の整数を可変長で並べたもの。
//   kind 0: 直前の値からの差（ジグザグ）を n とする 1 件
//   kind 1: 直前の値から +1 ずつ増える n 件
//   kind 2: 0（未割り当て）が n 件
// 可変長は 1 文字あたり 5 ビット + 継続ビット。文字は DATA_ALPHABET から選ぶ（クォートやバックスラッシュを含まない）。
const DATA_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';

function encodeBase(table: Uint16Array): string {
  let out = '';
  const put = (n: number): void => {
    while (n >= 32) {
      out += DATA_ALPHABET[32 + (n & 31)];
      n >>>= 5;
    }
    out += DATA_ALPHABET[n];
  };
  let prev = 0;
  let i = 0;
  while (i < table.length) {
    if (table[i] === 0) {
      let n = 1;
      while (i + n < table.length && table[i + n] === 0) n++;
      put((n << 2) | 2);
      i += n;
      continue;
    }
    let n = 0;
    while (i + n < table.length && table[i + n] !== 0 && table[i + n] === prev + 1 + n) n++;
    if (n >= 2) {
      put((n << 2) | 1);
      prev += n;
      i += n;
      continue;
    }
    const d = table[i] - prev;
    put(((d << 1) ^ (d >> 31)) << 2);
    prev = table[i];
    i++;
  }
  return out;
}

function decodeBaseCheck(data: string, size: number): Uint16Array {
  const t = new Uint16Array(size);
  let pos = 0;
  let prev = 0;
  let i = 0;
  const get = (): number => {
    let n = 0;
    let shift = 0;
    for (;;) {
      const c = DATA_ALPHABET.indexOf(data[pos++]);
      n |= (c & 31) << shift;
      if (c < 32) return n;
      shift += 5;
    }
  };
  while (i < size) {
    const v = get();
    const n = v >>> 2;
    const kind = v & 3;
    if (kind === 2) i += n;
    else if (kind === 1) for (let k = 0; k < n; k++) t[i++] = ++prev;
    else {
      prev += (n >>> 1) ^ -(n & 1);
      t[i++] = prev;
    }
  }
  return t;
}

function writeBaseData(): void {
  const d0208 = encodeBase(base0208!);
  const d0212 = encodeBase(base0212!);
  for (const [d, b] of [
    [d0208, base0208!],
    [d0212, base0212!],
  ] as const) {
    const back = decodeBaseCheck(d, b.length);
    for (let i = 0; i < b.length; i++)
      if (back[i] !== b[i]) throw new Error('base data round trip failed at ' + i);
  }
  const path = fileURLToPath(
    new URL('../src/_internal/tables/generated/base-data.ts', import.meta.url),
  );
  const header = `// 生成物・手で編集しない（scripts/gen-tables.ts を pnpm gen:tables で実行して再生成する）
//
// Node の TextDecoder（WHATWG Encoding Standard の shift_jis / euc-jp）から作った基底表を、
// 差分トークン列の文字列にしたもの。形式は scripts/gen-tables.ts の「基底表の同梱データ」を参照。
// src/tables/index.ts 以外から import しないこと（import すると同梱データがバンドルに入る）。
`;
  writeFileSync(
    path,
    `${header}\nexport const JIS0208_BASE_DATA: string =\n  '${d0208}';\n\nexport const JIS0212_BASE_DATA: string =\n  '${d0212}';\n`,
  );
  console.log(`wrote ${path} (${d0208.length} + ${d0212.length} chars)`);
}

writeBaseData();
