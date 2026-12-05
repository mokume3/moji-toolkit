# ベンチマーク

moji-toolkit と encoding.js（`encoding-japanese` 2.5.0）の速度比較。moji-toolkit の関数ごとの速さは [benchmarks-functions.md](benchmarks-functions.md) にある。

## 環境

- CPU: Apple M4 Pro
- Node.js: v26.14.0
- vitest 5.1.2（`vitest bench`、各ベンチ約 2.5 秒）

## 実行方法

```sh
pnpm bench            # tsdown でビルドしてから、node プロジェクトで速度比較を実行
pnpm bench:tables     # 表を作る初回コストの測定（新しい Node プロセスを 15 回起動して中央値）
```

## 測り方

- 入力: 漢字（JIS 第 1・第 2 水準）45% / ひらがな 25% / カタカナ 8% / ASCII 12% / 半角カナ 3% / 記号 7% の混在文 54 万字。
  SJIS で約 1MB（999,336 バイト）。固定シードの乱数で、毎回同じ文を使う（`bench/data.ts`）。
  SJIS / EUC-JP / JIS のすべてで表せる字だけを使い、フォールバック経路が結果を支配しないようにしている。
- moji-toolkit 側はビルド成果物 `dist/index.mjs` を測る。ソース（`src/`）を vitest のモジュールランナー越しに測ると、
  モジュール間のエクスポート参照のオーバーヘッドで実利用より遅く出る（SJIS エンコードで約 3 倍）ため、
  `vitest.config.ts` の node プロジェクトで `dist` を外部モジュール扱いにしている。
- 入力の型は実利用と同じにそろえた。
  - エンコード: 両者とも `string` を渡す。出力は moji-toolkit が `Uint8Array`、encoding.js が `type: 'arraybuffer'`（`E.convert(str, { to, from: 'UNICODE', type: 'arraybuffer' })`）。
  - デコード: 両者とも `Uint8Array` を渡す。出力はどちらも `string`（`E.convert(bytes, { to: 'UNICODE', from, type: 'string' })`）。
  - `detect` は `Uint8Array` を渡す。かな変換は `string`。
  - encoding.js に `number[]` を渡すと Uint8Array より遅くなるため、ここでは encoding.js に有利な Uint8Array 側を使っている。
- 表を作る初回コストは、各ベンチの前に 1 回ずつ呼んで測定から除いた。初回コストは別に計測した（後述）。
- 結果は 1 回あたりの平均時間（ms）。比は encoding.js ÷ moji-toolkit（大きいほど moji-toolkit が速い）。

## 結果（約 1MB の入力）

| 変換                 | moji-toolkit (ms) | encoding.js (ms) |    比 |
| -------------------- | ----------------: | ---------------: | ----: |
| SJIS エンコード      |              1.69 |            13.65 |  8.1× |
| SJIS デコード        |              2.25 |             6.55 |  2.9× |
| EUC-JP エンコード    |              1.75 |            18.20 | 10.4× |
| EUC-JP デコード      |              1.96 |             4.39 |  2.2× |
| JIS エンコード       |              2.17 |            18.55 |  8.5× |
| JIS デコード         |              2.54 |             4.72 |  1.9× |
| UTF-8 エンコード     |              0.22 |             1.89 |  8.7× |
| UTF-8 デコード       |              0.64 |             2.64 |  4.1× |
| UTF-16 エンコード    |              0.70 |             1.22 |  1.8× |
| UTF-16 デコード      |              0.31 |             2.57 |  8.2× |
| detect（SJIS 入力）  |              2.08 |             3.05 |  1.5× |
| detect（UTF-8 入力） |              1.19 |             3.27 |  2.8× |
| toHankakuCase        |              1.13 |             1.70 |  1.5× |
| toZenkakuCase        |              1.28 |             1.87 |  1.5× |
| toHiraganaCase       |              1.12 |             3.75 |  3.4× |
| toKatakanaCase       |              1.17 |             3.40 |  2.9× |
| toHankanaCase        |              1.74 |             9.16 |  5.3× |
| toZenkanaCase        |              1.21 |             2.05 |  1.7× |
| utf8ToSjis           |              2.46 |            11.88 |  4.8× |
| sjisToUtf8           |              2.47 |             3.94 |  1.6× |

