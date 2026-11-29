import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';

// JSDoc の @example が実際の動きとずれていないことを確かめる。
// 例は 1 行に 1 つ、「呼び出し; // 期待する結果」の形で書く決まりにしている
const root = resolve(import.meta.dirname, '..');
const categories = ['encoding', 'convert', 'detect', 'charset', 'kana', 'number', 'date', 'text'];

interface Example {
  call: string;
  expected: string;
}

/** src/<分類>/ の公開関数のファイル名（index.ts と .spec.ts を除く .ts）を拡張子なしで返す */
function functionFiles(category: string): string[] {
  return readdirSync(resolve(root, 'src', category))
    .filter((f) => f.endsWith('.ts') && f !== 'index.ts' && !f.endsWith('.spec.ts'))
    .map((f) => f.slice(0, -'.ts'.length));
}

/** @example から JSDoc の終わり（または次のタグ）までの行を、呼び出しと期待値に分ける */
function parseExamples(source: string, file: string): Example[] {
  const lines = source.split('\n');
  const start = lines.findIndex((l) => /^\s*\*\s*@example\s*$/.test(l));
  if (start === -1) throw new Error(`${file}: @example がない`);
  const examples: Example[] = [];
  for (const raw of lines.slice(start + 1)) {
    if (/^\s*\*\//.test(raw)) break;
    const line = raw.replace(/^\s*\*\s?/, '');
    if (line.startsWith('@')) break;
    if (line.trim() === '') continue;
    const m = /^(.+?);\s*\/\/\s*(.+)$/.exec(line);
    if (!m) throw new Error(`${file}: 「呼び出し; // 結果」の形でない例: ${line}`);
    examples.push({ call: m[1], expected: m[2] });
  }
  if (examples.length === 0) throw new Error(`${file}: @example が空`);
  return examples;
}

/** 期待値の書き方を JavaScript の式にする（`Uint8Array [..]` は表示用の書き方なので直す） */
function expectedExpression(expected: string): string {
  const bytes = /^Uint8Array \[(.*)\]$/.exec(expected);
  return bytes ? `new Uint8Array([${bytes[1]}])` : expected;
}

const cases = categories.flatMap((category) =>
  functionFiles(category).map((name) => ({ category, name })),
);

test.each(cases)('$category/$name の @example どおりに動く', async ({ category, name }) => {
  const file = `src/${category}/${name}.ts`;
  const examples = parseExamples(readFileSync(resolve(root, file), 'utf8'), file);
  const mod = await import(/* @vite-ignore */ `../src/${category}/${name}`);
  for (const { call, expected } of examples) {
    // 例は自分の関数だけを使う。ほかの名前を使っていれば ReferenceError で落ちる
    // oxlint-disable-next-line typescript/no-implied-eval -- JSDoc の @example をそのまま実行して確かめる
    const actual = new Function(name, `return ${call};`)(mod[name]);
    // oxlint-disable-next-line typescript/no-implied-eval -- 期待値も @example の文字列から作る
    const want = new Function(`return ${expectedExpression(expected)};`)();
    // 型まで比べる（Uint8Array と配列を取り違えていないか）
    expect(actual, `${file}: ${call}`).toStrictEqual(want);
  }
});
