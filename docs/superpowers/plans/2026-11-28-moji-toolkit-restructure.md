# moji-toolkit への改名と構成の作り直し 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** パッケージ名を `moji-toolkit` に変え、61 個の公開関数を es-toolkit と同じ「1 関数 1 ファイル＋隣の spec＋分類ごと・関数ごとの入口」の構成にする。関数の振る舞いは変えない。

**Architecture:**
- 公開関数は `src/<分類>/<関数名>.ts` に 1 つずつ置く。共有の本体は `src/_internal/` に移す。
- 分類ごとの `index.ts` は手で書く。ずれはテストで検出する。
- ビルドは tsdown の `unbundle` で、1 モジュールを 1 つの出力ファイルにする。`package.json` の `exports` は、分類の入口とワイルドカード `./<分類>/*` で公開する。

**Tech Stack:** TypeScript 7、tsdown 0.23（`unbundle`）、vitest 5（projects: node / tables / browser）、size-limit、publint、@arethetypeswrong/cli、pnpm 12、oxlint / oxfmt / cspell、lefthook

**Spec:** `docs/superpowers/specs/2026-11-28-moji-toolkit-restructure-design.md`（承認済み）

## Global Constraints

- 出力・投げるエラー・バンドルサイズを変えない。例外は改名によるエラーメッセージの接頭辞とエラークラス名だけ（設計書 2）。
- 照らし合わせる基準は encoding-japanese 2.5.0。版は固定のまま。
- ライブラリは Node 20 以上で動くこと（`engines.node >= 20`）。開発用ツールは Node 22 以上でよい。
- 1 つの `src/<分類>/<関数名>.ts` が公開するのは、ファイル名と同じ名前の関数 1 つだけ（型の import は可）。
- テストの件数は、分割で増えてもよい。減ってはいけない（vitest の 3 つの実行設定それぞれで）。
- サイズは、Task 1 の前に記録した実測値からの増加を 1% 以内にする。上限（limit）の値は変えない（設計書 3.8）。
- コメント・JSDoc・コミットメッセージは日本語。コミットの末尾に `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` を付ける。
- 各タスクの終わりに、`pnpm typecheck`・`pnpm lint`・`pnpm format:check`・`pnpm spell`・`pnpm test` がすべて通ること。
- `docs/superpowers/` の過去の文書は書き換えない。
- 作業は作業用ブランチ `refactor/moji-toolkit-structure` で行う。`gh repo rename` と push は、実行する直前に設計者に確認する（設計書 3.1）。

## Review Focus

1. 関数ごとの入口から読み込んだ関数と、`moji-toolkit/tables` の `installTables()` が、同じ表の登録を共有すること（ESM・CJS の両方）→ Task 9 のスモークで確かめる。
2. Node 20 で `require('moji-toolkit/encoding/encodeSjis')` のように、CJS から関数ごとの入口を読めること → Task 9 の `smoke.cjs`。
3. 型解決が node10・node16・bundler の各方式で、関数ごとの入口でも通ること。arethetypeswrong はワイルドカードを自動では列挙しないので、各分類から 1 つ以上の入口を明示して検査する → Task 9。
4. 関数ごとの入口から投げられた `TableUnavailableError` が、全部入りから import した `TableUnavailableError` と `instanceof` で一致すること → Task 9 のスモーク。
5. `*.spec.ts` がビルド成果物と npm パッケージに入らないこと → Task 9 で `pnpm pack --dry-run` の一覧を確かめる。

---

## 分類の移行手順（Task 3〜8 で共通）

Task 3〜8 は、分類ごとに次の手順を踏む。各タスクの表には、その分類の関数・今の置き場所・移すテストを示す。

1. **元のテストの件数を記録する。**
   - `pnpm exec vitest list --project node --project tables --project browser` の出力から、対象のテストファイルの件数を控える。
   - 控えた件数は、タスクの報告に書く。
