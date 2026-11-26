import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// Node 専用のテスト（ファイルシステム・esbuild・Node 固有の TextDecoder 差し替えを使うもの）
// install.test.ts は同梱表と Node の TextDecoder の一致を確かめるため Node 専用
const nodeOnly = [
  'test/treeshake.test.ts',
  'test/tables-mode.test.ts',
  'test/install.test.ts',
  'test/bmp-units.test.ts',
  'test/input-validation-node.test.ts',
];

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'node',
          environment: 'node',
          include: ['test/**/*.test.ts'],
          exclude: ['test/tables-mode.test.ts'],
          // ベンチマークはビルド成果物（dist）を測る。Vite のモジュールランナーを通すとエクスポート参照の
          // オーバーヘッドで実利用より遅く出るため、dist は外部モジュールとして直接 import させる
          server: { deps: { external: [/\/dist\//] } },
        },
      },
      {
        test: {
          name: 'tables',
          environment: 'node',
          include: ['test/**/*.test.ts'],
          exclude: ['test/tables.test.ts', 'test/install.test.ts'],
          setupFiles: ['test/setup-tables-mode.ts'],
        },
      },
      {
        test: {
          name: 'browser',
          include: ['test/**/*.test.ts'],
          exclude: nodeOnly,
          testTimeout: 120_000,
          hookTimeout: 120_000,
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }, { browser: 'firefox' }, { browser: 'webkit' }],
          },
        },
      },
    ],
  },
});
