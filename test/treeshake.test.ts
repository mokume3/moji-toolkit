import { resolve } from 'node:path';
import { build } from 'esbuild';
import { describe, expect, test } from 'vitest';

const root = resolve(import.meta.dirname, '..');

async function bundle(name: string, minify = true) {
  const result = await build({
    stdin: { contents: `export { ${name} } from './src/index.ts'`, resolveDir: root, loader: 'ts' },
    bundle: true,
    minify,
    metafile: true,
    write: false,
    format: 'esm',
  });
  const inputs = Object.values(result.metafile.outputs).flatMap((o) =>
    Object.entries(o.inputs)
      .filter(([, v]) => v.bytesInOutput > 0)
      .map(([f]) => f),
  );
  return { inputs, text: result.outputFiles[0].text };
}

describe('ツリーシェイキング', () => {
  test.each(['encodeSjis', 'decodeSjis', 'sjisToJis', 'detect', 'toHankakuCase'])(
    '%s だけを使うと 0212 関連はバンドルに入らない',
    async (name) => {
      const { inputs } = await bundle(name);
      expect(inputs.some((f) => f.includes('0212'))).toBe(false);
      expect(inputs).not.toContain('src/tables/generated/base-data.ts');
    },
  );

  test.each(['sjisToJis', 'detect', 'toHankakuCase', 'encodeUtf8'])(
    '%s は変換表を一切含まない',
    async (name) => {
      const { inputs } = await bundle(name);
      expect(inputs.some((f) => f.startsWith('src/tables/'))).toBe(false);
    },
  );

  test('isSjis だけを使うと他の判定関数の本体は入らない', async () => {
    // 圧縮しないバンドルで、関数宣言の有無を直接確かめる
    const { text } = await bundle('isSjis', false);
    expect(text).toMatch(/function sjis\(/);
    for (const other of [
      'utf32',
      'utf16',
      'utf16be',
      'utf16le',
      'binary',
      'ascii',
      'jis',
      'utf8',
      'eucjp',
    ]) {
      expect(text).not.toMatch(new RegExp(`function ${other}\\(`));
    }
  });
});