2. **関数ごとに `src/<分類>/<関数名>.ts` を作る。**
   - 本体は、今のモジュールから移すか、`_internal/` の部品を呼ぶ形にする。振る舞いは変えない。
   - 複数の関数で使う本体は `src/_internal/` に移す。中の分け方は任せる。
3. **JSDoc を付ける（設計書 3.7）。**
   - 日本語の一言の説明、`@param`、`@returns`、`@throws`（投げる場合）、`@example` を書く。
   - 今あるファイル先頭・関数の上の注記（encoding.js との差、挙動の説明）は消さずに JSDoc へ移す。
4. **`src/<分類>/<関数名>.spec.ts` を作る。**
   - 表に示した元のテストのうち、その関数のものを移す。
   - 複数の関数を `describe.each` / `test.each` で回すテストは、関数ごとの spec に分ける。共通の入力・照合の手順は `test/helpers/` に置いて共有する。
   - `@example` と同じ例を、`test('JSDoc の例', …)` として入れる。
5. **`src/<分類>/index.ts` を書く。** その分類の関数を、表の順で 1 行ずつ公開する。その分類の関数が使う型も、`../types` から再公開する。
6. **`src/index.ts` を直す。** その分類の公開を、`export * from './<分類>/index'` に置き換える。
7. **古いモジュールとテストを消す。**
   - 古いモジュールは、もう使われていないことを確かめてから消す。
   - 移し終えた `test/*.test.ts` も消す。
8. **`test/treeshake.test.ts` を直す。** ファイルの場所を前提にした検査を、新しい場所に合わせる。何を確かめるかは変えない。
9. **件数を比べる。** 再び `vitest list` を取り、手順 1 の件数以上であることを確かめる。
10. **検査を通してコミットする。** Global Constraints の検査をすべて通してから、コミットする。

---

### Task 1: moji-toolkit に改名する

**Files:**
- Modify:
  - `package.json`（`name` / `homepage` / `bugs` / `repository`）
  - `src/internal/bytes.ts`・`src/detect/detect.ts`（メッセージの接頭辞）
  - `src/tables/errors.ts`（クラス名・型名・メッセージ）
  - `src/tables/registry.ts`（キーとコメント）
  - `src/index.ts`
  - `README.md`・`docs/migration.md`・`docs/benchmarks.md`
  - `.size-limit.json`・`.changeset/jis-charset-predicates.md`・`bench/data.ts`・`scripts/gen-tables.ts`・`cspell.json`
- Test:
  - `test/tables.test.ts`・`test/input-validation.test.ts`・`test/detect.test.ts`・`test/charset.test.ts`（`mojikit` を含むもの）

**Interfaces:**
- Produces:
  - `export class TableUnavailableError extends Error { readonly view: string; readonly reason: TableUnavailableReason }`
  - `export type TableUnavailableReason = 'unsupported' | 'checksum-mismatch'`
  - `error.name === 'TableUnavailableError'`
  - エラーメッセージの接頭辞は `moji-toolkit:`。表のエラーメッセージの文面は `moji-toolkit: conversion table "<view>" is unavailable (<reason>). Call installTables() from "moji-toolkit/tables" once before converting.`
  - 登録先のキー: `Symbol.for('moji-toolkit.tables.v1')`

- [ ] **Step 1: 作業用ブランチを作り、サイズとテストの基準を記録する**

```bash
git switch -c refactor/moji-toolkit-structure
mkdir -p .superpowers/restructure-baseline
pnpm size > .superpowers/restructure-baseline/size.txt
pnpm exec vitest list --project node --project tables --project browser > .superpowers/restructure-baseline/tests.txt
```

`.superpowers/` は Git の管理対象外。この 2 つのファイルは Task 10 で比べるのに使う。

- [ ] **Step 2: テストを新しい名前に直して、落ちることを確かめる**

