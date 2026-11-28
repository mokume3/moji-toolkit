# かなの種類の判定関数 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `isHiragana`・`isKatakana`・`isHankana`（すべての文字がその種類なら `true`、`allow` で文字を足せる）を charset に加える。

**Architecture:** 各関数は UTF-16 の単位を添字の `for` で読み、範囲の比較で判定する（含める文字はすべて BMP）。範囲から外れた単位だけを、共有の補助（`src/_internal/charset/allow.ts`）でコードポイントにして `allow` と照らし合わせる。`allow` を渡さない呼び出しでは Set を作らない。

**Tech Stack:** TypeScript、vitest、encoding.js は使わない（照合の正解はテストに書いた範囲）。

**Spec:** `docs/superpowers/specs/2026-11-29-kana-predicates-design.md`

## Global Constraints

- 含める範囲は設計書の 3 章のとおり（下の Task 1・2 のテストに写してある）。
- すべての文字が含まれれば `true`、空文字列は `true`、`str` が文字列でなければ `TypeError`（既存の `assertString`）。
- `allow` が文字列でも `undefined` でもなければ `TypeError`。メッセージは英語で `moji-toolkit: ` から始める。
- オプションの型は `KanaCharsetOptions`（`{ allow?: string | undefined }`）を `src/types.ts` に置き、`moji-toolkit` と `moji-toolkit/charset` から型として公開する。
- 変換表・`TextDecoder` を使わない。モジュールの最上位で処理を走らせない。
- CLAUDE.md のコードの書き方（1 ファイル 1 公開関数、16 進は小文字、`charCodeAt` で UTF-16 の単位を読む、JSDoc の形）に従う。
- コミットは、ユーザーの了承を得てから行う（このリポジトリの運用）。

## Review Focus

1. `allow` にサロゲートペアの文字（`'🍣'`）を渡すと、その文字を含む `str` は `true`。
2. 孤立サロゲートは、`allow` に同じ孤立サロゲートがあるときだけ `true`（`allow` が `'\uD83C'` でも `'🍣'` の上位だけが `str` にあれば `true`、ペアの `'🍣'` は `false`）。
3. `allow: ''`・`allow: undefined`・`options` なし・`{}` は、どれも `allow` なしと同じ。
4. 結合用の濁点が続く並び（`'が'`・`'カ゚'`）は `true`、`'ｶ゙'` は `isHankana` で `false`。
5. `allow` に文字列以外（数値・`null`・配列）を渡すと `TypeError`。`str` が `true` で終わる場合でも、`allow` の検査は先に行う。

---

### Task 1: `isKatakana` と `allow` の共有処理

**Files:**

- Create: `src/_internal/charset/allow.ts`
- Create: `src/charset/isKatakana.ts`
- Create: `src/charset/isKatakana.spec.ts`
- Modify: `src/types.ts`（`KanaCharsetOptions` を足す）
- Modify: `src/charset/index.ts`（`isKatakana` と型 `KanaCharsetOptions` を公開）

**Interfaces:**

- Produces:
  - `allowSet(options: KanaCharsetOptions | undefined): ReadonlySet<number> | undefined`（`allow` を検査してコードポイントの Set にする。`allow` がない・空なら `undefined`。文字列以外なら `TypeError`）
  - `allowedAt(str: string, i: number, allow: ReadonlySet<number> | undefined): number`（`str` の添字 `i` から始まる 1 文字（サロゲートペアは 2 単位、孤立サロゲートは 1 単位）が `allow` に含まれれば消費する単位数（1 か 2）、含まれなければ 0）
  - `isKatakana(str: string, options?: KanaCharsetOptions): boolean`

- [ ] **Step 1: 失敗するテストを書く（`src/charset/isKatakana.spec.ts`）**

```ts
const inKatakana = (c: number) =>
  (c >= 0x30a1 && c <= 0x30fa) || (c >= 0x30fc && c <= 0x30ff) ||
  (c >= 0x31f0 && c <= 0x31ff) || (c >= 0x3099 && c <= 0x309c);

test('isKatakana は全 BMP の 1 文字で設計書の範囲どおり', () => {
  // サロゲート（U+D800〜U+DFFF）を除く U+0000〜U+FFFF の各 1 文字で、isKatakana(String.fromCharCode(c)) === inKatakana(c)
});
test('isKatakana は例の文字列で判定する', () => {
  expect(isKatakana('ハーバー')).toBe(true);
  expect(isKatakana('ヤマダ　タロウ')).toBe(false);
  expect(isKatakana('ヤマダ　タロウ', { allow: '　' })).toBe(true);
  expect(isKatakana('カ゚')).toBe(true);
  expect(isKatakana('ヴァイオリン・ソナタ')).toBe(false);
  expect(isKatakana('')).toBe(true);
  expect(isKatakana('𠮟')).toBe(false);
});
test('isKatakana は allow をコードポイント単位で照らし合わせる', () => {
  expect(isKatakana('スシ🍣', { allow: '🍣' })).toBe(true);
  expect(isKatakana('スシ\ud83c', { allow: '\ud83c' })).toBe(true);
  expect(isKatakana('スシ🍣', { allow: '\ud83c' })).toBe(false);
  expect(isKatakana('スシ\ud83c', { allow: '🍣' })).toBe(false);
  for (const options of [undefined, {}, { allow: undefined }, { allow: '' }]) {
    expect(isKatakana('ア イ', options)).toBe(false);
  }
});
test('isKatakana は文字列でない str・allow で TypeError', () => {
  // isKatakana(1 as never)、isKatakana('', { allow: 1 as never })、{ allow: null as never }、{ allow: ['ア'] as never } が TypeError
});
```

