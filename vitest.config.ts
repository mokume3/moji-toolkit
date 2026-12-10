import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

/**
 * macOS 27 では、Playwright の Firefox が ~/Library/Application Support/Firefox（プライバシー保護の対象）を
 * 読もうとして「Could not find profile folder」で起動しない（microsoft/playwright#42768）。
 * Firefox にだけ、ホームの代わりになる空のディレクトリを CFFIXED_USER_HOME で渡す。
 * 一時ディレクトリにすると、中にできる Library/Application Support を後から消せないため、固定の場所を使い回す
 */
function firefoxProvider() {
  if (process.platform !== 'darwin') return playwright();
  const home = fileURLToPath(new URL('./.vitest/firefox-home', import.meta.url));
  mkdirSync(home, { recursive: true });
  return playwright({ launchOptions: { env: { ...process.env, CFFIXED_USER_HOME: home } } });
}

// Node 専用のテスト（ファイルシステム・esbuild・Node 固有の TextDecoder 差し替えを使うもの）
// install.test.ts は同梱表と Node の TextDecoder の一致を確かめるため Node 専用
const nodeOnly = [
  'test/treeshake.test.ts',
  'test/tables-mode.test.ts',
  'test/install.test.ts',
  'test/bmp-units.test.ts',
  'test/utf8-native-fallback.test.ts',
  'test/input-validation-node.test.ts',
  'test/structure.test.ts',
  'test/examples.test.ts',
];

export default defineConfig({
  test: {
    // pnpm coverage で測る。対象はライブラリ本体だけ（テスト・生成した表は除く）
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.spec.ts',
        'src/_internal/tables/generated/**',
        'src/_internal/charset/generated/**',
      ],
      // 表示は未到達のある行だけにする（全行 100% のファイルは並べない）
      reporter: [['text', { skipFull: true }], 'text-summary', 'html'],
      reportsDirectory: '.vitest/coverage',
      // 下回ったら失敗させる。分岐の残りは、バイト順や TextDecoder の実装差で分かれる環境依存のもの
      // VS Code の Vitest 拡張（VITEST_VSCODE を付けて起動する）では一部のファイルだけを測ることが多く、
      // 全件を測る前提の下限では必ず失敗するので外す
      thresholds:
        process.env.VITEST_VSCODE === 'true'
          ? {}
          : { statements: 99, branches: 99, functions: 100, lines: 100 },
    },
    projects: [
      {
        test: {
          name: 'node',
          environment: 'node',
          include: ['test/**/*.test.ts', 'src/**/*.spec.ts'],
          exclude: ['test/tables-mode.test.ts'],
          // vitest doctor の計測で約 17% 速い。ファイルの間で状態を引き継ぐので、globalThis や
          // TextDecoder を変えたテストは後始末する（漏れは setup-node-mode.ts が見つける）
          isolate: false,
          setupFiles: ['test/setup-node-mode.ts'],
          // ベンチマークはビルド成果物（dist）を測る。Vite のモジュールランナーを通すとエクスポート参照の
          // オーバーヘッドで実利用より遅く出るため、dist は外部モジュールとして直接 import させる
          server: { deps: { external: [/\/dist\//] } },
        },
      },
      {
        test: {
          name: 'tables',
          environment: 'node',
          include: ['test/**/*.test.ts', 'src/**/*.spec.ts'],
          exclude: ['test/tables.test.ts', 'test/install.test.ts'],
          // node と同じく分離を外す。どのファイルも同じ状態（TextDecoder の制限と同梱表の登録）から始まる
          isolate: false,
          setupFiles: ['test/setup-tables-mode.ts'],
        },
      },
      {
        test: {
          name: 'browser',
          include: ['test/**/*.test.ts', 'src/**/*.spec.ts'],
          exclude: nodeOnly,
          testTimeout: 120_000,
          hookTimeout: 120_000,
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [
              { browser: 'chromium' },
              { browser: 'firefox', provider: firefoxProvider() },
              { browser: 'webkit' },
            ],
          },
        },
      },
    ],
  },
});