`test/tables.test.ts:206` と `:289` を、次のように直す。
- 登録先のキーは `Symbol.for("moji-toolkit.tables.v1")`。
- エラーは `TableUnavailableError` で、`name` が `'TableUnavailableError'`、メッセージに `moji-toolkit/tables` を含む。

`mojikit:` の接頭辞を照らし合わせている検査（`test/input-validation.test.ts`・`test/detect.test.ts` など）も、`moji-toolkit:` に直す。

Run: `pnpm test`
Expected: FAIL（名前とメッセージの不一致）

- [ ] **Step 3: ソース・文書・設定の `mojikit` を `moji-toolkit` に変える**

- 対象は Files に挙げたものすべて。`grep -rIn -i mojikit --exclude-dir={node_modules,dist,.git,.superpowers} --exclude-dir=docs/superpowers .` の結果が 0 件になるまで直す。
- `MojikitTableUnavailableError` は `TableUnavailableError` に、`MojikitTableUnavailableReason` は `TableUnavailableReason` に変える。
- `package.json` の URL は `https://github.com/mokume3/moji-toolkit`（`#readme` / `/issues` / `git+….git`）にする。
- `cspell.json` から `mojikit` を外し、必要な単語を足す。

- [ ] **Step 4: テストを通す**

Run: `pnpm test && pnpm test:browser && pnpm size && pnpm lint:package`
Expected: PASS。サイズは Step 1 の記録と同じ値。

- [ ] **Step 5: コミット**

```bash
git add -A
git commit -m "refactor: パッケージ名を moji-toolkit に変える"
```

---

### Task 2: 共有の部品を `src/_internal/` に移し、spec を探す場所を加える

**Files:**
- Move（中身は変えない）:
  - `src/internal/bytes.ts`・`src/internal/fallback.ts` → `src/_internal/`
  - `src/tables/` のうち `install.ts` を除くすべて（`generated/` を含む）→ `src/_internal/tables/`
  - `src/charset/bitset.ts`・`pack.ts`・`generated/` → `src/_internal/charset/`
  - `src/text/kana-table.ts` → `src/_internal/`
- Create: `src/tables/index.ts`（`install.ts` の中身。`installTables` を公開する）。`src/tables/install.ts` は消す。
- Modify:
  - `scripts/gen-tables.ts`・`scripts/gen-charsets.ts`（出力先）
  - `tsdown.config.ts`（入口 `tables: 'src/tables/index.ts'`）
  - `vitest.config.ts`
  - `cspell.json`（`ignorePaths` の `src/**/generated/**` は、そのままで新しい場所にも当たることを確かめる）
  - すべての import のパス

**Interfaces:**
- Produces:
  - 共有の部品の置き場所: `src/_internal/bytes.ts`・`src/_internal/fallback.ts`・`src/_internal/tables/*`・`src/_internal/charset/*`
  - `moji-toolkit/tables` の入口: `src/tables/index.ts`
  - vitest の 3 つの実行設定が、`test/**/*.test.ts` と `src/**/*.spec.ts` の両方を探す。

- [ ] **Step 1: ファイルを移し、import のパスを直す**

- `git mv` で移す。移した後、`pnpm typecheck` が通るまで import を直す。
- 生成スクリプトの出力先は、移した先の `generated/` にする。
- `pnpm gen:tables` と `pnpm gen:charsets` を実行し、`git diff --stat` で生成物に差がないことを確かめる。

- [ ] **Step 2: vitest の設定を直す**

- 3 つの実行設定の `include` を `['test/**/*.test.ts', 'src/**/*.spec.ts']` にする。
- `node` の `exclude` と `tables` の `exclude`、ブラウザ用の `nodeOnly` は、今は `test/` のファイル名のまま変えない。
- コメントの「Node 専用」の説明も、そのまま残す。

- [ ] **Step 3: 全検査を通す**

Run: `pnpm test && pnpm test:browser && pnpm size && pnpm lint:package`
Expected:
- PASS
- テストの件数は Task 1 と同じ。
- サイズは基準の記録と同じか、1% 以内。

