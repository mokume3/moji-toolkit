# 関数ごとのベンチマーク

moji-toolkit の公開関数を 1 つずつ測った結果。encoding.js との比較は [benchmarks.md](benchmarks.md) にある。

## 環境

- CPU: Apple M4 Pro
- Node.js: v26.13.1
- vitest 5.1.2（`vitest bench`、各関数 1 秒を 10 回）
- 測った日: 2026-11-30

## 実行方法

```sh
pnpm bench:functions    # tsdown でビルドしてから、bench/functions.bench.ts を 10 回走らせて平均する（約 22 分）
pnpm bench:functions 3  # 回数を変える
```

結果の表は `.vitest/bench-functions.md` に書き出される（1 回ごとの結果は `.vitest/bench-functions-<回>.json`）。この文書の表はそれを分類ごとに分けて写したもの。

## 測り方

- 入力は [benchmarks.md](benchmarks.md) と同じ、漢字・ひらがな・カタカナ・ASCII・半角カナ・記号の混在文 54 万字（`bench/data.ts`。表では「文」）。
  バイト列の入力は、この文を各文字コードで符号化したもの（SJIS 999,336 バイト、EUC-JP 1,015,287 バイト、JIS 1,422,390 バイト、UTF-8 1,490,574 バイト、UTF-16 は 108 万バイト前後）。
- 判定の関数（`is` で始まるもの）は、最後まで調べる入力で測る。`isBinary` は偽になる UTF-8 の文、ほかは真になる入力を渡す。
  文字集合の判定は、文から条件に合う字だけを残して 54 万字まで繰り返した文字列を使う（JIS X 0212 だけは、EUC-JP の 3 バイトの列を復号して集めた漢字）。
- `romajiToKana` の入力は、文のひらがなとカタカナ 54 万字を `kanaToRomaji` で書いたローマ字（約 106 万字）。
  `base64Decode`・`urlDecode` の入力は、SJIS のバイト列を `base64Encode`・`urlEncode` で書いたもの（約 133 万字・約 264 万字）。
- 漢数字と和暦の関数は 1 件が小さいので、1 万件をまとめて 1 回として測り、1 件あたりの時間を出した。
  - `kanjiToNumber`・`numberToKanji`: 0 以上 1 兆未満の 1 万個の数（`numberToKanji` の既定の書き方で書いた漢数字）。
  - `parseWareki`・`toWareki`: 1873-01-01 から 13 日おきの 1 万日（`toWareki` の既定の書き方で書いた和暦）。
- 表を作る初回コストは、各関数を先に 1 回呼んで測定から除いた（初回コストは [benchmarks.md](benchmarks.md) にある）。
- moji-toolkit はビルド成果物 `dist/index.mjs` を測る。
- 大きな入力（ローマ字・Base64・パーセントエンコードの文字列、コード単位の配列、漢数字・和暦の 1 万件）は、使うベンチの中で作り、終わったら手放す。
  大きな値が生きたままだと GC の負担が増え、ほかの関数まで遅く出る（SJIS エンコードが 1.6ms から 2.4ms になった）。
- ベンチは、1 回ごとに新しいプロセスで 10 回走らせた（`bench/functions-repeat.mjs`）。表の「10 回の平均」は各回の平均時間の平均、「最小〜最大」は 10 回の中の最も速い回と遅い回。
  JIT や GC の状態はプロセスごとに変わるので、1 つのプロセスで回数を増やすより、プロセスを分けたほうがばらつきを拾える。

## 結果

### encoding: 文字列とバイト列の変換

| 関数            | 入力               | 10 回の平均 |       最小〜最大 |
| --------------- | ------------------ | ----------: | ---------------: |
| `encodeSjis`    | 文                 |     1.63 ms | 1.58 ms〜1.67 ms |
| `encodeEucjp`   | 文                 |     1.68 ms | 1.59 ms〜1.71 ms |
| `encodeJis`     | 文                 |     2.08 ms | 1.99 ms〜2.13 ms |
| `encodeUtf8`    | 文                 |     0.21 ms | 0.20 ms〜0.22 ms |
| `encodeUtf16`   | 文                 |     0.67 ms | 0.65 ms〜0.69 ms |
| `encodeUtf16be` | 文                 |     0.67 ms | 0.64 ms〜0.69 ms |
| `encodeUtf16le` | 文                 |     0.67 ms | 0.65 ms〜0.69 ms |
| `decodeSjis`    | SJIS               |     2.20 ms | 2.09 ms〜2.28 ms |
| `decodeEucjp`   | EUC-JP             |     2.03 ms | 1.93 ms〜2.11 ms |
| `decodeJis`     | JIS                |     2.40 ms | 2.25 ms〜2.48 ms |
| `decodeUtf8`    | UTF-8              |     0.60 ms | 0.57 ms〜0.64 ms |
| `decodeUtf16`   | UTF-16（BOM 付き） |     1.83 ms | 1.74 ms〜1.91 ms |
| `decodeUtf16be` | UTF-16BE           |     1.72 ms | 1.64 ms〜1.75 ms |
| `decodeUtf16le` | UTF-16LE           |     1.41 ms | 1.35 ms〜1.47 ms |

