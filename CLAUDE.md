# CLAUDE.md

JavaScript で日本語を扱う関数を集めたライブラリ。文字コードの変換は encoding.js（`encoding-japanese` 2.5.0）と同じ出力を返し、
関数ごとにツリーシェイクできる。Node.js でもブラウザでも動かす。開発の手順（関数を足す手順・変更記録・リリース）は README の「開発」にある。

## コードの書き方

lint で止められる決まりは `.oxlintrc.json` に、整形は `.oxfmtrc.json` にある。ここには lint で止められないものを書く。

- 1 ファイルに公開関数 1 つ（`src/<分類>/<関数名>.ts`）。共有する処理は `src/_internal` に置き、ここからは公開しない。
- 公開関数は `export function` で書く。default export は使わない。
- `src` では Node.js の組み込みモジュールと `console` を使わない（ブラウザでも動かすため）。
- モジュールの最上位で処理を走らせない。表は最初に呼ばれたときに作る（`table ??= buildTable()` の形）。`package.json` で `sideEffects: false` を宣言しているので、最上位に副作用があるとツリーシェイクで壊れる。
- 文字列は UTF-16 の単位で扱う。`charCodeAt`・`String.fromCharCode` を `codePointAt` などに書き換えない。
- 速さが要るループは添字の `for` と型付き配列で書く。`for...of` や配列のメソッドに書き換えない。
- 配列の添字の結果に `!` を付けない（`noUncheckedIndexedAccess` は無効なので不要）。
- コードの 16 進リテラルは小文字で書く（`0x3f`）。
- 省略できるプロパティは `?: T | undefined` と書く（利用者が `exactOptionalPropertyTypes` を有効にしていても undefined を渡せるように）。
- 公開関数は引数を実行時にも検査し、型が違えば `TypeError` を投げる。メッセージは英語で `moji-toolkit: ` から始める。

## コメントと文書

- コメント・JSDoc・テスト名・文書は日本語で書く。日本語と英数字の間には半角空白を入れる（「2 単位」「UTF-16 の単位」）。
- コメントには、コードから読み取れない理由を書く。
- 公開関数の JSDoc は、1 行目に「〜する。」の形の要約を書き、`@param 名前 - 説明`・`@returns`・`@throws {TypeError} 〜とき`・`@example` を付ける。`@example` は 1 行に 1 つ、`呼び出し; // 結果` の形で書く（`test/examples.test.ts` が実行して確かめる）。
- テストは `test` で書き、名前は「`<関数名>` は〜」の形にする。

## lint と整形

```bash
pnpm lint
pnpm format
pnpm spell
```

- ファイルを Edit・Write すると、フック（`.claude/hooks/after-edit.sh`）がそのファイルを整形し、lint の指摘があれば返す。返ってきた指摘は直す。
- lint の指摘をどうしても止めるときは、その行だけを止め、理由を書く。ファイル全体では止めない。

  ```ts
  // oxlint-disable-next-line <ルール名> -- 理由
  ```

- 次のルールは、上のコードの書き方とぶつかるので入れていない。指摘に合わせてコードを書き換えない。
  - `unicorn/prefer-code-point`（UTF-16 の単位で扱うため）
  - `unicorn/number-literal-case`（16 進は小文字で書くため）
  - `typescript/prefer-for-of`・`typescript/no-non-null-assertion`（速さが要るループのため）
  - `typescript/no-unnecessary-condition`（型の上ではありえない値も実行時に検査するため）
  - `unicorn/prefer-string-replace-all`（`tsconfig.json` の `lib` が ES2020 で `replaceAll` を使えないため）
  - `typescript/no-unsafe-type-assertion`（内部の型タグで判定してから型を絞る書き方をしているため）
- 綴りの検査に引っかかる正しい単語は `cspell.json` の `words` に足す。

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

- node・tables プロジェクトは `isolate: false` で、同じワーカーが前のファイルの状態を引き継ぐ。
  テストで `globalThis` を変えたら後始末する。`TextDecoder` などは `vi.stubGlobal` で差し替え、
  `installTables()` を呼ぶファイルでは `test/helpers/tables.ts` の `restoreInstalledTablesAfterEach()` を使う。
  漏れは node プロジェクトの setup（`test/setup-node-mode.ts`）が見つけて、後のファイルを失敗させる。
- 型検査は `pnpm typecheck`。`bench` は `dist` を読み込むので型検査に入っていない。`bench` を変えたら、ビルドしてから `pnpm exec tsrs -p tsconfig.bench.json --noEmit` で確かめる。

## コミット

- メッセージは日本語で、1 行目を `<種類>: <要約>` にする。種類は `feat`・`fix`・`perf`・`refactor`・`test`・`build`・`ci`・`docs`・`chore`・`style`。本文には変更の理由と、利用者から見た影響を書く。
- 利用者に影響する変更には `pnpm changeset` で変更記録を添える。
- 整形だけのコミットは分け、そのハッシュを `.git-blame-ignore-revs` に足す。
