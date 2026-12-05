# 関数ごとのベンチマーク

moji-toolkit の公開関数を 1 つずつ測った結果。encoding.js との比較は [benchmarks.md](benchmarks.md) にある。

## 環境

- CPU: Apple M4 Pro
- Node.js: v26.14.0
- vitest 5.1.2（`vitest bench`、各関数 1 秒を 10 回）
- 測った日: 2026-12-06

## 実行方法

```sh
pnpm bench:functions     # tsdown でビルドしてから、bench/functions.bench.ts を 3 回走らせて平均する（約 6 分）
pnpm bench:functions 10  # 回数を変える（この文書の表は 10 回。約 22 分）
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
- この文書の表は、1 回ごとに新しいプロセスで 10 回走らせた結果（`pnpm bench:functions 10`）。表の「10 回の平均」は各回の平均時間の平均、「最小〜最大」は 10 回の中の最も速い回と遅い回。
  JIT や GC の状態はプロセスごとに変わるので、1 つのプロセスで回数を増やすより、プロセスを分けたほうがばらつきを拾える。

## 結果

### encoding: 文字列とバイト列の変換

| 関数            | 入力               | 10 回の平均 |       最小〜最大 |
| --------------- | ------------------ | ----------: | ---------------: |
| `encodeSjis`    | 文                 |     1.70 ms | 1.68 ms〜1.72 ms |
| `encodeEucjp`   | 文                 |     1.74 ms | 1.70 ms〜1.86 ms |
| `encodeJis`     | 文                 |     2.15 ms | 2.12 ms〜2.23 ms |
| `encodeUtf8`    | 文                 |     0.22 ms | 0.21 ms〜0.23 ms |
| `encodeUtf16`   | 文                 |     0.71 ms | 0.69 ms〜0.83 ms |
| `encodeUtf16be` | 文                 |     0.71 ms | 0.69 ms〜0.83 ms |
| `encodeUtf16le` | 文                 |     0.71 ms | 0.69 ms〜0.84 ms |
| `decodeSjis`    | SJIS               |     2.27 ms | 2.22 ms〜2.32 ms |
| `decodeEucjp`   | EUC-JP             |     2.08 ms | 2.04 ms〜2.13 ms |
| `decodeJis`     | JIS                |     2.48 ms | 2.38 ms〜2.61 ms |
| `decodeUtf8`    | UTF-8              |     0.64 ms | 0.64 ms〜0.66 ms |
| `decodeUtf16`   | UTF-16（BOM 付き） |     0.33 ms | 0.33 ms〜0.33 ms |
| `decodeUtf16be` | UTF-16BE           |     0.31 ms | 0.31 ms〜0.32 ms |
| `decodeUtf16le` | UTF-16LE           |     0.32 ms | 0.32 ms〜0.33 ms |

### convert: バイト列のまま文字コードを変える

| 関数               | 入力               | 10 回の平均 |       最小〜最大 |
| ------------------ | ------------------ | ----------: | ---------------: |
| `sjisToEucjp`      | SJIS               |     3.51 ms | 3.48 ms〜3.59 ms |
| `sjisToJis`        | SJIS               |     3.71 ms | 3.66 ms〜3.84 ms |
| `sjisToUtf8`       | SJIS               |     2.45 ms | 2.42 ms〜2.48 ms |
| `eucjpToSjis`      | EUC-JP             |     3.17 ms | 3.12 ms〜3.29 ms |
| `eucjpToJis`       | EUC-JP             |     1.54 ms | 1.51 ms〜1.57 ms |
| `eucjpToUtf8`      | EUC-JP             |     2.29 ms | 2.25 ms〜2.32 ms |
| `jisToSjis`        | JIS                |     3.54 ms | 3.51 ms〜3.57 ms |
| `jisToEucjp`       | JIS                |     1.76 ms | 1.72 ms〜1.84 ms |
| `jisToUtf8`        | JIS                |     2.33 ms | 2.31 ms〜2.38 ms |
| `utf8ToSjis`       | UTF-8              |     2.34 ms | 2.32 ms〜2.38 ms |
| `utf8ToEucjp`      | UTF-8              |     2.36 ms | 2.33 ms〜2.39 ms |
| `utf8ToJis`        | UTF-8              |     2.77 ms | 2.74 ms〜2.86 ms |
| `utf16ToUtf16be`   | UTF-16（BOM 付き） |     0.62 ms | 0.60 ms〜0.65 ms |
| `utf16ToUtf16le`   | UTF-16（BOM 付き） |     0.57 ms | 0.56 ms〜0.59 ms |
| `utf16beToUtf16`   | UTF-16BE           |     0.65 ms | 0.64 ms〜0.65 ms |
| `utf16beToUtf16le` | UTF-16BE           |     0.58 ms | 0.56 ms〜0.61 ms |
| `utf16leToUtf16`   | UTF-16LE           |     0.60 ms | 0.59 ms〜0.63 ms |
| `utf16leToUtf16be` | UTF-16LE           |     0.58 ms | 0.56 ms〜0.60 ms |

### detect: 文字コードの判定

| 関数        | 入力               | 10 回の平均 |       最小〜最大 |
| ----------- | ------------------ | ----------: | ---------------: |
| `detect`    | SJIS               |     2.03 ms | 1.99 ms〜2.15 ms |
| `detect`    | UTF-8              |     1.20 ms | 1.18 ms〜1.22 ms |
| `isAscii`   | ASCII              |     0.38 ms | 0.36 ms〜0.40 ms |
| `isBinary`  | UTF-8              |     1.01 ms | 0.97 ms〜1.10 ms |
| `isSjis`    | SJIS               |     1.67 ms | 1.60 ms〜1.79 ms |
| `isEucjp`   | EUC-JP             |     1.18 ms | 1.12 ms〜1.38 ms |
| `isJis`     | JIS                |       20 ns |     19 ns〜20 ns |
| `isUtf8`    | UTF-8              |     1.20 ms | 1.15 ms〜1.28 ms |
| `isUtf16`   | UTF-16（BOM 付き） |       23 ns |     21 ns〜24 ns |
| `isUtf16be` | UTF-16BE           |       39 ns |     38 ns〜39 ns |
| `isUtf16le` | UTF-16LE           |       39 ns |     39 ns〜40 ns |
| `isUtf32`   | UTF-32BE           |       54 ns |     53 ns〜54 ns |

### charset: 文字集合の判定

| 関数         | 入力              | 10 回の平均 |       最小〜最大 |
| ------------ | ----------------- | ----------: | ---------------: |
| `isJisx0201` | ASCII と半角カナ  |     1.27 ms | 1.25 ms〜1.30 ms |
| `isJisx0208` | 全角だけの文      |     1.14 ms | 1.14 ms〜1.15 ms |
| `isJisx0212` | JIS X 0212 の漢字 |     1.08 ms | 1.07 ms〜1.08 ms |
| `isJisx0213` | 全角だけの文      |     1.19 ms | 1.19 ms〜1.20 ms |
| `isHiragana` | ひらがな          |     0.71 ms | 0.71 ms〜0.72 ms |
| `isKatakana` | カタカナ          |     0.71 ms | 0.71 ms〜0.71 ms |
| `isHankana`  | 半角カナ          |     0.87 ms | 0.86 ms〜0.87 ms |

### kana: かな・ローマ字・全角半角の変換

| 関数             | 入力               | 10 回の平均 |       最小〜最大 |
| ---------------- | ------------------ | ----------: | ---------------: |
| `toHankakuCase`  | 文                 |     1.11 ms | 1.10 ms〜1.13 ms |
| `toZenkakuCase`  | 文                 |     1.27 ms | 1.26 ms〜1.32 ms |
| `toHiraganaCase` | 文                 |     1.22 ms | 1.22 ms〜1.24 ms |
| `toKatakanaCase` | 文                 |     1.28 ms | 1.26 ms〜1.30 ms |
| `toHankanaCase`  | 文                 |     1.61 ms | 1.59 ms〜1.63 ms |
| `toZenkanaCase`  | 文                 |     1.18 ms | 1.17 ms〜1.18 ms |
| `toHankakuSpace` | 文                 |     0.40 ms | 0.40 ms〜0.41 ms |
| `toZenkakuSpace` | 文                 |     37.6 µs | 37.0 µs〜39.7 µs |
| `kanaToRomaji`   | 文                 |     4.50 ms | 4.42 ms〜4.89 ms |
| `kanaToRomaji`   | ひらがなとカタカナ |     8.23 ms | 8.13 ms〜8.54 ms |
| `romajiToKana`   | ローマ字           |     6.36 ms | 6.24 ms〜6.65 ms |

### number: 漢数字と数値の変換

| 関数            | 入力          | 1 件あたりの平均 |     最小〜最大 |
| --------------- | ------------- | ---------------: | -------------: |
| `kanjiToNumber` | 漢数字 1 万件 |           174 ns | 170 ns〜183 ns |
| `numberToKanji` | 数値 1 万件   |           245 ns | 242 ns〜254 ns |

### date: 和暦と西暦の変換

| 関数          | 入力          | 1 件あたりの平均 |     最小〜最大 |
| ------------- | ------------- | ---------------: | -------------: |
| `parseWareki` | 和暦 1 万件   |           104 ns | 102 ns〜106 ns |
| `toWareki`    | 年月日 1 万件 |            52 ns |   51 ns〜52 ns |

### text: URL・Base64 とその他

| 関数           | 入力                 | 10 回の平均 |       最小〜最大 |
| -------------- | -------------------- | ----------: | ---------------: |
| `base64Encode` | SJIS                 |     48.1 µs | 46.3 µs〜49.1 µs |
| `base64Decode` | Base64               |     2.03 ms | 1.95 ms〜2.11 ms |
| `urlEncode`    | SJIS                 |     4.29 ms | 3.86 ms〜4.52 ms |
| `urlDecode`    | パーセントエンコード |     4.56 ms | 4.47 ms〜4.63 ms |
| `stringToCode` | 文                   |     0.84 ms | 0.83 ms〜0.85 ms |
| `codeToString` | コード単位の配列     |     1.29 ms | 1.28 ms〜1.31 ms |

## 読み方

- `isJis`・`isUtf16`・`isUtf16be`・`isUtf16le`・`isUtf32` は数十 ns。入力の先頭（エスケープの列、BOM、最初の数バイトの並び）で決まり、全体を走査しないため。
- `toZenkakuSpace` は `String.prototype.replace` で半角スペースだけを置き換えるので、空白の少ない文では速い（38µs）。
  `toHankakuSpace` は、ひらがな・カタカナの多い文では組み込みの検索（`indexOf`・`replace`）で U+3000 を探すのが遅いので、`charCodeAt` のループで探す（0.40ms）。
- `kanaToRomaji`・`romajiToKana` は、ほかのかな変換より数倍遅い（54 万字で 4.5〜8.2ms）。出力がかなの 2〜3 倍の長さになり、
  「ん」「っ」「ー」を前後の文字で決めるため。表は型付き配列で引く。
- `urlEncode`・`urlDecode` は 1 バイトを 3 文字で書くので、出力（入力）が大きく、4〜5ms かかる。
- 10 回の最小と最大の差は、72 件のうち 61 件で平均の 10% 以内。差が大きいのは `encodeUtf16`・`encodeUtf16be`・`encodeUtf16le`・`isEucjp`（20〜21%）と、`urlEncode`（15%）・`isUtf16`（14%）・`isBinary`（13%）。
- 2026-12-06 の計測は、`docs/proposals/2026-12-06-perf-size-and-features.md` の高速化（`urlEncode`・`base64Encode`・`urlDecode`・`base64Decode`・
  `toHankakuSpace`・UTF-16 の復号・`isJisx0213`・`kanaToRomaji`・`romajiToKana`・`toHankanaCase`・`toHiraganaCase`）の後の値。
  `toKatakanaCase` の行だけは、そのあと同じ形で速くした版を同じ日に 3 回走らせた平均（10 回の表では 2.48ms だった）。
  手を入れていない関数も、前回（2026-11-30、Node.js v26.13.1）より数% 遅く出ている（`encodeSjis` は 1.63ms → 1.70ms、`stringToCode` は 0.60ms → 0.84ms）ので、比べるときは同じ回の値を使う。