速度目標（主要な変換で encoding.js より遅いものがない / SJIS のエンコード・デコードは 2 倍以上）は満たしている。

すべての行は 2026-12-06 に、`docs/proposals/2026-12-06-perf-size-and-features.md` の高速化（UTF-16 の復号・`toHiraganaCase`・`toKatakanaCase`・`toHankanaCase` など）の後の版で、Node.js v26.14.0・vitest 5.1.2 で測り直した値。
手を入れていない変換も、2026-11-30 の計測（Node.js v26.13.1）より数% 遅く出ている。

## 表を作る初回コスト

新しい Node プロセスで、その関数を最初に呼んだときの時間と 2 回目の時間（中央値、15 回、`dist/index.mjs`）。
初回は Node の `TextDecoder` による基底表の構築・補正・チェックサム照合・逆引き表の導出を含む。
基底表は SJIS / EUC-JP / JIS で共有するので、同じプロセスで 2 つ目の変換を呼ぶときの初回コストはこれより小さい。

| 関数                             | 初回 (ms) | 2 回目 (ms) |
| -------------------------------- | --------: | ----------: |
| decodeSjis                       |      1.74 |       0.003 |
| encodeSjis                       |      2.18 |       0.004 |
| decodeEucjp                      |      1.46 |       0.003 |
| decodeEucjp（JIS X 0212 を含む） |      1.21 |       0.003 |
| encodeEucjp                      |      3.08 |       0.004 |
| decodeJis                        |      1.45 |       0.003 |
| decodeJis（JIS X 0212 を含む）   |      1.22 |       0.003 |
| encodeJis                        |      3.07 |       0.004 |

## この計測で行った改善

最初の計測では SJIS デコードが encoding.js の約 1.6 倍にとどまり、目標（2 倍）に届かなかった。プロファイルの結果、
主な時間は (1) 先頭・末尾バイトの範囲検査の連鎖、(2) `String.fromCharCode` を分割して呼ぶ文字列化、にあった。次の 2 点を改善した（出力は変えていない）。

- `decodeSjis`: 先頭バイト 0x80〜0xFF × 末尾バイト 0x00〜0xFF に広げた 64KB の復号表を初回に作り、範囲検査を表参照 1 回に置き換えた（約 4.2ms → 2.9ms）。
- `decodeSjis` / `decodeEucjp` / `decodeJis`: 復号結果にサロゲートが現れない（全復号表で確認済み）ことを利用し、1024 単位以上の結果を UTF-16LE の `TextDecoder` で文字列にする（約 2.9ms → 2.2ms）。
  リトルエンディアンでない環境や `TextDecoder` が使えない環境では従来の方法に戻る。
- `detect` の UTF-8 判定: 継続バイトの判定を関数呼び出しからビット演算に変えた（速度はほぼ変わらない）。
- `detect`: 既定順では UTF32・UTF16・BINARY・UTF8 の判定がそれぞれ全体を走査していた。BINARY のバイト（0x00〜0x07・0xff）と ESC（0x1b）の有無を、
  256 要素の表を引いて 1 回の走査で調べ、結果を使い回す。0x00 は BINARY のバイトなので、BINARY のバイトがなければ UTF16・UTF32 は BOM だけを見ればよい。
  UTF8 は、256 バイト以上の入力をまず fatal の `TextDecoder` で読み、読めれば ESC の有無だけで決める。読めなければ従来の走査で決める
  （SJIS などの入力では、どちらも最初の不正なバイトで止まるので遅くならない）。判定のための文字列を一時的に作るぶん、メモリを使う
  （UTF-8 入力 2.80ms → 1.23ms、SJIS 入力 2.64ms → 1.86ms）。`Uint8Array` の `indexOf` は JS のループより遅かったので使っていない。
