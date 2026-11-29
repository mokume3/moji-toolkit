# 漢数字と数値の変換 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新しい分類 `number` に `kanjiToNumber(str)`（漢数字 → 数値、読めなければ `NaN`）と `numberToKanji(n, options?)`（数値 → 漢数字、3 つの書き方）を加える。

**Architecture:** `kanjiToNumber` は文字列を添字の `for` で 1 単位ずつ読み、文字を「数字・小さい単位・大きい単位」とその値に引いて、設計書 3 章の決まりどおりに組み立てる。`numberToKanji` は数を 1 万ごとの節に分け、節を書き方ごとの文字で書く。どちらも変換表・`TextDecoder` を使わない。

**Tech Stack:** TypeScript、vitest。encoding.js にない機能なので、正解はテストに書いた値と、2 関数の往復。

**Spec:** `docs/superpowers/specs/2026-11-29-kanji-numerals-design.md`

## Global Constraints

- 範囲は 0 以上 `Number.MAX_SAFE_INTEGER`（9007199254740991）以下の整数。
- `kanjiToNumber`: 読めない・空文字列・範囲を超える → `NaN`。`str` が文字列でなければ `TypeError`（既存の `assertString`）。
- `numberToKanji`: `n` が数値でなければ `TypeError`、負・整数でない・`NaN`・範囲外なら `RangeError`、`options.style` が `'unit' | 'positional' | 'daiji'` 以外（`undefined` を除く）なら `TypeError`。メッセージは英語で `moji-toolkit: ` から始める。
- オプションの型は `NumberToKanjiOptions`（`{ style?: 'unit' | 'positional' | 'daiji' | undefined }`）を `src/types.ts` に置き、`moji-toolkit` と `moji-toolkit/number` から型として公開する。
- 変換表・`TextDecoder` を使わない。モジュールの最上位で処理を走らせない（文字から値への引き方は `switch` か、初めて呼ばれたときに作る表）。
- CLAUDE.md のコードの書き方（1 ファイル 1 公開関数、`charCodeAt` で読む、16 進は小文字、JSDoc の形、`@example` は `呼び出し; // 結果` で結果は式だけ）に従う。
- コミットは、ユーザーの了承を得てから行う（このリポジトリの運用）。

## Review Focus

1. 大字の異体字（壹 貳 參 柒 陌 仟 阡 拾 萬）と全角数字が、ほかの文字と混ぜても読める。
2. 範囲の端: `Number.MAX_SAFE_INTEGER` は読めて、それより 1 大きい数（単位を使う書き方でも、桁の長い数字の並びでも）は `NaN`。
3. 値が 0 の節や数字（「〇十」「〇万」）と、空の節（「万」「億万」）は `NaN`。
4. 途中の位が 0 の数（100000001、1000010000）を `'unit'`・`'daiji'` で書くと、0 の節を飛ばし、読み戻すと同じ数になる。
5. `numberToKanji(-0)` は `'〇'`（`-0` は負の数として扱わない）、`Infinity` は `RangeError`。

---

### Task 1: 分類 `number` と `kanjiToNumber`

**Files:**

- Create: `src/number/kanjiToNumber.ts`
- Create: `src/number/kanjiToNumber.spec.ts`
- Create: `src/number/index.ts`
- Modify: `src/index.ts`（`export * from './number/index';`）
- Modify: `package.json`（`exports` に `./number` と `./number/*` を、ほかの分類と同じ形で足す。`lint:package` の `--include-entrypoints` に `./number/kanjiToNumber` を足す）
- Modify: `tsdown.config.ts`、`test/structure.test.ts`、`test/examples.test.ts`（分類の一覧に `'number'` を足す。`structure.test.ts` のテスト名の「6 つの分類」は「7 つの分類」に）
- Modify: `test/input-validation.test.ts`（文字列を受け取る関数の一覧に `kanjiToNumber` を足す）

**Interfaces:**

- Produces: `kanjiToNumber(str: string): number`

- [ ] **Step 1: 失敗するテストを書く（`src/number/kanjiToNumber.spec.ts`）**

