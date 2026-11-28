/**
 * JIS 文字集合の判定データを生成する（pnpm gen:charsets）。
 *
 * 入力: scripts/data/ の JIS0208.TXT / JIS0212.TXT / jisx0213-2004-std.txt、
 *       既存の変換表（src/_internal/tables）、python3 の euc_jis_2004 コーデック
 * 出力: src/_internal/charset/generated/jis-charsets.ts
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { packCodePoints } from '../src/_internal/charset/pack';
import { getJis0208Base } from '../src/_internal/tables/base';
import { getJis0212Base } from '../src/_internal/tables/base-0212';
import { jisDecodeTable } from '../src/_internal/tables/views';
import { jis0212DecodeTable } from '../src/_internal/tables/views-0212';

const read = (name: string): string =>
  readFileSync(fileURLToPath(new URL(`./data/${name}`, import.meta.url)), 'utf8');

function dataLines(text: string): string[][] {
  return text
    .split('\n')
    .filter((l) => l.trim() !== '' && !l.startsWith('#'))
    .map((l) => l.split('\t'));
}

function expectCount(label: string, actual: number, expected: number): void {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
}

/** 区点（JIS コード 0xKKTT）→ 表の添字 */
const indexOf = (jis: number): number => ((jis >> 8) - 0x21) * 94 + ((jis & 0xff) - 0x21);

// ---- 入力 ----
const view0208 = jisDecodeTable();
const view0212 = jis0212DecodeTable();
const base0208 = getJis0208Base();
const base0212 = getJis0212Base();
if (!base0208 || !base0212) {
  console.error('TextDecoder does not support shift_jis / euc-jp in this Node build.');
  process.exit(1);
}

/** JIS0208.TXT / JIS0212.TXT: 位置（JIS コード）→ Unicode */
function readUnicodeTxt(name: string, jisColumn: number): Map<number, number> {
  const m = new Map<number, number>();
  for (const cols of dataLines(read(name))) {
    m.set(Number(cols[jisColumn]), Number(cols[jisColumn + 1]));
  }
  return m;
}
const txt0208 = readUnicodeTxt('JIS0208.TXT', 1);
const txt0212 = readUnicodeTxt('JIS0212.TXT', 0);

/** x0213: 位置（面 * 0x10000 + JIS コード）→ コードポイントの列。予約の位置は含まない */
const x0213 = new Map<number, number[]>();
for (const cols of dataLines(read('jisx0213-2004-std.txt'))) {
  if (!cols[1].startsWith('U+')) continue;
  const [plane, code] = cols[0].split('-');
  const cps = cols[1]
    .split('+')
    .slice(1)
    .map((h) => Number.parseInt(h, 16));
  x0213.set(Number(plane) * 0x10000 + Number.parseInt(code, 16), cps);
}
expectCount('JIS0208.TXT positions', txt0208.size, 6879);
expectCount('JIS0212.TXT positions', txt0212.size, 6067);
expectCount('x0213 positions', x0213.size, 11233);

// ---- python の euc_jis_2004 ----
const py = spawnSync(
  'python3',
  [
    '-I',
    '-c',
    `import sys, json
out = {}
for key in json.load(sys.stdin):
    plane, j = key >> 16, key & 0xffff
    b = bytes([j >> 8 | 0x80, j & 0xff | 0x80])
    if plane == 4:
        b = b'\\x8f' + b
    out[str(key)] = b.decode('euc_jis_2004')
print(json.dumps(out))
`,
  ],
  { input: JSON.stringify([...x0213.keys()]), encoding: 'utf8' },
);
if (py.status !== 0) throw new Error(`python3 failed: ${py.stderr}`);
const pyForms = new Map<number, number[]>(
  Object.entries(JSON.parse(py.stdout) as Record<string, string>).map(([k, s]) => [
    Number(k),
    // oxlint-disable-next-line typescript/no-misused-spread -- 結合文字を含む並びをコードポイント単位に分けたい
    [...s].map((c) => c.codePointAt(0)!),
  ]),
);
expectCount('python decoded positions', pyForms.size, 11233);

/** 昇順に並べたコピー */
function sortedNumbers(values: Iterable<number>): number[] {
  // oxlint-disable-next-line unicorn/no-array-sort
  return [...values].sort((a, b) => a - b);
}

const isSingle = (cps: number[]): boolean => cps.length === 1;