### convert: バイト列のまま文字コードを変える

| 関数               | 入力               | 10 回の平均 |       最小〜最大 |
| ------------------ | ------------------ | ----------: | ---------------: |
| `sjisToEucjp`      | SJIS               |     3.31 ms | 3.15 ms〜3.51 ms |
| `sjisToJis`        | SJIS               |     3.51 ms | 3.33 ms〜3.70 ms |
| `sjisToUtf8`       | SJIS               |     2.37 ms | 2.28 ms〜2.48 ms |
| `eucjpToSjis`      | EUC-JP             |     2.98 ms | 2.87 ms〜3.07 ms |
| `eucjpToJis`       | EUC-JP             |     1.49 ms | 1.41 ms〜1.53 ms |
| `eucjpToUtf8`      | EUC-JP             |     2.24 ms | 2.14 ms〜2.28 ms |
| `jisToSjis`        | JIS                |     3.32 ms | 3.16 ms〜3.43 ms |
| `jisToEucjp`       | JIS                |     1.70 ms | 1.64 ms〜1.73 ms |
| `jisToUtf8`        | JIS                |     2.26 ms | 2.17 ms〜2.31 ms |
| `utf8ToSjis`       | UTF-8              |     2.25 ms | 2.18 ms〜2.31 ms |
| `utf8ToEucjp`      | UTF-8              |     2.30 ms | 2.23 ms〜2.36 ms |
| `utf8ToJis`        | UTF-8              |     2.69 ms | 2.61 ms〜2.75 ms |
| `utf16ToUtf16be`   | UTF-16（BOM 付き） |     0.58 ms | 0.55 ms〜0.61 ms |
| `utf16ToUtf16le`   | UTF-16（BOM 付き） |     0.54 ms | 0.52 ms〜0.59 ms |
| `utf16beToUtf16`   | UTF-16BE           |     0.61 ms | 0.58 ms〜0.62 ms |
| `utf16beToUtf16le` | UTF-16BE           |     0.54 ms | 0.52 ms〜0.56 ms |
| `utf16leToUtf16`   | UTF-16LE           |     0.57 ms | 0.54 ms〜0.59 ms |
| `utf16leToUtf16be` | UTF-16LE           |     0.54 ms | 0.52 ms〜0.57 ms |

### detect: 文字コードの判定

| 関数        | 入力               | 10 回の平均 |       最小〜最大 |
| ----------- | ------------------ | ----------: | ---------------: |
| `detect`    | SJIS               |     1.89 ms | 1.80 ms〜1.97 ms |
| `detect`    | UTF-8              |     1.15 ms | 1.10 ms〜1.18 ms |
| `isAscii`   | ASCII              |     0.36 ms | 0.35 ms〜0.39 ms |
| `isBinary`  | UTF-8              |     1.00 ms | 0.93 ms〜1.09 ms |
| `isSjis`    | SJIS               |     1.51 ms | 1.46 ms〜1.61 ms |
| `isEucjp`   | EUC-JP             |     1.07 ms | 1.02 ms〜1.10 ms |
| `isJis`     | JIS                |       19 ns |     14 ns〜20 ns |
| `isUtf8`    | UTF-8              |     1.13 ms | 1.06 ms〜1.30 ms |
| `isUtf16`   | UTF-16（BOM 付き） |       23 ns |     21 ns〜27 ns |
| `isUtf16be` | UTF-16BE           |       37 ns |     35 ns〜38 ns |
| `isUtf16le` | UTF-16LE           |       37 ns |     35 ns〜39 ns |
| `isUtf32`   | UTF-32BE           |       53 ns |     51 ns〜56 ns |

### charset: 文字集合の判定