- [ ] **Step 2: テストが失敗することを確かめる**

Run: `pnpm exec vitest run --project node src/charset/isKatakana.spec.ts`
Expected: FAIL（`./isKatakana` が見つからない）

- [ ] **Step 3: 実装する**

`src/types.ts` に `KanaCharsetOptions`（JSDoc 付き）を足す。`allow.ts` に上の 2 関数を書く（`allowSet` の TypeError のメッセージは `'moji-toolkit: allow must be a string of characters to accept.'`）。
`isKatakana.ts` は、`assertString` のあと `allowSet(options)` を先に呼び（Review Focus 5）、各単位を範囲で比べ、外れたら `allowedAt` が 0 なら `false`、そうでなければその単位数だけ進める。JSDoc には `@example` を 2〜3 行（Step 1 の例から）。`src/charset/index.ts` に `isKatakana` と `type KanaCharsetOptions` を足す。

- [ ] **Step 4: テストが通ることを確かめる**

Run: `pnpm exec vitest run --project node src/charset/isKatakana.spec.ts test/structure.test.ts test/examples.test.ts`
Expected: PASS

### Task 2: `isHiragana` と `isHankana`

**Files:**

- Create: `src/charset/isHiragana.ts`・`src/charset/isHiragana.spec.ts`
- Create: `src/charset/isHankana.ts`・`src/charset/isHankana.spec.ts`
- Modify: `src/charset/index.ts`

**Interfaces:**

- Consumes: Task 1 の `allowSet`・`allowedAt`・`KanaCharsetOptions`
- Produces: `isHiragana(str: string, options?: KanaCharsetOptions): boolean`、`isHankana(str: string, options?: KanaCharsetOptions): boolean`

- [ ] **Step 1: 失敗するテストを書く**

Task 1 の全 BMP のテストと同じ形で、範囲は次のとおり。

```ts
const inHiragana = (c: number) =>
  (c >= 0x3041 && c <= 0x3096) || (c >= 0x3099 && c <= 0x309f) || c === 0x30fc;
const inHankana = (c: number) => c >= 0xff66 && c <= 0xff9f;
```

例のテスト:

```ts
expect(isHiragana('らーめん')).toBe(true);
expect(isHiragana('がゝ')).toBe(true);
expect(isHiragana('ひらがな、カタカナ')).toBe(false);
expect(isHiragana('やまだ たろう', { allow: ' ' })).toBe(true);
expect(isHankana('ｶﾞｯｺｳ')).toBe(true);
expect(isHankana('ｶﾞｯｺｳ｡')).toBe(false);
expect(isHankana('ｶ゙')).toBe(false);
expect(isHankana('ﾔﾏﾀﾞ ﾀﾛｳ', { allow: ' ' })).toBe(true);
```

あわせて、両関数とも文字列でない `str`・`allow` で `TypeError` になることを確かめる。

- [ ] **Step 2: テストが失敗することを確かめる**

Run: `pnpm exec vitest run --project node src/charset/isHiragana.spec.ts src/charset/isHankana.spec.ts`
Expected: FAIL（モジュールが見つからない）

- [ ] **Step 3: 実装し、`src/charset/index.ts` に 2 行足す**

形は `isKatakana` と同じ（範囲だけが違う）。

- [ ] **Step 4: テストが通ることを確かめる**

Run: `pnpm exec vitest run --project node src/charset test/structure.test.ts test/examples.test.ts`
Expected: PASS

### Task 3: 文書・変更記録・全体の確認

**Files:**

- Modify: `README.md`（charset の節に「かなの種類の判定」を足す。範囲の表、含めない文字の例、`allow` の例。サイズの表の全部入りを測り直した値に）
- Create: `.changeset/kana-predicates.md`（`'moji-toolkit': minor`。3 関数を足したこと）
- Modify: `.size-limit.json`（`isKatakana (deep import)`、`dist/charset/isKatakana.mjs`、上限 `1 KB`）

- [ ] **Step 1: 文書と設定を書く**

- [ ] **Step 2: 全体を確かめる**

Run: `pnpm test && pnpm lint && pnpm typecheck && pnpm format:check && pnpm size && pnpm exec vitest run --project node test/treeshake.test.ts && pnpm lint:package`
Expected: すべて成功。`pnpm size` で `all` が 14 KB 以下、`isKatakana (deep import)` が 1 KB 以下。

Run: `pnpm exec vitest run --project browser src/charset`
Expected: PASS（Chromium・Firefox・WebKit）

- [ ] **Step 3: ユーザーの了承を得てコミットする**

```bash
git add src/_internal/charset/allow.ts src/charset src/types.ts README.md .changeset/kana-predicates.md .size-limit.json docs/superpowers
git commit  # feat: ひらがな・カタカナ・半角カタカナの判定関数を足す
```
