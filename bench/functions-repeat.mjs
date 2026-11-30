// 関数ごとのベンチ（functions.bench.ts）を新しいプロセスで何回か走らせ、平均を表にする。
// 回数は引数で渡す（既定 10 回。`pnpm bench:functions 3` で 3 回）。事前に `pnpm build` が必要
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const runs = Number(process.argv[2] ?? 10);
if (!Number.isInteger(runs) || runs < 1) throw new Error(`回数が正しくない: ${process.argv[2]}`);

mkdirSync('.vitest', { recursive: true });
/** @type {Map<string, { group: string, name: string, input: string, perItem: boolean, means: number[] }>} */
const results = new Map();
for (let i = 1; i <= runs; i++) {
  const out = `.vitest/bench-functions-${i}.json`;
  const started = Date.now();
  const r = spawnSync(
    'node_modules/.bin/vitest',
    ['bench', '--run', '--project', 'node (bench)', 'bench/functions.bench.ts'],
    { env: { ...process.env, BENCH_FUNCTIONS_OUT: out }, stdio: ['ignore', 'ignore', 'inherit'] },
  );
  if (r.status !== 0) throw new Error(`${i} 回目のベンチが失敗した（終了コード ${r.status}）`);
  for (const row of JSON.parse(readFileSync(out, 'utf8'))) {
    const key = `${row.group}\0${row.name}\0${row.input}`;
    if (!results.has(key)) results.set(key, { ...row, means: [] });
    results.get(key).means.push(row.mean);
  }
  console.error(`${i}/${runs} 回目: ${((Date.now() - started) / 1000).toFixed(0)} 秒`);
}

/** ms の値を、大きさに合わせた単位で書く */
function fmt(ms) {
  if (ms < 0.001) return `${(ms * 1e6).toFixed(0)} ns`;
  if (ms < 0.1) return `${(ms * 1000).toFixed(ms < 0.01 ? 2 : 1)} µs`;
  return `${ms.toFixed(2)} ms`;
}

const lines = [
  `| 分類 | 関数 | 入力 | ${runs} 回の平均 | 最小〜最大 |`,
  '| --- | --- | --- | ---: | ---: |',
];
for (const { group, name, input, means } of results.values()) {
  const avg = means.reduce((a, b) => a + b, 0) / means.length;
  const range = `${fmt(Math.min(...means))}〜${fmt(Math.max(...means))}`;
  lines.push(`| ${group} | \`${name}\` | ${input} | ${fmt(avg)} | ${range} |`);
}
writeFileSync('.vitest/bench-functions.md', `${lines.join('\n')}\n`);
console.log(lines.join('\n'));
