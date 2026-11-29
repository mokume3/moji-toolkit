import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';

// 分類の index.ts は手で書くため、ファイルとのずれをここで検出する（設計書 3.5）
const root = resolve(import.meta.dirname, '..');
const categories = ['encoding', 'convert', 'detect', 'charset', 'kana', 'number', 'date', 'text'];

/** src/<分類>/ の公開関数のファイル名（index.ts と .spec.ts を除く .ts）を拡張子なしで返す */
function functionFiles(category: string): string[] {
  return readdirSync(resolve(root, 'src', category))
    .filter((f) => f.endsWith('.ts') && f !== 'index.ts' && !f.endsWith('.spec.ts'))
    .map((f) => f.slice(0, -'.ts'.length));
}

/** モジュールの公開名のうち、関数であるものを返す（型は実行時に残らないので対象外） */
function functionExports(mod: Record<string, unknown>): string[] {
  return Object.keys(mod).filter((k) => typeof mod[k] === 'function');
}

test.each(categories)('%s の各ファイルは index.ts から同じ名前で公開される', async (c) => {
  const mod = await import(/* @vite-ignore */ `../src/${c}/index`);
  // 順序は問わないので集合で比べる
  expect(new Set(functionExports(mod))).toEqual(new Set(functionFiles(c)));
});

test.each(categories)(
  '%s の各ファイルはファイル名と同じ名前の関数を 1 つだけ公開する',
  async (c) => {
    const indexMod = await import(/* @vite-ignore */ `../src/${c}/index`);
    for (const name of functionFiles(c)) {
      const mod = await import(/* @vite-ignore */ `../src/${c}/${name}`);
      expect(functionExports(mod), `src/${c}/${name}`).toEqual([name]);
      // index.ts の公開名は、ファイルの関数そのもの（別実装にすり替わっていない）
      expect(indexMod[name], `src/${c}/index の ${name}`).toBe(mod[name]);
    }
  },
);

test('全部入りと package.json の exports が 8 つの分類をすべて含む', async () => {
  const all = functionExports(await import('../src/index'));
  for (const c of categories) {
    const names = functionExports(await import(/* @vite-ignore */ `../src/${c}/index`));
    expect(all).toEqual(expect.arrayContaining(names));
  }
  const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
  const keys = Object.keys(pkg.exports);
  for (const c of categories) {
    expect(keys).toContain(`./${c}`);
    expect(keys).toContain(`./${c}/*`);
  }
});