```ts
test.each([
  ['千二百三十四', 1234], ['二〇二四', 2024], ['1万2千', 12000], ['壱萬弐阡', 12000],
  ['十', 10], ['一千', 1000], ['十五', 15], ['百一十', 110], ['千万', 10000000],
  ['〇', 0], ['零', 0], ['〇一', 1], ['一二三四五六七', 1234567], ['１２３', 123],
  ['一万〇〇〇一', 10001], ['二〇二四万', 20240000], ['三億五万', 300050000], ['1兆', 1e12],
  ['壱拾', 10], ['陸佰', 600], ['陸陌', 600], ['柒仟', 7000], ['捌阡', 8000], ['玖萬', 90000],
  ['壹貳參肆伍陸柒捌玖', 123456789], ['壱万二千', 12000],
])('kanjiToNumber は %s を %d と読む', (s, n) => expect(kanjiToNumber(s)).toBe(n));
```

  範囲の端（Review Focus 2）:

  - `kanjiToNumber('九千七兆千九百九十二億五千四百七十四万九百九十一')` と `kanjiToNumber('9007199254740991')` は `Number.MAX_SAFE_INTEGER`。
  - `'九千七兆千九百九十二億五千四百七十四万九百九十二'`・`'9007199254740992'`・`'1'.repeat(400)` は `NaN`。

  読めない書き方（`NaN`。Review Focus 3 を含む）: `''`、`'十百'`、`'万'`、`'億万'`、`'〇万'`、`'三万二億'`、`'一万一万'`、`'12345万'`、`'〇十'`、`'十十'`、`'二三十'`、`'十二三'`、`'1千234'`、`' 十'`、`'十 '`、`'1,234'`、`'三・一四'`、`'-1'`、`'abc'`、`'京'`、`'一京'`。

  `kanjiToNumber(1 as never)` と `kanjiToNumber(null as never)` は `TypeError`。

- [ ] **Step 2: テストを走らせて失敗を確かめる**

  Run: `pnpm exec vitest run --project node src/number/kanjiToNumber.spec.ts`
  Expected: FAIL（`./kanjiToNumber` が見つからない）

- [ ] **Step 3: `kanjiToNumber(str: string): number` を `src/number/kanjiToNumber.ts` に書く**

  文字を「数字（0〜9）・小さい単位（10・100・1000）・大きい単位（10^4・10^8・10^12）」に引き、ほかの文字があれば `NaN`。
  大きい単位を 1 つも含まない文字列で小さい単位もなければ、桁数を問わない数字の並び。それ以外は設計書 3 章の「書き方の決まり」どおり（大きい単位の中の数字の並びは 4 桁まで、単位は大きい順で 2 度出ない、単位の前の数字は 1 つで 0 でない、最後の単位のあとの数字は 1 つ、大きい単位の前の節は省略できず 0 でない）。
  途中の値が `Number.MAX_SAFE_INTEGER` を超えたら `NaN`。JSDoc の `@example` は設計書 1 章の `kanjiToNumber` の 5 行（結果は `1234` などの式だけ）。

  `src/number/index.ts` に `export { kanjiToNumber } from './kanjiToNumber';`、上の Files の設定・テストの一覧も直す。

- [ ] **Step 4: テストを走らせる**

  Run: `pnpm test`（分類を足し、`structure.test.ts`・`examples.test.ts` がファイルを直接読むので全件）
  Expected: すべて PASS

### Task 2: `numberToKanji`

**Files:**

- Create: `src/number/numberToKanji.ts`
- Create: `src/number/numberToKanji.spec.ts`
- Modify: `src/types.ts`（`NumberToKanjiOptions`）
- Modify: `src/number/index.ts`（`numberToKanji` と型 `NumberToKanjiOptions`）、`src/index.ts`（型の一覧に `NumberToKanjiOptions`）
- Modify: `test/input-validation.test.ts`（`numberToKanji` に数値以外を渡すと `TypeError` の 1 件）

**Interfaces:**

- Consumes: `kanjiToNumber(str: string): number`（往復のテストで使う）
- Produces: `numberToKanji(n: number, options?: NumberToKanjiOptions): string`、型 `NumberToKanjiOptions`