- [ ] **Step 4: コミット**

```bash
git add -A
git commit -m "refactor: 共有の部品を src/_internal に移し、spec を探す場所を加える"
```

---

### Task 3: `text` 分類（6 関数）

「分類の移行手順」に従う。

| 関数 | 今の置き場所 | 移すテスト |
| --- | --- | --- |
| `codeToString` `stringToCode` | `src/text/code.ts` | `test/text.test.ts` の `stringToCode / codeToString`（両方の spec に分ける） |
| `urlEncode` `urlDecode` | `src/text/url.ts` | `test/text.test.ts` の `urlEncode は全バイト値で一致`・`urlDecode` の `test.each`、`空入力` の該当部分 |
| `base64Encode` `base64Decode` | `src/text/base64.ts` | `test/text.test.ts` の `base64 の往復と一致`・`base64Decode は不正な文字…`、`空入力` の該当部分 |

- base64 の内部の部品は `src/_internal/` に移してよい。

- [ ] **Step 1〜10: 「分類の移行手順」を実行する**
  - Expected: `test/text.test.ts` が消え、`src/text/*.spec.ts` が 6 つできる。
  - 件数は、元の件数（JSDoc の例の 6 件を除く）以上。
  - 全検査が通る。

```bash
git commit -m "refactor: text 分類を 1 関数 1 ファイルにする"
```

---

### Task 4: `kana` 分類（8 関数）

| 関数 | 今の置き場所 | 移すテスト |
| --- | --- | --- |
| `toHankakuCase` `toZenkakuCase` `toHiraganaCase` `toKatakanaCase` `toHankanaCase` `toZenkanaCase` `toHankakuSpace` `toZenkakuSpace` | `src/text/kana.ts` | `test/kana.test.ts` の 3 つの `test.each`（全 BMP・濁点の連続と末尾・8192 単位超え）を関数ごとに分ける |

- 3 つの照合手順は `test/helpers/kana.ts` に置き、各 spec から呼ぶ。
- `src/text/kana.ts` の共有部品は `src/_internal/` に移す。

- [ ] **Step 1〜10: 「分類の移行手順」を実行する**
  - Expected: `test/kana.test.ts` が消える。
  - 各関数の spec に、元の 3 種類の照合と JSDoc の例がある。
  - `src/text/` にかな関係のファイルが残らない。

```bash
git commit -m "refactor: kana 分類を 1 関数 1 ファイルにする"
```

---

### Task 5: `charset` 分類（4 関数）

| 関数 | 今の置き場所 | 移すテスト |
| --- | --- | --- |
| `isJisx0201` | `src/charset/jisx0201.ts` | `test/charset.test.ts` の `isJisx0201 counts`、`control and space`・`empty string and type check` の該当部分 |
| `isJisx0208` | `src/charset/jisx0208.ts` | `isJisx0208 counts`・`0208 variant forms…`・`0208 ascii forms…`・`outside 0208`・`no sequences in 0208`・`lone surrogates`、上記 2 つの共通テストの該当部分 |
| `isJisx0212` | `src/charset/jisx0212.ts` | `isJisx0212 counts`、共通テストの該当部分 |
| `isJisx0213` | `src/charset/jisx0213.ts` | `isJisx0213 counts`・`0208 is a subset of 0213`・`0213 members`・`sequence lookup…`・`surrogate pairs and sequences mixed`・`sequence second half alone`・`lone surrogates in 0213`・`0213 ascii forms…` |

- `matchesAll with extra (astral and sequences)` は公開していない部品のテストなので、`test/charset-data.test.ts` に移す。
- `isJisx0208` が `isJisx0213` から使う表の作成（今の `jisx0208Bitset()`）は、`src/_internal/charset/` に移す。
- `test/treeshake.test.ts:61-75` の `src/charset/jisx0208.ts`・`jisx0213.ts`・`pack.ts`・`generated/` の場所を、新しい場所に直す。

