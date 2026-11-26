# JIS 文字集合の判定関数 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `isJisx0201` / `isJisx0208` / `isJisx0212` / `isJisx0213` を mojikit に追加する。

**Architecture:**
- `isJisx0208` / `isJisx0212` は、既存の変換表のビュー（`jisDecodeTable()` / `jis0212DecodeTable()`）の値と、生成した「追加の形」を合わせて、BMP のビット集合を初回に作る。
- `isJisx0213` は、そのビット集合に「JIS X 0213 にだけある文字」を加える。「JIS X 0213 にだけある文字」は、生成データ（圧縮した文字列）として持つ。補助面の文字と 2 文字の並びは、別に持つ。
- ASCII の範囲（U+0000〜U+007F）の文字は、`asciiForms` が真のときだけ、ビット集合で判定する。

**Tech Stack:** TypeScript 7、tsdown、vitest 5、pnpm 12。生成スクリプトは `tsx` と `python3`（照合用）で動かす。

**Spec:** `docs/superpowers/specs/2026-11-27-jis-charset-predicates-design.md`

## Global Constraints

- 公開する関数の形は次のとおり（設計書 3.1）:
  - `isJisx0201(str: string): boolean`
  - `isJisx0208(str: string, options?: JisCharsetOptions): boolean`
  - `isJisx0212(str: string, options?: JisCharsetOptions): boolean`
  - `isJisx0213(str: string, options?: JisCharsetOptions): boolean`
  - `JisCharsetOptions` は `{ asciiForms?: boolean }`。既定は `false` で、型として公開する。
- 文字列のすべての文字が含まれれば `true` を返す。空文字列は `true`。文字列以外は `assertString` で `TypeError` を投げる。
- サロゲートペアは 1 文字として扱う。孤立サロゲートと制御文字は、どの集合にも含まれない。
- ASCII の範囲の形は、`asciiForms: true` のときだけ含める。ASCII の範囲外の別形は、常に含める。
- `isJisx0201` は表を使わない。対象は U+0020〜U+007E、U+00A5、U+203E、U+FF61〜U+FF9F の計 160 字。
- 既存の関数のサイズを増やさない。基準は `encodeSjis` 1.58 KB、`decodeSjis` 1.39 KB、`detect` 1.35 KB。
- 全関数の上限は 12 KB とする。超えた場合は 13 KB に上げる。
- 字数の基準値（計画時に実データで確認済み）:

| 集合 | 既定（`asciiForms: false`） | `asciiForms: true` |
| --- | --- | --- |
| JIS X 0208 の単独の文字 | 6,888 | 6,978（ASCII の形 90） |
| JIS X 0212 の単独の文字 | 6,067 | 6,068（ASCII の形 `~` U+007E） |
| JIS X 0213 の単独の文字 | 11,216 | 11,310（ASCII の形 94） |
| JIS X 0213 の 2 文字の並び | 25 | 25 |

- 規格の位置の数: JIS X 0208 は 6,879（1〜8 区・16〜84 区）、JIS X 0212 は 6,067、JIS X 0213 は 11,233（第 1 面 8,797、第 2 面 2,436）。JIS X 0213 にだけある文字は 4,332 字で、そのうち補助面が 303 字。
- コミットメッセージは日本語で書き、末尾に `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` を付ける。lefthook の整形・lint・型検査・テストを通す。

## Review Focus

1. 補助面の文字と 2 文字の並びが混ざった文字列は `true` になる。例: `isJisx0213('𠮟か゚')`。→ Task 3 のテスト `surrogate pairs and sequences mixed`。
2. 文字列の末尾が上位サロゲートだけの場合は `false` になる。例: `isJisx0213('山\uD842')`。→ Task 2・3 のテスト `lone surrogates`。
3. 並びの後半（U+309A）が単独で現れた場合、または順序が逆の場合は `false` になる。例: `isJisx0213('゚か')`。→ Task 3 のテスト `sequence second half alone`。
4. JIS X 0208 は並びを持たないので、`isJisx0208('か゚')` は `false` になる。→ Task 2 のテスト `no sequences in 0208`。
5. 改行・タブ・BOM（U+FEFF）・半角スペースを含む文字列は、0208 / 0212 / 0213 で `false` になる。`isJisx0201` では、半角スペースは `true`、改行は `false` になる。→ Task 2 のテスト `control and space`。