| 関数         | 入力              | 10 回の平均 |       最小〜最大 |
| ------------ | ----------------- | ----------: | ---------------: |
| `isJisx0201` | ASCII と半角カナ  |     1.20 ms | 1.15 ms〜1.23 ms |
| `isJisx0208` | 全角だけの文      |     1.13 ms | 1.08 ms〜1.24 ms |
| `isJisx0212` | JIS X 0212 の漢字 |     1.07 ms | 1.02 ms〜1.18 ms |
| `isJisx0213` | 全角だけの文      |     1.78 ms | 1.73 ms〜1.89 ms |
| `isHiragana` | ひらがな          |     0.70 ms | 0.69 ms〜0.71 ms |
| `isKatakana` | カタカナ          |     0.71 ms | 0.69 ms〜0.79 ms |
| `isHankana`  | 半角カナ          |     0.85 ms | 0.84 ms〜0.86 ms |

### kana: かな・ローマ字・全角半角の変換

| 関数             | 入力               | 10 回の平均 |         最小〜最大 |
| ---------------- | ------------------ | ----------: | -----------------: |
| `toHankakuCase`  | 文                 |     1.06 ms |   1.03 ms〜1.08 ms |
| `toZenkakuCase`  | 文                 |     1.21 ms |   1.17 ms〜1.23 ms |
| `toHiraganaCase` | 文                 |     2.77 ms |   2.61 ms〜2.94 ms |
| `toKatakanaCase` | 文                 |     2.38 ms |   2.28 ms〜2.43 ms |
| `toHankanaCase`  | 文                 |     3.55 ms |   3.40 ms〜3.77 ms |
| `toZenkanaCase`  | 文                 |     1.16 ms |   1.11 ms〜1.28 ms |
| `toHankakuSpace` | 文                 |     1.67 ms |   1.65 ms〜1.70 ms |
| `toZenkakuSpace` | 文                 |     35.3 µs |   34.1 µs〜36.0 µs |
| `kanaToRomaji`   | 文                 |    34.86 ms | 33.87 ms〜36.17 ms |
| `kanaToRomaji`   | ひらがなとカタカナ |    67.77 ms | 65.68 ms〜69.28 ms |
| `romajiToKana`   | ローマ字           |    83.33 ms | 81.39 ms〜86.61 ms |

### number: 漢数字と数値の変換

| 関数            | 入力          | 1 件あたりの平均 |     最小〜最大 |
| --------------- | ------------- | ---------------: | -------------: |
| `kanjiToNumber` | 漢数字 1 万件 |           160 ns | 153 ns〜166 ns |
| `numberToKanji` | 数値 1 万件   |           237 ns | 232 ns〜241 ns |

### date: 和暦と西暦の変換

| 関数          | 入力          | 1 件あたりの平均 |    最小〜最大 |
| ------------- | ------------- | ---------------: | ------------: |
| `parseWareki` | 和暦 1 万件   |           102 ns | 99 ns〜107 ns |
| `toWareki`    | 年月日 1 万件 |            51 ns |  50 ns〜52 ns |

### text: URL・Base64 とその他

| 関数           | 入力                 | 10 回の平均 |         最小〜最大 |
| -------------- | -------------------- | ----------: | -----------------: |
| `base64Encode` | SJIS                 |     7.88 ms |   7.72 ms〜8.01 ms |
| `base64Decode` | Base64               |     5.91 ms |   5.67 ms〜6.08 ms |
| `urlEncode`    | SJIS                 |    35.63 ms | 34.74 ms〜36.53 ms |
| `urlDecode`    | パーセントエンコード |    20.07 ms | 19.39 ms〜20.86 ms |
| `stringToCode` | 文                   |     0.60 ms |   0.58 ms〜0.61 ms |
| `codeToString` | コード単位の配列     |     1.25 ms |   1.22 ms〜1.27 ms |

## 読み方

- `isJis`・`isUtf16`・`isUtf16be`・`isUtf16le`・`isUtf32` は数十 ns。入力の先頭（エスケープの列、BOM、最初の数バイトの並び）で決まり、全体を走査しないため。
- `toZenkakuSpace` は `String.prototype.replace` で半角スペースだけを置き換えるので、空白の少ない文では速い（35µs）。
- `kanaToRomaji`・`romajiToKana` は、ほかのかな変換より 1 桁遅い（54 万字で 35〜83ms）。1 字ずつ表を引いて文字列をつなぐ作りのため。処理の量は文字数に比例する。
- `urlEncode`・`urlDecode` は 1 バイトを 3 文字で書くので、出力（入力）が大きく、20〜36ms かかる。
- 10 回の最小と最大の差は、72 件のうち 53 件で平均の 10% 以内。差が大きいのは、数十 ns しかかからない `isJis`（32%）・`isUtf16`（23%）と、`isUtf8`（21%）・`isBinary`（16%）。