- [ ] **Step 1〜10: 「分類の移行手順」を実行する**
  - Expected: `test/charset.test.ts` が消える。
  - ツリーシェイクの 2 つの検査が、新しい場所で同じことを確かめて通る。

```bash
git commit -m "refactor: charset 分類を 1 関数 1 ファイルにする"
```

---

### Task 6: `detect` 分類（11 関数）

| 関数 | 今の置き場所 | 移すテスト |
| --- | --- | --- |
| `detect` | `src/detect/detect.ts` | `test/detect.test.ts` の `detect（既定順）が一致`・`detect（候補指定）が一致`、`ArrayBuffer と配列の入力も同じ結果` の該当部分 |
| `isUtf32` `isUtf16` `isUtf16be` `isUtf16le` `isBinary` `isAscii` `isJis` `isUtf8` `isEucjp` `isSjis` | `src/detect/is.ts` | `個別の判定関数が一致` を関数ごとに分ける。`ArrayBuffer と配列…` の該当部分も |

- 判定の走査関数（今の `function sjis(` など）は `src/_internal/detect.ts` などに移す。
- `detect` は、走査関数を直接使う。
- `test/treeshake.test.ts:42-59` の「`isSjis` だけを使うと他の判定関数の本体は入らない」は、新しい場所でも同じことを確かめる。
  - 関数宣言の名前で見ているので、走査関数の名前を変えた場合は検査の正規表現も合わせる。

- [ ] **Step 1〜10: 「分類の移行手順」を実行する**
  - Expected: `test/detect.test.ts` が消える。

```bash
git commit -m "refactor: detect 分類を 1 関数 1 ファイルにする"
```

---

### Task 7: `encoding` 分類（14 関数）

| 関数 | 今の置き場所 | 移すテスト |
| --- | --- | --- |
| `encodeUtf8` `decodeUtf8` | `src/codecs/utf8.ts` | `test/unicode.test.ts` の `encodeUtf8 は全 BMP と絵文字で一致`・デコードの 3 つ・`ArrayBuffer / 配列…` の該当部分 |
| `encodeUtf16` `encodeUtf16be` `encodeUtf16le` `decodeUtf16` `decodeUtf16be` `decodeUtf16le` | `src/codecs/utf16.ts` | `test/unicode.test.ts:27` の `test.each` を関数ごとに。デコードと入力型のテストの該当部分も |
| `encodeSjis` `decodeSjis` | `src/codecs/sjis.ts` | `test/sjis.test.ts` のすべて（`表の遅延生成`・`フォールバックが多い入力` は、表を作る側の関数の spec へ） |
| `encodeEucjp` `decodeEucjp` `encodeJis` `decodeJis` | `src/codecs/eucjp.ts`・`src/codecs/jis.ts` | `test/eucjp-jis.test.ts` のすべて。`describe.each(codecs)` は `encodeEucjp` と `encodeJis` の spec に分ける |

- 変換の本体（`sjisEncode`・`eucjpEncode`・`jisEncode`・`jisUtf8Bytes`・UTF-8 / UTF-16 の部品）は、`src/_internal/` に移す。`convert` 分類（Task 8）もこれを使う。
- `utf8BytesOf は encoding.js のエラーメッセージ用バイト列と一致` は公開していない部品のテストなので、`test/` に残す（例: `test/utf8-internal.test.ts`）。
- `長い入力（1024 単位以上）の復号` の EUC-JP / JIS は、それぞれの decode の spec へ移す。
- `test/bmp-units.test.ts`・`test/input-validation.test.ts`・`test/tables.test.ts` が import している場所を、新しい場所に直す。
- `vitest.config.ts` の除外一覧も、新しい場所に直す。