---

### Task 1: 対応表の同梱と、判定データの生成

**Files:**
- Create: `scripts/data/JIS0208.TXT`, `scripts/data/JIS0212.TXT`, `scripts/data/jisx0213-2004-std.txt`（取得したまま、ヘッダーの利用条件を含めて置く）
- Create: `scripts/gen-charsets.ts`
- Create: `src/charset/pack.ts`
- Create: `src/charset/generated/jis-charsets.ts`（生成物）
- Modify: `package.json`（`"gen:charsets": "tsx scripts/gen-charsets.ts"` を追加）
- Modify: `.oxfmtrc.json`, `.oxlintrc.json`（`src/charset/generated/**` と `scripts/data/**` を除外）
- Test: `test/charset-data.test.ts`

**Interfaces:**
- Produces（`src/charset/pack.ts`）:
  - `packCodePoints(cps: readonly number[]): string`: 昇順のコードポイント列を文字列に詰める。
  - `unpackCodePoints(packed: string): number[]`
  - 形式は builder が決める（例: 差分を可変長にして文字に詰める）。往復で一致すればよい。
- Produces（`src/charset/generated/jis-charsets.ts`）:
  - `JISX0208_EXTRA: readonly number[]`
    - JIS X 0208 の位置にある文字のうち、`jisDecodeTable()` の値と異なる追加の形。昇順で、ASCII の範囲を含む。
  - `JISX0212_EXTRA: readonly number[]`
    - JIS X 0212 の位置の追加の形。同じく昇順で、ASCII の範囲を含む。
  - `JISX0213_ONLY: string`
    - `packCodePoints` で詰めたもの。「JIS X 0208 のビューの値 ∪ `JISX0208_EXTRA`」にない、JIS X 0213 の単独の文字（4,332 字。ASCII の形 4 字と補助面 303 字を含む）。
  - `JISX0213_SEQUENCES: readonly string[]`
    - 25 個の 2 文字の並び（例: `'か゚'`）。

- [ ] **Step 1: 対応表を取得して `scripts/data/` に置く**

取得先:
- `https://www.unicode.org/Public/MAPPINGS/OBSOLETE/EASTASIA/JIS/JIS0208.TXT`
- `https://www.unicode.org/Public/MAPPINGS/OBSOLETE/EASTASIA/JIS/JIS0212.TXT`
- `http://x0213.org/codetable/jisx0213-2004-std.txt`

利用条件はどれも同梱と再配布を認めている。Unicode の 2 つは Unicode の terms of use、x0213 は「use, modify, distribute this table freely」。ファイルは編集しない。

- [ ] **Step 2: 失敗するテストを書く**

`test/charset-data.test.ts`:

```ts
test('packCodePoints / unpackCodePoints round-trip', () => {
  const cps = [0x20, 0x7e, 0x3000, 0x4e00, 0xfa11, 0x20b9f, 0x2a6b2];
  expect(unpackCodePoints(packCodePoints(cps))).toEqual(cps);
  expect(unpackCodePoints(packCodePoints([]))).toEqual([]);
});
test('generated 0213 data has the spec counts', () => {
  const only = unpackCodePoints(JISX0213_ONLY);
  expect(only).toHaveLength(4332);
  expect(only.filter((c) => c > 0xffff)).toHaveLength(303);
  expect(only.filter((c) => c < 0x80).sort((a, b) => a - b)).toEqual([0x22, 0x27, 0x2d, 0x7e]);
  expect(JISX0213_SEQUENCES).toHaveLength(25);
  expect(JISX0213_SEQUENCES).toContain('か゚');
  expect(JISX0213_SEQUENCES).toContain('˩˥');
});
test('0208 / 0212 extra forms', () => {
  // ASCII の範囲外の別形は 9 字
  expect(JISX0208_EXTRA.filter((c) => c >= 0x80)).toEqual([
    0xa2, 0xa3, 0xa5, 0xac, 0x2014, 0x2016, 0x203e, 0x2212, 0x301c,
  ]);
  expect(JISX0208_EXTRA.filter((c) => c < 0x80)).toHaveLength(90);
  expect(JISX0212_EXTRA).toEqual([0xff5e]);
});
```