// ---- JIS X 0208 ----
const in0208 = (ku: number): boolean => (ku >= 1 && ku <= 8) || (ku >= 16 && ku <= 84);
const set0208 = new Set<number>(); // ビューの値
let positions0208 = 0;
const extra0208 = new Set<number>();
for (let ku = 1; ku <= 94; ku++) {
  if (!in0208(ku)) continue;
  for (let ten = 1; ten <= 94; ten++) {
    const jis = ((ku + 0x20) << 8) | (ten + 0x20);
    const k = indexOf(jis);
    const v = view0208[k];
    if (v === 0) continue;
    positions0208++;
    set0208.add(v);
    const forms = [base0208[k], txt0208.get(jis)];
    const x = x0213.get(0x10000 * 3 + jis);
    if (x && isSingle(x)) forms.push(x[0]);
    for (const f of forms) if (f !== undefined && f !== 0 && f !== v) extra0208.add(f);
  }
}
expectCount('JIS X 0208 view positions', positions0208, 6879);
const extra0208Sorted = sortedNumbers(extra0208);

// ---- JIS X 0212 ----
const extra0212 = new Set<number>();
for (let k = 0; k < view0212.length; k++) {
  if (view0212[k] === 0) continue;
  const jis = ((Math.floor(k / 94) + 0x21) << 8) | ((k % 94) + 0x21);
  if (!txt0212.has(jis)) {
    throw new Error(`0212 view has a value at ${jis.toString(16)} that JIS0212.TXT lacks`);
  }
}
for (const [jis, u] of txt0212) {
  const k = indexOf(jis);
  const v = view0212[k] !== 0 ? view0212[k] : u;
  for (const f of [base0212[k], u]) if (f !== 0 && f !== v) extra0212.add(f);
}
const extra0212Sorted = sortedNumbers(extra0212);

// ---- JIS X 0213 ----
const known = new Set<number>([...set0208, ...extra0208]);
const only = new Set<number>();
const sequences = new Set<string>();
for (const [key, cps] of x0213) {
  for (const form of [cps, pyForms.get(key)!]) {
    if (isSingle(form)) {
      if (!known.has(form[0])) only.add(form[0]);
    } else {
      sequences.add(String.fromCodePoint(...form));
    }
  }
}
const onlySorted = sortedNumbers(only);
// oxlint-disable-next-line unicorn/no-array-sort
const sequencesSorted = [...sequences].sort();
expectCount('JIS X 0213 sequences', sequencesSorted.length, 25);

// ---- 出力 ----
const hex = (n: number): string => '0x' + n.toString(16).padStart(4, '0');
function renderNumbers(name: string, doc: string, nums: number[]): string {
  const lines: string[] = [];
  for (let i = 0; i < nums.length; i += 10) {
    lines.push(
      '  ' +
        nums
          .slice(i, i + 10)
          .map(hex)
          .join(', ') +
        ',',
    );
  }
  return `/** ${doc}。${nums.length} 件 */\nexport const ${name}: readonly number[] = [\n${lines.join('\n')}\n];\n`;
}

const header = `// 生成物・手で編集しない（scripts/gen-charsets.ts を pnpm gen:charsets で実行して再生成する）
//
// 出どころ: x0213.org の jisx0213-2004-std.txt を正とし、python の euc_jis_2004 の形も合わせた。
// あわせて Unicode の JIS0208.TXT / JIS0212.TXT と、既存の変換表（src/_internal/tables）を使っている。
// 入力の対応表は scripts/data/ にある（利用条件はそれぞれのファイルのヘッダーを参照）。
`;
const body = [
  renderNumbers(
    'JISX0208_EXTRA',
    'JIS X 0208 の位置にあって、変換表の値と異なる追加の形（昇順。ASCII の範囲を含む）',
    extra0208Sorted,
  ),
  renderNumbers(
    'JISX0212_EXTRA',
    'JIS X 0212 の位置にあって、変換表の値と異なる追加の形（昇順。U+FF5E だけ。ASCII の形 U+007E は変換表のビューの値から入る）',
    extra0212Sorted,
  ),
  `/** JIS X 0213 にだけある単独の文字（packCodePoints で詰めたもの）。${onlySorted.length} 字 */\nexport const JISX0213_ONLY: string =\n  '${packCodePoints(onlySorted)}';\n`,
  `/** JIS X 0213 の 2 文字の並び。${sequencesSorted.length} 個 */\nexport const JISX0213_SEQUENCES: readonly string[] = [\n${sequencesSorted.map((s) => `  '${s}',`).join('\n')}\n];\n`,
].join('\n');

const outPath = fileURLToPath(
  new URL('../src/_internal/charset/generated/jis-charsets.ts', import.meta.url),
);
writeFileSync(outPath, header + '\n' + body);
console.log(
  `0208 extra ${extra0208Sorted.length}, 0212 extra ${extra0212Sorted.length}, ` +
    `0213 only ${onlySorted.length}, sequences ${sequencesSorted.length}`,
);
console.log(`wrote ${outPath}`);
