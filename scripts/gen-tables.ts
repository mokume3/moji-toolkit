/**
 * 変換表の補正データを生成する（npm run gen:tables）。
 *
 * 1. Node の TextDecoder で基底表（0208 / 0212）を作る
 * 2. encoding.js から正解ビューを作る（scripts/oracle-views.ts）
 * 3. 実行時と同じ手順で基底からビューを導出し、正解との差を補正として列挙する
 * 4. 正解ビューのチェックサムとともに src/tables/generated/ に書き出す
 *
 * JIS のビューは EUC-JP のビューと同一であることを確かめ、EUC-JP の分だけを出力する
 * （src/tables/views*.ts の jis* getter は eucjp* のビューをそのまま返す）。
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { applyOverrides, buildJis0208BaseFromTextDecoder, deriveEncode } from '../src/tables/base';
import { buildJis0212BaseFromTextDecoder, deriveEucjpEncode } from '../src/tables/base-0212';
import { checksum } from '../src/tables/checksum';
import { oracleDecodeView, oracleEncodeView, type ViewName } from './oracle-views';

/** どれかのビューの補正がこれを超えたら、この方式は成り立たないとみなして止める */
const MAX_OVERRIDES = 400;

const base0208 = buildJis0208BaseFromTextDecoder();
const base0212 = buildJis0212BaseFromTextDecoder();
if (!base0208 || !base0212) {
  console.error('TextDecoder does not support shift_jis / euc-jp in this Node build.');
  process.exit(1);
}

type GeneratedView = 'sjisDecode' | 'eucjpDecode' | 'eucjp0212Decode' | 'sjisEncode' | 'eucjpEncode';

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
  console.error('JIS views differ from EUC-JP views. Separate JIS constants are required; stop and report.');
  process.exit(1);
}

/** 実行時（src/tables/views*.ts）と同じ導出。エンコード系は補正済みのデコードビュー（= 正解）から作る */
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
  console.log(`${name.padEnd(16)} overrides: ${String(results[name].overrides.length).padStart(4)}`);
}
const tooMany = (Object.keys(results) as GeneratedView[]).filter((n) => results[n].overrides.length > MAX_OVERRIDES);
if (tooMany.length > 0) {
  console.error(`Too many overrides (> ${MAX_OVERRIDES}): ${tooMany.join(', ')}. Stop and report to the designer.`);
  process.exit(1);
}

const HEADER = `// 生成物・手で編集しない（scripts/gen-tables.ts を npm run gen:tables で実行して再生成する）
//
// encoding.js (encoding-japanese) の変換結果から導いた補正データを含む。
// encoding.js: Copyright (c) 2012-present polygonplanet
// Released under the MIT license: https://github.com/polygonplanet/encoding.js/blob/master/LICENSE
`;

function constName(view: GeneratedView): string {
  return view.replace(/([a-z])([A-Z0-9])/g, '$1_$2').replace(/(\d)([A-Z])/g, '$1_$2').toUpperCase();
}

function hex(n: number): string {
  return '0x' + n.toString(16).padStart(8, '0');
}

function renderView(view: GeneratedView): string {
  const { overrides, checksum: sum } = results[view];
  const name = constName(view);
  const lines: string[] = [];
  for (let i = 0; i < overrides.length; i += 8) {
    lines.push('  ' + overrides.slice(i, i + 8).map(hex).join(', ') + ',');
  }
  const body = lines.length === 0 ? '[]' : `[\n${lines.join('\n')}\n]`;
  return (
    `/** ${view} の補正（index * 0x10000 + value）。${overrides.length} 件 */\n` +
    `export const ${name}_OVERRIDES: readonly number[] = ${body};\n` +
    `export const ${name}_CHECKSUM: number = ${hex(sum)};\n`
  );
}

function writeGenerated(file: string, views: GeneratedView[]): void {
  const path = fileURLToPath(new URL(`../src/tables/generated/${file}`, import.meta.url));
  writeFileSync(path, HEADER + '\n' + views.map(renderView).join('\n'));
  console.log(`wrote ${path}`);
}

writeGenerated('overrides-0208.ts', ['sjisDecode', 'eucjpDecode', 'sjisEncode']);
writeGenerated('overrides-0212.ts', ['eucjp0212Decode', 'eucjpEncode']);