- [ ] **Step 3: テストが失敗することを確かめる**

Run: `pnpm exec vitest run --project node test/charset-data.test.ts`
Expected: FAIL（モジュールが見つからない）

- [ ] **Step 4: `src/charset/pack.ts` と `scripts/gen-charsets.ts` を書き、`pnpm gen:charsets` で生成する**

生成スクリプトの手順:

1. 3 つの対応表を読む。
   - JIS0208/0212.TXT: 2 列目または 1 列目が JIS コード、次が Unicode。JIS0208.TXT は 3 列で、2 列目が JIS。
   - x0213: `3-XXXX` が第 1 面、`4-XXXX` が第 2 面で、値は `U+XXXX` または `U+XXXX+YYYY`。
2. `src/tables` の `jisDecodeTable()`・`getJis0208Base()`・`jis0212DecodeTable()`・`getJis0212Base()` を読む。生成時の Node の `TextDecoder` を使う（`scripts/gen-tables.ts` と同じやり方）。
3. `python3` を子プロセスで起動し、x0213 の全 11,233 位置を `euc_jis_2004` で読んだ形を得る。
   - 第 1 面は `bytes([j>>8|0x80, j&0xff|0x80])`、第 2 面は `0x8F` を先頭に付ける。
   - x0213 の表の位置だけを読むので、第 2 面の区を絞る必要はない。
4. 各集合の追加の形を作る（設計書 3.3）。
   - **JIS X 0208**: 1〜8 区・16〜84 区の、ビューに値がある位置（6,879）が対象。各位置の「ビュー・WHATWG 基底・JIS0208.TXT・x0213 第 1 面の単独の形」のうち、ビューの値と異なるものを `JISX0208_EXTRA` にする。
   - **JIS X 0212**: JIS0212.TXT の位置（6,067）が対象。ビューに値があって JIS0212.TXT にない位置があれば、例外を投げる（現状は 0 件）。各位置の「ビュー・WHATWG 基底・JIS0212.TXT」の形のうち、ビューの値と異なるものを `JISX0212_EXTRA` にする。ビューにない位置では、JIS0212.TXT の値を基準にする。
   - **JIS X 0213**: x0213 の両面の単独の形と、python の形を合わせる。そこから「ビューの 0208 の値 ∪ `JISX0208_EXTRA`」を除いたものを `JISX0213_ONLY` にする。2 文字の値は `JISX0213_SEQUENCES` にする。
5. Global Constraints の位置の数（6,879 / 6,067 / 11,233）と、生成した件数を確かめる。合わなければ例外を投げる。
6. 生成物の先頭に、出どころと再生成の方法を書く。書き方は `src/tables/generated/*.ts` に倣う。出どころは、x0213.org を正とし、python の `euc_jis_2004` の形も合わせたこと。

- [ ] **Step 5: テストが通ることを確かめる**

