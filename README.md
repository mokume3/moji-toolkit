# mojikit

JavaScript で日本語を扱うためのユーティリティ関数集です。文字コードの変換・判定、かな・全角半角の変換などを、[encoding.js](https://github.com/polygonplanet/encoding.js)（`encoding-japanese` 2.5.0）と同じ出力で、ツリーシェイク可能な関数として提供します。

- 変換の向きごとに独立した関数（`encodeSjis`、`decodeEucjp` など）。使った関数だけがバンドルに入ります。
- encoding.js との出力一致を、全コード空間の全数テストで確認します。テストスイートは Chromium・Firefox・WebKit の実ブラウザと Node 20 で CI 実行する構成です。
- SJIS / EUC-JP / JIS は 1MB 程度の入力で encoding.js より速く、SJIS のエンコード・デコードは 2 倍以上です（[ベンチマーク](docs/benchmarks.md)）。
- TypeScript の型定義を同梱。ESM と CommonJS の両方を提供します。

## インストール

```sh
npm install mojikit
```

Node.js 20 以上。

## 使い方

### SJIS の CSV を生成する

```ts
import { encodeSjis } from 'mojikit';

const csv = '名前,住所\n山田太郎,東京都千代田区\n';
const bytes = encodeSjis(csv); // Uint8Array
const blob = new Blob([bytes], { type: 'text/csv' });
```

SJIS に存在しない文字は既定で `?` になります。`{ fallback: 'html-entity' | 'html-entity-hex' | 'ignore' | 'error' }` で変えられます。

### SJIS のファイルを読み込む

```ts
import { decodeSjis } from 'mojikit';

const buffer = await file.arrayBuffer(); // File / Blob
const text = decodeSjis(buffer);
```

### 文字コードを判定する

```ts
import { detect, decodeSjis, decodeUtf8 } from 'mojikit';

const enc = detect(bytes); // 'UTF8' | 'SJIS' | 'EUCJP' | 'JIS' | ... | false
const text = enc === 'SJIS' ? decodeSjis(bytes) : decodeUtf8(bytes);
```

## 関数一覧

関数名の付け方は次の 3 通りです。どの関数も、使ったものだけがバンドルに入ります。

| 形                 | 向き                                        | 例                   |
| ------------------ | ------------------------------------------- | -------------------- |
| `encodeXxx(str)`   | 文字列 → バイト列（`Uint8Array`）           | `encodeSjis('日本')` |
| `decodeXxx(bytes)` | バイト列 → 文字列                           | `decodeSjis(bytes)`  |
| `xxxToYyy(bytes)`  | バイト列 → バイト列（文字コードの付け替え） | `sjisToUtf8(bytes)`  |

バイト列を受け取る引数には、`Uint8Array`（Node.js の `Buffer` を含む）、`ArrayBuffer`、数値の配列を渡せます。

### 文字列とバイト列の変換

| 文字コード                 | 文字列 → バイト列            | バイト列 → 文字列      |
| -------------------------- | ---------------------------- | ---------------------- |
| Shift_JIS                  | `encodeSjis(str, options?)`  | `decodeSjis(bytes)`    |
| EUC-JP                     | `encodeEucjp(str, options?)` | `decodeEucjp(bytes)`   |
| JIS（ISO-2022-JP）         | `encodeJis(str, options?)`   | `decodeJis(bytes)`     |
| UTF-8                      | `encodeUtf8(str)`            | `decodeUtf8(bytes)`    |
| UTF-16（BOM で向きを判定） | `encodeUtf16(str, { bom? })` | `decodeUtf16(bytes)`   |
| UTF-16BE                   | `encodeUtf16be(str)`         | `decodeUtf16be(bytes)` |
| UTF-16LE                   | `encodeUtf16le(str)`         | `decodeUtf16le(bytes)` |

`options.fallback` は、変換先にない文字の扱いです。既定では `?` に置き換えます。`'html-entity'`（`&#8364;`）、`'html-entity-hex'`（`&#x20ac;`）、`'ignore'`（捨てる）、`'error'`（例外を投げる）を指定できます。

### バイト列のまま文字コードを変える

| 変換元 ＼ 変換先 | Shift_JIS     | EUC-JP        | JIS          | UTF-8         |
| ---------------- | ------------- | ------------- | ------------ | ------------- |
| Shift_JIS        | —             | `sjisToEucjp` | `sjisToJis`  | `sjisToUtf8`  |
| EUC-JP           | `eucjpToSjis` | —             | `eucjpToJis` | `eucjpToUtf8` |
| JIS              | `jisToSjis`   | `jisToEucjp`  | —            | `jisToUtf8`   |
| UTF-8            | `utf8ToSjis`  | `utf8ToEucjp` | `utf8ToJis`  | —             |

UTF-16 どうしの変換には、`utf16ToUtf16be`、`utf16ToUtf16le`、`utf16beToUtf16le`、`utf16leToUtf16be`、`utf16beToUtf16`、`utf16leToUtf16` があります。表にない組み合わせ（Shift_JIS → UTF-16 など）は、`encodeUtf16be(decodeSjis(bytes))` のように文字列を経由します。

### 判定

- `detect(bytes, candidates?)`: 文字コード名（`'SJIS'`、`'UTF8'` など）を返します。どれにも当たらなければ `false` です。`candidates` で、調べる候補と順番を指定できます。
- `isXxx(bytes)`: バイト列がその文字コードの規則に合えば `true` を返します。`isSjis`・`isEucjp`・`isJis`・`isUtf8`・`isUtf16`・`isUtf16be`・`isUtf16le`・`isUtf32`・`isAscii`・`isBinary` があります。

### かな・全角半角の変換（文字列 → 文字列）

| 関数             | 変換                        | 例                               |
| ---------------- | --------------------------- | -------------------------------- |
| `toHankakuCase`  | 全角英数字・記号 → 半角     | `'ＡＢＣ１２３！'` → `'ABC123!'` |
| `toZenkakuCase`  | 半角英数字・記号 → 全角     | `'ABC123!'` → `'ＡＢＣ１２３！'` |
| `toHiraganaCase` | カタカナ → ひらがな         | `'カタカナ'` → `'かたかな'`      |
| `toKatakanaCase` | ひらがな → カタカナ         | `'ひらがな'` → `'ヒラガナ'`      |
| `toHankanaCase`  | 全角カタカナ → 半角カタカナ | `'ガッコウ'` → `'ｶﾞｯｺｳ'`          |
| `toZenkanaCase`  | 半角カタカナ → 全角カタカナ | `'ｶﾞｯｺｳ'` → `'ガッコウ'`          |
| `toHankakuSpace` | 全角スペース → 半角スペース | `'a　b'` → `'a b'`               |
| `toZenkakuSpace` | 半角スペース → 全角スペース | `'a b'` → `'a　b'`               |

### URL・Base64 とその他

| 関数                                        | 内容                                       | 例                                                 |
| ------------------------------------------- | ------------------------------------------ | -------------------------------------------------- |
| `urlEncode(bytes)` / `urlDecode(str)`       | バイト列とパーセントエンコード文字列の変換 | `urlEncode(encodeSjis('日本'))` → `'%93%FA%96%7B'` |
| `base64Encode(bytes)` / `base64Decode(str)` | バイト列と Base64 文字列の変換             | `base64Encode(encodeUtf8('あ'))` → `'44GC'`        |
| `stringToCode(str)` / `codeToString(codes)` | 文字列と UTF-16 コード単位の配列の変換     | `stringToCode('あa')` → `[12354, 97]`              |

`TextDecoder` が日本語に対応していない環境向けに、`mojikit/tables` の `installTables()` と、変換表を作れなかったときに投げる `MojikitTableUnavailableError` もあります（下記参照）。

## サイズ

その関数だけを import してバンドル・minify・gzip した後の値です（`pnpm size`、size-limit）。

| 用途                              |   サイズ |  上限 |
| --------------------------------- | -------: | ----: |
| `encodeSjis` だけ                 |  1.58 KB |  3 KB |
| `decodeSjis` だけ                 |  1.39 KB |  2 KB |
| `detect` だけ                     |  1.35 KB |  2 KB |
| 全関数（`mojikit/tables` を除く） |  8.68 KB | 12 KB |
| `mojikit/tables`                  | 15.53 KB | 29 KB |

変換表は `TextDecoder` から実行時に作るため、表のデータはバンドルに入りません。

## `TextDecoder` が日本語に対応していない環境

`mojikit/tables` を一度登録します。

```ts
import { installTables } from 'mojikit/tables';
installTables();
```

詳しくは[移行ガイド](docs/migration.md)を見てください。

## encoding.js からの移行

呼び出しごとの置き換え先と、出力が一致しない既知の差分は[移行ガイド](docs/migration.md)にまとめています。

## 開発

Node.js と pnpm の版は [proto](https://moonrepo.dev/proto) で固定しています（`.prototools`）。

```sh
proto use      # .prototools の Node.js と pnpm を入れる
pnpm install   # 依存を入れ、lefthook の Git フックを登録する
pnpm test      # Node.js でテスト（ブラウザは pnpm test:browser）
pnpm lint      # oxlint
pnpm format    # oxfmt で整形（確認だけなら pnpm format:check）
```

- コミット時に、lefthook が変更したファイルを oxfmt で整形し、oxlint で検査します。push 時には型検査とテストを実行します。
- 利用者に影響する変更には `pnpm changeset` で変更内容を書き添えます。リリース時は `pnpm version-packages` で版と CHANGELOG を更新し、`pnpm release` で公開します。

## ライセンス

MIT。[LICENSE](LICENSE) を見てください。