- `encodeSjis` / `utf8ToSjis`: 逆引き表の値（0208 ポインタ + 1）から、1 文字ごとに割り算と余りで SJIS の 2 バイトを計算し、配列で返していた。
  チェックサムを照合した後の表を、その場で 2 バイト（`lead << 8 | trail`）に置き換えた表を使うようにした（SJIS エンコード 3.68ms → 1.70ms）。
  置き換えは 65536 要素を走査せず、デコード表の各ポインタと補正だけから行うので、表を作る初回コストは増えない
  （同じ計算を配列を作らずに行う形に変えたので、基底表を作る初回コストも 0.4ms ほど減った）。
- `encodeEucjp` / `encodeJis` / `utf8ToEucjp` / `utf8ToJis`: 同じく、逆引き表の値（ポインタ + 1、JIS X 0212 は 0x4000 付き）から 1 文字ごとに `p / 94` で区点を計算していた。
  JIS の 7 ビットの 2 バイト（各 0x21〜0x7e、JIS X 0212 は 0x8000 付き）を直接持つ表を 1 つ作り、EUC-JP は各バイトに 0x80 を足し、JIS はそのまま書き出す
  （EUC-JP エンコード 1.88ms → 1.69ms、JIS エンコード 2.24ms → 2.11ms）。もともと計算が軽かったので、SJIS ほどは縮まない。
  書き出す値がポインタ + 1 の範囲と重なりうるので、照合済みの表は書き換えずに別の表へ書き出す。そのぶん、表を作る初回コストは 0.1ms ほど増えた。
  JIS X 0212 の基底表を作るときも配列を作らない形に変えたので、JIS X 0212 を含むデコードの初回コストは 0.3ms ほど減った。
  上の初回コストの表は、この改善の後に測り直した値。
- `decodeUtf8` と `utf8ToSjis` / `utf8ToEucjp` / `utf8ToJis`: 256 バイト以上の入力は、まず `TextDecoder('utf-8', { fatal: true, ignoreBOM: true })` で読む。
  正しい UTF-8 なら encoding.js と同じ文字列になる。不正な列（冗長な表現、符号化したサロゲート、途中で切れた列など）があれば例外になるので、従来の方法で読み直す。
  256 バイト未満では、不正な列で投げる例外のコスト（約 1µs）が従来の走査を上回るため使わない
  （UTF-8 デコード 2.54ms → 0.59ms、`utf8ToSjis` 6.96ms → 4.38ms）。
- `encodeUtf8`（と、これを使う `sjisToUtf8` などの UTF-8 への付け替え）: 64 単位以上で `String.prototype.isWellFormed()` が真なら `TextEncoder` を使う。
  孤立サロゲートは encoding.js と同じく 3 バイトで書き出す必要があり、`TextEncoder` は U+FFFD に置き換えるので、そのときは従来の方法を使う
  （UTF-8 エンコード 1.46ms → 0.21ms、`sjisToUtf8` 3.71ms → 2.48ms）。
- かな変換（`toHankakuCase`・`toZenkakuCase`・`toHiraganaCase`・`toKatakanaCase`・`toHankanaCase`・`toZenkanaCase`）:
  変換結果を `String.fromCharCode` を分割して呼んで文字列にしていた。かな変換はサロゲートに触れないので、入力が `isWellFormed()` なら結果も孤立サロゲートを含まない。
  そのときは、SJIS などの復号と同じく 1024 単位以上の結果を UTF-16LE の `TextDecoder` で文字列にする。改善の前は `toHankanaCase` 以外の 5 関数が
  encoding.js よりわずかに遅かった（`toHankakuCase` 1.71ms → 1.10ms、`toHiraganaCase` 3.46ms → 2.58ms、`toHankanaCase` 4.31ms → 3.34ms、`toZenkanaCase` 2.02ms → 1.19ms）。