Run: `pnpm exec vitest run --project node test/charset-data.test.ts && pnpm typecheck && pnpm lint`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add scripts/data scripts/gen-charsets.ts src/charset package.json .oxfmtrc.json .oxlintrc.json test/charset-data.test.ts
git commit -m "feat: JIS 文字集合の判定データを生成する"
```

### Task 2: `isJisx0201` / `isJisx0208` / `isJisx0212`

**Files:**
- Create: `src/charset/bitset.ts`, `src/charset/jisx0201.ts`, `src/charset/jisx0208.ts`, `src/charset/jisx0212.ts`
- Modify: `src/types.ts`（`JisCharsetOptions` を追加）
- Test: `test/charset.test.ts`

**Interfaces:**
- Consumes: Task 1 の `JISX0208_EXTRA` / `JISX0212_EXTRA`。既存の `jisDecodeTable()`（`src/tables/views.ts`）、`jis0212DecodeTable()`（`src/tables/views-0212.ts`）、`assertString`（`src/internal/bytes.ts`）。
- Produces:
  - `src/charset/bitset.ts`:
    - `createBmpBitset(): Uint8Array`（8,192 バイト）
    - `addToBitset(bits: Uint8Array, cp: number): void`
    - `matchesAll(str: string, bits: Uint8Array, asciiForms: boolean, extra?: { astral?: ReadonlySet<number>; sequences?: ReadonlySet<string> }): boolean`
  - `src/charset/jisx0208.ts`:
    - `jisx0208Bitset(): Uint8Array`（初回に作ってキャッシュする。ASCII の形も含む）
    - `isJisx0208(str: string, options?: JisCharsetOptions): boolean`
  - `src/charset/jisx0212.ts`: `isJisx0212(str: string, options?: JisCharsetOptions): boolean`
  - `src/charset/jisx0201.ts`: `isJisx0201(str: string): boolean`

`matchesAll` の規則:
- 先頭から 1 文字ずつ見る。
- `sequences` があり、今の位置から 2 単位が並びに一致するなら、2 単位進む。
- 上位サロゲートの次に下位サロゲートが続く場合は、補助面の文字として `astral` で判定する。
- それ以外の孤立サロゲートは `false`。
- U+0080 以上は、ビット集合で判定する。
- U+0080 未満は、`asciiForms && ビットが立っている` ときだけ含まれる。

- [ ] **Step 1: 失敗するテストを書く**

`test/charset.test.ts`（主な検証。テスト名はそのまま使う）:

```ts
test('isJisx0208 counts', () => {
  // U+0000〜U+FFFF の単独の文字を数える（サロゲートを除く）
  expect(countBmp((s) => isJisx0208(s))).toBe(6888);
  expect(countBmp((s) => isJisx0208(s, { asciiForms: true }))).toBe(6978);
});
test('isJisx0212 counts', () => {
  expect(countBmp((s) => isJisx0212(s))).toBe(6067);
  expect(countBmp((s) => isJisx0212(s, { asciiForms: true }))).toBe(6068);
  expect(isJisx0212('~')).toBe(false);
  expect(isJisx0212('~', { asciiForms: true })).toBe(true);
  expect(isJisx0212('～')).toBe(true);
});
test('isJisx0201 counts', () => {
  expect(countBmp(isJisx0201)).toBe(160);
});
test('0208 variant forms are accepted', () => {
  for (const s of ['―', '—', '～', '〜', '∥', '‖', '－', '−', '￠', '¢', '￡', '£', '￢', '¬', '￥', '¥', '￣', '‾']) {
    expect(isJisx0208(s)).toBe(true);
  }
});
test('0208 ascii forms follow the option', () => {
  expect(isJisx0208('\\')).toBe(false);
  expect(isJisx0208('ABC')).toBe(false);
  expect(isJisx0208('\\', { asciiForms: true })).toBe(true);
  expect(isJisx0208('ABC', { asciiForms: true })).toBe(true);
  expect(isJisx0208("'", { asciiForms: true })).toBe(false); // 0208 にアポストロフィはない
});
test('outside 0208', () => {
  for (const s of ['﨑', '髙', '①', '㈱', 'ｱ', '丂', '𠮟']) expect(isJisx0208(s)).toBe(false);
  for (const s of ['山田', '凜', '熙', 'Ａ', '　']) expect(isJisx0208(s)).toBe(true);
});
test('no sequences in 0208', () => {
  expect(isJisx0208('か゚')).toBe(false);
});
test('lone surrogates', () => {
  expect(isJisx0208('山\uD842')).toBe(false);
  expect(isJisx0208('\uDC00山')).toBe(false);
});
test('control and space', () => {
  for (const s of ['山\n', '\t', '﻿', ' ']) {
    expect(isJisx0208(s)).toBe(false);
    expect(isJisx0212(s)).toBe(false);
  }
  expect(isJisx0201(' ')).toBe(true);
  expect(isJisx0201('\n')).toBe(false);
  expect(isJisx0201('ｶﾞｯｺｳ ABC\\~¥‾')).toBe(true);
  expect(isJisx0201('ア')).toBe(false);
});
test('empty string and type check', () => {
  expect(isJisx0208('')).toBe(true);
  expect(isJisx0201('')).toBe(true);
  expect(() => isJisx0208(123 as any)).toThrow(/mojikit: expected a string but got number\./);
});
```

`countBmp(pred)` は、テストファイルの中の補助関数として書く。U+0000〜U+FFFF のうちサロゲートを除いた各 1 文字について `pred(String.fromCharCode(c))` が真になる数を返す。

- [ ] **Step 2: テストが失敗することを確かめる**

Run: `pnpm exec vitest run --project node test/charset.test.ts`
Expected: FAIL（モジュールが見つからない）

- [ ] **Step 3: `src/charset/bitset.ts`・`jisx0201.ts`・`jisx0208.ts`・`jisx0212.ts` を実装し、`JisCharsetOptions` を `src/types.ts` に加える**

- `jisx0208Bitset()` は、`jisDecodeTable()` の 1〜8 区・16〜84 区の位置（`k = (区-1)*94 + (点-1)`）の非 0 の値と、`JISX0208_EXTRA` をビット集合に入れる。
- `jisx0212` のビット集合は、`jis0212DecodeTable()` の非 0 の値すべてと、`JISX0212_EXTRA` を入れる。
- `isJisx0201` は範囲の比較だけで判定する。

- [ ] **Step 4: テストが通ることを確かめる**

Run: `pnpm exec vitest run --project node --project tables test/charset.test.ts`
Expected: PASS。`tables` プロジェクトでは `installTables()` 経由の表で通る。

- [ ] **Step 5: Commit**

```bash
git add src/charset src/types.ts test/charset.test.ts
git commit -m "feat: isJisx0201 / isJisx0208 / isJisx0212 を追加"
```

### Task 3: `isJisx0213`

**Files:**
- Create: `src/charset/jisx0213.ts`
- Test: `test/charset.test.ts`（追記）

**Interfaces:**
- Consumes:
  - Task 1 の `JISX0213_ONLY` / `JISX0213_SEQUENCES` / `unpackCodePoints`
  - Task 2 の `jisx0208Bitset()` / `createBmpBitset()` / `addToBitset()` / `matchesAll()`
- Produces: `isJisx0213(str: string, options?: JisCharsetOptions): boolean`

JIS X 0213 のビット集合は、`jisx0208Bitset()` の写しに `JISX0213_ONLY` の BMP 分を加えて作る。0208 用のビット集合は書き換えない。補助面の分は `Set<number>` に、並びは `Set<string>` に入れる。

- [ ] **Step 1: 失敗するテストを書く（`test/charset.test.ts` に追記）**

```ts
test('isJisx0213 counts', () => {
  expect(countBmp((s) => isJisx0213(s)) + countAstralIn0213()).toBe(11216);
  expect(countBmp((s) => isJisx0213(s, { asciiForms: true })) + countAstralIn0213()).toBe(11310);
});
test('0208 is a subset of 0213', () => {
  for (let c = 0; c <= 0xffff; c++) {
    if (c >= 0xd800 && c <= 0xdfff) continue;
    const s = String.fromCharCode(c);
    if (isJisx0208(s, { asciiForms: true })) expect(isJisx0213(s, { asciiForms: true })).toBe(true);
  }
});
test('0213 members', () => {
  for (const s of ['﨑', '𠮟', '𩸽', '①', '㈱', '丂', '俱', '吞', '☃', 'ä', 'か゚', '˩˥', '̀']) {
    expect(isJisx0213(s)).toBe(true);
  }
  for (const s of ['髙', 'ｱ', ' ', '\n']) expect(isJisx0213(s)).toBe(false);
});
test('surrogate pairs and sequences mixed', () => {
  expect(isJisx0213('𠮟か゚山')).toBe(true);
});
test('sequence second half alone', () => {
  expect(isJisx0213('゚')).toBe(false);
  expect(isJisx0213('゚か')).toBe(false);
});
test('lone surrogates in 0213', () => {
  expect(isJisx0213('山\uD842')).toBe(false);
});
test('0213 ascii forms follow the option', () => {
  expect(isJisx0213("'")).toBe(false);
  expect(isJisx0213("'", { asciiForms: true })).toBe(true);
  expect(isJisx0213('～〜＂＇')).toBe(true);
});
```

`countAstralIn0213()` は、テスト内の補助関数として書く。U+10000〜U+10FFFF を走査して、`isJisx0213(String.fromCodePoint(c))` が真になる数を返す（303 になるはず）。

- [ ] **Step 2: テストが失敗することを確かめる**

Run: `pnpm exec vitest run --project node test/charset.test.ts`
Expected: FAIL（`isJisx0213` がない）

- [ ] **Step 3: `src/charset/jisx0213.ts` を実装する**

- [ ] **Step 4: テストが通ることを確かめる**

Run: `pnpm exec vitest run --project node --project tables test/charset.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/charset/jisx0213.ts test/charset.test.ts
git commit -m "feat: isJisx0213 を追加"
```

### Task 4: 公開・サイズ・文書

**Files:**
- Modify: `src/index.ts`（4 関数と `JisCharsetOptions` 型を公開）
- Modify: `test/input-validation.test.ts`（`stringFns` に 4 関数を追加）
- Modify: `test/treeshake.test.ts`（判定関数だけを import したときに、他の関数のコードが入らないことを確かめる。既存のテストの書き方に倣う）
- Modify: `test/tables-mode.test.ts`（`TextDecoder` が日本語に対応せず、`installTables()` もしていない場合に、`isJisx0208` が `MojikitTableUnavailableError` を投げることを確かめる。既存のケースに倣う）
- Modify: `.size-limit.json`（`isJisx0208` と `isJisx0213` の単独計測を追加）
- Modify: `README.md`（「関数一覧」に「### 文字集合の判定」を追加）
- Create: `.changeset/<名前>.md`（minor。「JIS X 0201 / 0208 / 0212 / 0213 の文字集合の判定関数を追加」）

**Interfaces:**
- Consumes: Task 2・3 の 4 関数と `JisCharsetOptions`

- [ ] **Step 1: 入力検査・ツリーシェイク・表なしの環境のテストを追加し、失敗を確かめる**

Run: `pnpm test`
Expected: FAIL（公開されていない）

- [ ] **Step 2: `src/index.ts` で公開し、テストが通ることを確かめる**

Run: `pnpm test && pnpm typecheck && pnpm lint && pnpm format:check`
Expected: PASS

- [ ] **Step 3: サイズの上限を決める**

- `pnpm size` で実測する。
- `isJisx0208` と `isJisx0213` の上限は、実測値の 1.2 倍を 0.5 KB 単位に切り上げた値にする。
- 既存の `encodeSjis` / `decodeSjis` / `detect` が基準値から増えていないことを確かめる。
- 全関数が 12 KB を超えた場合は、上限を 13 KB に上げる。README のサイズ表も実測値に直す。

Run: `pnpm size`
Expected: すべて上限以内

- [ ] **Step 4: README に「### 文字集合の判定」を書く**

次の内容を入れる。
- 4 関数の対象と字数の表（Global Constraints の表）
- `asciiForms` の説明と例（`isJisx0208('ABC')` が既定で `false`、指定すると `true`）
- 両方の形を含む別形の一覧（`JISX0208_EXTRA` の ASCII の範囲外 9 字と、0212 の `～`）
- `isJisx0201` 以外は、変換関数と同じく `TextDecoder` か `installTables()` が必要なこと
- `髙` のような IBM 拡張漢字は、どの集合にも含まれないこと

Run: `pnpm format:check`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/index.ts test .size-limit.json README.md .changeset
git commit -m "feat: JIS 文字集合の判定関数を公開し、README に追記"
```
