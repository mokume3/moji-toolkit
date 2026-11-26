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

### 提供する関数

- 変換: `encodeSjis` / `decodeSjis`、`encodeEucjp` / `decodeEucjp`、`encodeJis` / `decodeJis`、`encodeUtf8` / `decodeUtf8`、`encodeUtf16(be/le)` / `decodeUtf16(be/le)`
- 日本語の文字コード同士のバイト列変換: `sjisToEucjp`、`sjisToJis`、`eucjpToSjis`、`eucjpToJis`、`jisToSjis`、`jisToEucjp`
- UTF-8 との直接変換: `sjisToUtf8`、`eucjpToUtf8`、`jisToUtf8`、`utf8ToSjis`、`utf8ToEucjp`、`utf8ToJis`
- UTF-16 どうしの変換: `utf16ToUtf16be`、`utf16ToUtf16le`、`utf16beToUtf16le`、`utf16leToUtf16be`、`utf16beToUtf16`、`utf16leToUtf16`
- 判定: `detect`、`isSjis`、`isEucjp`、`isJis`、`isUtf8`、`isUtf16`、`isUtf16be`、`isUtf16le`、`isUtf32`、`isAscii`、`isBinary`
- URL / Base64: `urlEncode`、`urlDecode`、`base64Encode`、`base64Decode`
- 文字種: `toHankakuCase`、`toZenkakuCase`、`toHiraganaCase`、`toKatakanaCase`、`toHankanaCase`、`toZenkanaCase`、`toHankakuSpace`、`toZenkakuSpace`
- その他: `codeToString`、`stringToCode`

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
