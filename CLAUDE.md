# CLAUDE.md

## テストの実行

- 作業の途中は、前回の実行から変わったファイルに関わるテストだけを走らせてよい。

  ```bash
  pnpm test --sinceLastRun
  ```

- 作業の完了を報告する前とコミットする前は、必ず全件を走らせる。

  ```bash
  pnpm test
  ```

- 次の変更をしたときは、途中でも全件を走らせる。`--sinceLastRun` は import でたどったファイルしか見ないので、ファイルを直接読むテストを取りこぼす。
  - `package.json` の `exports` などの変更（`test/structure.test.ts` が `readFileSync` で読む）
  - `src` へのファイルの追加・削除（`test/structure.test.ts` と `test/examples.test.ts` が `readdirSync` で一覧する）
  - ビルド・lint・テストの設定の変更
- `test/treeshake.test.ts` は esbuild で `src` をバンドルするので、`src` を変えても選ばれない。
  `src` のモジュールの最上位（import・export・最上位の文）を変えたら、これも走らせる。

  ```bash
  pnpm exec vitest run --project node test/treeshake.test.ts
  ```