- [ ] **Step 1〜10: 「分類の移行手順」を実行する**
  - Expected: `test/unicode.test.ts`・`test/sjis.test.ts`・`test/eucjp-jis.test.ts` が消える。
  - `src/codecs/` がなくなる。

```bash
git commit -m "refactor: encoding 分類を 1 関数 1 ファイルにする"
```

---

### Task 8: `convert` 分類（18 関数）

| 関数 | 今の置き場所 | 移すテスト |
| --- | --- | --- |
| `sjisToEucjp` `sjisToJis` `eucjpToSjis` `eucjpToJis` `jisToSjis` `jisToEucjp` | `src/convert/japanese.ts` | `test/japanese-convert.test.ts` の 2 つの `test.each` を関数ごとに |
| `utf8ToSjis` `utf8ToEucjp` `utf8ToJis` `sjisToUtf8` `eucjpToUtf8` `jisToUtf8` | `src/convert/utf8.ts` | `test/direct-convert.test.ts:93-160`（`describe.each` を関数ごとに分ける。全件照合の `{ timeout: 30_000 }` は残す） |
| `utf16ToUtf16be` `utf16ToUtf16le` `utf16beToUtf16le` `utf16leToUtf16be` `utf16beToUtf16` `utf16leToUtf16` | `src/convert/utf16.ts` | `test/direct-convert.test.ts:162-200` を関数ごとに |

- `direct-convert.test.ts:202` の「新しい Uint8Array を返し、入力型を問わない」は、各関数の spec に分ける。
- `:260` の `compositions` の検査は、関数どうしの組み合わせのテストなので、`test/convert-compositions.test.ts` に残す。
- 共有の本体（`fromUtf8`・`writeRawFallback`・`firstCodePoint`・`copyPairs`・`fromUtf16`・`toUtf16` と、`japanese.ts` の部品）は `src/_internal/` に移す。
- UTF-8 の全件照合の入力（`allTwoByteSequences` など）と照合の手順は、`test/helpers/` に置いて 3 つの spec から使う。

- [ ] **Step 1〜10: 「分類の移行手順」を実行する**
  - Expected: `test/japanese-convert.test.ts`・`test/direct-convert.test.ts` が消える。
  - `src/` の下に残る直下のフォルダは、6 つの分類・`tables`・`_internal` だけになる。

```bash
git commit -m "refactor: convert 分類を 1 関数 1 ファイルにする"
```

---

### Task 9: 分類ごと・関数ごとの入口とビルド

**Files:**
- Modify:
  - `tsdown.config.ts`
  - `package.json`（`exports` / `typesVersions` / `scripts.lint:package` / `main` / `module` / `types`）
  - `scripts/smoke.mjs`・`scripts/smoke.cjs`
  - `.size-limit.json`
- Create:
  - `test/structure.test.ts`（設計書 3.5 のずれの検出）
  - 必要なら `.attw.json`

**Interfaces:**
- Consumes: Task 3〜8 の `src/<分類>/index.ts`、Task 2 の `src/tables/index.ts`
- Produces:
  - 出力は `dist/<分類>/<関数名>.{mjs,cjs,d.mts,d.cts}`・`dist/<分類>/index.*`・`dist/index.*`・`dist/tables/index.*`
  - `exports` のキーは、`.`・`./tables`・`./encoding`・`./convert`・`./detect`・`./charset`・`./kana`・`./text`、各分類の `/*`、`./package.json`

- [ ] **Step 1: ずれの検出テストを書く（落ちることを確かめる）**

`test/structure.test.ts` に、次の 3 つを書く。

