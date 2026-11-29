import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: [
    'src/index.ts',
    'src/tables/index.ts',
    ...['encoding', 'convert', 'detect', 'charset', 'kana', 'number', 'date', 'text'].map(
      (c) => `src/${c}/index.ts`,
    ),
  ],
  // 1 モジュールを 1 つの出力ファイルにする。dist/<分類>/<関数名>.* をワイルドカードの入口で公開する
  unbundle: true,
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
});
