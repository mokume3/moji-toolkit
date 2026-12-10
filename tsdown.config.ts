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
  // ESM だけを出す。CJS の利用者は Node.js の require(esm)（20.19・22.12 以降）で読み込める
  format: ['esm'],
  // ESM だけにすると拡張子が .js / .d.ts に変わるので、今までの .mjs / .d.mts に固定する
  fixedExtension: true,
  // typescript は入れず tsrs だけで型定義を作る。tsrs は自動では選ばれないので明示する
  dts: { generator: 'tsrs' },
  clean: true,
});