```ts
const categories = ['encoding', 'convert', 'detect', 'charset', 'kana', 'text'];

test.each(categories)('%s の各ファイルは index.ts から同じ名前で公開される', async (c) => {
  // src/<c>/ の .ts（index.ts と .spec.ts を除く）のファイル名の集合と、
  // `await import(`../src/${c}/index.ts`)` の公開名（関数のもの）の集合が一致する
});
test.each(categories)('%s の各ファイルはファイル名と同じ名前の関数を 1 つだけ公開する', async (c) => {
  // 各ファイルを import し、関数である公開名が [ファイル名] だけ
});
test('全部入りと package.json の exports が 6 つの分類をすべて含む', async () => {
  // src/index.ts の公開名が、6 つの分類の index.ts の公開名の和集合を含む
  // package.json の exports に `./${c}` と `./${c}/*` がある
});
```

検出が働くことを確かめるため、一時的に `src/text/index.ts` から 1 行消して実行する。
- Run: `pnpm exec vitest run test/structure.test.ts`
- Expected: FAIL（text の公開が足りない）
- 確かめたら、消した行を戻す。

- [ ] **Step 2: ビルドを 1 モジュール 1 ファイルにする**

`tsdown.config.ts` を次の内容にする。

```ts
entry: [
  'src/index.ts',
  'src/tables/index.ts',
  ...['encoding', 'convert', 'detect', 'charset', 'kana', 'text'].map((c) => `src/${c}/index.ts`),
],
unbundle: true,
format: ['esm', 'cjs'],
dts: true,
clean: true,
```

- 出力の拡張子は、今と同じ `.mjs` / `.cjs` / `.d.mts` / `.d.cts` にする（`fixedExtension` などで合わせる）。
- `pnpm build` 後に `ls dist/encoding` で、関数ごとのファイルがあることを確かめる。
- `*.spec.ts` は入口から import されないので、出力に入らないはず。`find dist -name '*spec*'` が空であることを確かめる。

- [ ] **Step 3: `package.json` の入口を書く**

- `exports`:
  - `.` と `./tables` は、`dist/index.*` と `dist/tables/index.*` に当てる。
  - 各分類の `./<分類>` は、`dist/<分類>/index.*` に当てる。
  - 各分類の `./<分類>/*` は、`dist/<分類>/*.mjs` / `*.cjs` と、型の `*.d.mts` / `*.d.cts` に当てる。
  - `import` / `require` の条件の中で、`types` を先に置く（今の形と同じ）。
  - `./package.json` も加える。
- `typesVersions`: `{ "*": { "*": ["./dist/*.d.cts", "./dist/*/index.d.cts"] } }`
- `main` / `module` / `types`: `dist/index.*` のまま。
- `scripts.lint:package`: `pnpm run build && publint && attw --pack . --include-entrypoints ./encoding/encodeSjis ./convert/sjisToUtf8 ./detect/isSjis ./charset/isJisx0208 ./kana/toHiraganaCase ./text/base64Encode`

arethetypeswrong で node10 の型解決が通らない場合は、設計書 3.4 の代わりの案に戻す。
- `typesVersions` を全部入りと `tables` だけにする。
- `.attw.json` で、分類と関数の入口の node10 を検査の対象から外す。
- 戻した場合は、その旨を報告に書く。

Run: `pnpm lint:package`
Expected: publint が `All good!`、arethetypeswrong が `No problems found`

- [ ] **Step 4: スモークを広げる**

`scripts/smoke.mjs` と `scripts/smoke.cjs` で、相対パスではなくパッケージ名（自己参照）で読み込む。

- 読み込むもの:
  - `moji-toolkit`
  - 6 つの分類の入口（それぞれから関数を 1 つ）
  - 関数ごとの入口（`moji-toolkit/encoding/encodeSjis`・`moji-toolkit/encoding/decodeSjis`・`moji-toolkit/detect/detect`）
  - `moji-toolkit/tables`
- 今の `check()` を、関数ごとの入口から読んだ関数で回す。`installTables()` の前と後の両方で回す。
- 次の 2 つを足す。
  - 全部入りの `encodeSjis` と `moji-toolkit/encoding/encodeSjis` が、同じ関数であること（`===`）。
  - 全部入りの `TableUnavailableError` と `moji-toolkit/tables` の側で使われるクラスが、同じであること。
