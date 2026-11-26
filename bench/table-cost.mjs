// 表を作る初回コストの測定。呼び出しごとに新しい Node プロセス（= 新しいモジュール）で
// 「最初の 1 回」と「2 回目」の時間を測り、中央値を出す。事前に `pnpm build` が必要
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/index.mjs', import.meta.url));
const RUNS = 15;

const cases = [
  ['decodeSjis', 'decodeSjis(Uint8Array.of(0x82, 0xa0))'],
  ['encodeSjis', "encodeSjis('あ')"],
  ['decodeEucjp', 'decodeEucjp(Uint8Array.of(0xa4, 0xa2))'],
  ['decodeEucjp (JIS X 0212)', 'decodeEucjp(Uint8Array.of(0x8f, 0xb0, 0xa1))'],
  ['encodeEucjp', "encodeEucjp('あ')"],
  ['decodeJis', 'decodeJis(Uint8Array.of(0x1b, 0x24, 0x42, 0x24, 0x22))'],
  ['decodeJis (JIS X 0212)', 'decodeJis(Uint8Array.of(0x1b, 0x24, 0x28, 0x44, 0x30, 0x21))'],
  ['encodeJis', "encodeJis('あ')"],
];

const median = (a) => a.toSorted((x, y) => x - y)[Math.floor(a.length / 2)];

console.log('| 関数 | 初回 (ms, 中央値) | 2 回目 (ms, 中央値) |');
console.log('| --- | ---: | ---: |');
for (const [name, call] of cases) {
  const firsts = [];
  const seconds = [];
  for (let i = 0; i < RUNS; i++) {
    const code = `
      const m = await import(${JSON.stringify(dist)});
      const { decodeSjis, encodeSjis, decodeEucjp, encodeEucjp, decodeJis, encodeJis } = m;
      let t = performance.now(); ${call}; const a = performance.now() - t;
      t = performance.now(); ${call}; const b = performance.now() - t;
      console.log(a + ' ' + b);`;
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], {
      encoding: 'utf8',
    });
    if (r.status !== 0) throw new Error(r.stderr);
    const [a, b] = r.stdout.trim().split(' ').map(Number);
    firsts.push(a);
    seconds.push(b);
  }
  console.log(`| ${name} | ${median(firsts).toFixed(2)} | ${median(seconds).toFixed(3)} |`);
}
