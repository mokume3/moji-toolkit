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
      expect(inputs).not.toContain('src/_internal/tables/generated/base-data.ts');
    },
  );

  test.each(['sjisToJis', 'detect', 'toHankakuCase', 'encodeUtf8'])(
    '%s は変換表を一切含まない',
    async (name) => {
      const { inputs } = await bundle(name);
      expect(inputs.some((f) => /^src\/(_internal\/)?tables\//.test(f))).toBe(false);
    },
  );

  test('isSjis だけを使うと他の判定関数の本体は入らない', async () => {
    // 圧縮しないバンドルで、関数宣言の有無を直接確かめる
    const { text } = await bundle('isSjis', false);
    expect(text).toMatch(/function scanSjis\(/);
    for (const other of [
      'scanUtf32',
      'scanUtf16',
      'scanUtf16be',
      'scanUtf16le',
      'scanBinary',
      'scanAscii',
      'scanJis',
      'scanUtf8',
      'scanEucjp',
    ]) {
      expect(text).not.toMatch(new RegExp(`function ${other}\\(`));
    }
  });

  test('isJisx0201 だけを使うと変換表も判定用のデータも入らない', async () => {
    const { inputs } = await bundle('isJisx0201');
    expect(inputs.some((f) => /^src\/(_internal\/)?tables\//.test(f))).toBe(false);
    expect(inputs).not.toContain('src/_internal/charset/generated/jis-charsets.ts');
    expect(inputs).not.toContain('src/charset/isJisx0208.ts');
    expect(inputs).not.toContain('src/_internal/charset/jisx0208.ts');
  });

  test('isJisLevel1・isJisLevel2 だけを使うと判定用の生成データと変換関数の本体は入らない', async () => {
    for (const name of ['isJisLevel1', 'isJisLevel2']) {
      const { inputs, text } = await bundle(name, false);
      expect(inputs).not.toContain('src/_internal/charset/generated/jis-charsets.ts');
      expect(inputs).not.toContain('src/_internal/charset/jisx0208.ts');
      expect(inputs.some((f) => f.includes('0212') || f.includes('0213'))).toBe(false);
      expect(text).not.toMatch(/function (encodeSjis|decodeSjis|encodeEucjp|decodeEucjp)\(/);
    }
  });

  test('isJisx0208 だけを使うと 0213 のデータと変換関数の本体は入らない', async () => {
    const { inputs, text } = await bundle('isJisx0208', false);
    expect(inputs).not.toContain('src/charset/isJisx0213.ts');
    expect(inputs).not.toContain('src/_internal/charset/pack.ts');
    expect(inputs.some((f) => f.includes('0212'))).toBe(false);
    expect(text).not.toMatch(/JISX0213_ONLY|unpackCodePoints/);
    expect(text).not.toMatch(/function (encodeSjis|decodeSjis|encodeEucjp|decodeEucjp)\(/);
  });
});