- 自己参照が CJS で使えない場合は、`require.resolve` の対象を `package.json` の `exports` 経由で読む別の方法に切り替える。切り替えた場合は、報告に書く。

Run: `pnpm build && node scripts/smoke.mjs && node scripts/smoke.cjs`
Expected: `ok before installTables` と `ok after installTables` が両方の形式で出る

- [ ] **Step 5: サイズの計測を足す**

`moji-toolkit/tables` の計測の `path` を、新しい出力 `dist/tables/index.mjs` に直す。そのうえで、関数ごとの入口の計測を 1 つ足す。

```json
{ "name": "encodeSjis (deep import)", "path": "dist/encoding/encodeSjis.mjs", "import": "{ encodeSjis }", "limit": "3 KB", "gzip": true }
```

Run: `pnpm size`
Expected:
- 既存の計測は、基準の記録（`.superpowers/restructure-baseline/size.txt`）から 1% 以内。
- 足した計測は、全部入りの `encodeSjis` 以下。

- [ ] **Step 6: パッケージの中身を確かめる**

Run: `pnpm pack --dry-run 2>&1 | grep -E 'spec|src/' ; echo "exit=$?"`
Expected: 何も出ず `exit=1`（spec と src が入っていない）

- [ ] **Step 7: 全検査を通してコミットする**

Run: `pnpm test && pnpm test:browser && pnpm size && pnpm lint:package`
Expected: PASS

```bash
git add -A
git commit -m "feat: 分類ごと・関数ごとの入口を加え、ビルドを 1 モジュール 1 ファイルにする"
```

---

### Task 10: 文書と、移行前後の照合

**Files:**
- Modify: `README.md`・`docs/migration.md`
- Create: `.changeset/moji-toolkit-structure.md`

- [ ] **Step 1: README を直す（設計書 3.9）**

- 関数一覧を 6 つの分類ごとに並べる。各分類の見出しに、import のパスを書く。
  - 例: `moji-toolkit/encoding`
  - 関数ごとの例: `moji-toolkit/encoding/encodeSjis`
- 冒頭の使い方に、全部入り・分類ごと・関数ごとの 3 つの import の例を載せる。
- 「開発」の節に、関数を足すときの手順を書く。
  1. `src/<分類>/<関数名>.ts` を作り、JSDoc を書く
  2. 隣に `<関数名>.spec.ts` を書く
  3. `src/<分類>/index.ts` に 1 行足す
  4. `pnpm test` で、ずれの検出テストが通ることを確かめる

- [ ] **Step 2: 移行ガイドと changeset を書く**

- `docs/migration.md` の import の例に、分類ごとの入口も使えることを 1 行足す。
- changeset（`minor`）には、改名と入口の追加を書く。

- [ ] **Step 3: 移行前後のテストを照らし合わせる**

- `pnpm exec vitest list --project node --project tables --project browser` を、`.superpowers/restructure-baseline/tests.txt` と比べる。
  - 3 つの実行設定それぞれで、件数が基準以上であることを確かめる。
- 元のテストファイルごとに、移した先の spec を対応表にする。
  - 置き場所は `.superpowers/restructure-baseline/mapping.md`。
  - 基準にあったテストの名前がどれも、新しい一覧のどこかにあることを確かめる。分割で名前が変わったものは、対応表に書く。

- [ ] **Step 4: 全検査を通してコミットする**

Run: `pnpm typecheck && pnpm lint && pnpm format:check && pnpm spell && pnpm test && pnpm test:browser && pnpm size && pnpm lint:package && pnpm build && node scripts/smoke.mjs && node scripts/smoke.cjs`
Expected: すべて PASS

```bash
git add -A
git commit -m "docs: moji-toolkit の構成と入口を README と移行ガイドに書く"
```

GitHub のリポジトリ名の変更と push は、このタスクの後で設計者に確認してから行う（Global Constraints）。