- [ ] **Step 1: 失敗するテストを書く（`src/number/numberToKanji.spec.ts`）**

  `'unit'`（省略時と `{ style: 'unit' }` の両方）:
  0 → `'〇'`、1 → `'一'`、10 → `'十'`、11 → `'十一'`、100 → `'百'`、110 → `'百十'`、1000 → `'千'`、1234 → `'千二百三十四'`、10000 → `'一万'`、10001 → `'一万一'`、11000 → `'一万千'`、10000000 → `'千万'`、100000000 → `'一億'`、100000001 → `'一億一'`、1000010000 → `'十億一万'`、120030004 → `'一億二千三万四'`、`Number.MAX_SAFE_INTEGER` → `'九千七兆千九百九十二億五千四百七十四万九百九十一'`、`-0` → `'〇'`。

  `'positional'`: 0 → `'〇'`、2024 → `'二〇二四'`、10000 → `'一〇〇〇〇'`、`Number.MAX_SAFE_INTEGER` → `'九〇〇七一九九二五四七四〇九九一'`。

  `'daiji'`: 0 → `'零'`、10 → `'壱拾'`、11 → `'壱拾壱'`、1234 → `'壱阡弐佰参拾肆'`、10000 → `'壱萬'`、12000 → `'壱萬弐阡'`、56789 → `'伍萬陸阡漆佰捌拾玖'`、100000001 → `'壱億壱'`、1000010000 → `'壱拾億壱萬'`。

  往復: 3 つの書き方それぞれで、0〜100000 のすべての数、10 の累乗（10^0〜10^15）、`Number.MAX_SAFE_INTEGER`、種を固定した疑似乱数で選んだ 0〜`Number.MAX_SAFE_INTEGER` の 10000 個について `kanjiToNumber(numberToKanji(n, { style })) === n`。

  例外: `numberToKanji('1' as never)`・`numberToKanji(1n as never)` は `TypeError`。`-1`・`1.5`・`NaN`・`Infinity`・`Number.MAX_SAFE_INTEGER + 1` は `RangeError`。`{ style: 'foo' as never }` は `TypeError`。`{ style: undefined }` と `{}` は省略時と同じ。

- [ ] **Step 2: テストを走らせて失敗を確かめる**

  Run: `pnpm exec vitest run --project node src/number/numberToKanji.spec.ts`
  Expected: FAIL（`./numberToKanji` が見つからない）

- [ ] **Step 3: `numberToKanji(n: number, options?: NumberToKanjiOptions): string` を `src/number/numberToKanji.ts` に書く**

  `'positional'` は `String(n)` の各桁を〇一二三四五六七八九に置き換える。`'unit'`・`'daiji'` は 1 万ごとの節（兆・億・万・一の位）に分け、値が 0 の節は書かない（全体が 0 なら 〇 か 零）。節の中は千・百・十の位の数字と単位を書き、`'unit'` では十・百・千の前の 1 を書かない。大きい単位の前の節が 1 のとき（「一万」「壱萬」）は 1 を書く。
  大字の文字は 壱 弐 参 肆 伍 陸 漆 捌 玖、拾 佰 阡、萬 億 兆、零。JSDoc の `@example` は設計書 1 章の `numberToKanji` の 3 行。

- [ ] **Step 4: テストを走らせる**

  Run: `pnpm test`
  Expected: すべて PASS

### Task 3: 文書・サイズ・変更記録

**Files:**

- Modify: `README.md`（関数一覧に「### number: 漢数字と数値の変換」の節を kana と text の間に足す。サイズの表を更新する）
- Modify: `.size-limit.json`（`"kanjiToNumber (deep import)"`、`dist/number/kanjiToNumber.mjs`。上限は測った値を切り上げた KB）
- Create: `.changeset/kanji-numerals.md`（`'moji-toolkit': minor`）
- Modify: `docs/benchmarks.md`（サイズの表があれば同じく更新）

- [ ] **Step 1: README の節を書く**

  `moji-toolkit/number`（例: `moji-toolkit/number/kanjiToNumber`）。`kanjiToNumber` と `numberToKanji` の表（関数・内容・例）、読める書き方と `style` の 3 つ、範囲（0〜`Number.MAX_SAFE_INTEGER` の整数）と、読めないときは `NaN` であることを書く。

- [ ] **Step 2: サイズを測る**

  Run: `pnpm build && pnpm size`
  Expected: すべて上限の内。全部入りが 14 KB を超えたら、`.size-limit.json` と README の上限を 15 KB にする（設計書 5 章）。README・`docs/benchmarks.md` の値を測った値に直す。

- [ ] **Step 3: 変更記録と全体の検査**

  Run: `pnpm lint && pnpm typecheck && pnpm spell && pnpm test && pnpm exec vitest run --project node test/treeshake.test.ts`
  Expected: すべて通る（`pnpm spell` は、コミットしない `docs/proposals/` の既知の単語だけが残る）。

- [ ] **Step 4: ユーザーの了承を得てコミットする**

  `feat: 漢数字と数値を変換する関数を足す`。本文に理由と利用者から見た影響を書く。
