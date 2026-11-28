# encoding.js から moji-toolkit への移行ガイド

moji-toolkit は JavaScript で日本語を扱うためのユーティリティ関数集で、`encoding-japanese`（encoding.js）2.5.0 と同じ出力を返すことを目標にしています。
このガイドでは、encoding.js の呼び出しごとに moji-toolkit の置き換え先を示します。出力が一致しない場合は「既知の差分」にまとめています。

## 基本方針

- 一括入口 `Encoding.convert(data, { to, from })` はありません。変換の向きごとに独立した関数を使います。
- 文字列側（encoding.js の `UNICODE`）は JavaScript の `string` です。
- バイト列の出力は常に `Uint8Array` です。入力は `Uint8Array`・`ArrayBuffer`・数値配列（`ArrayLike<number>`）を受け付けます（型 `BytesInput`）。
- `type`（`'string'` / `'arraybuffer'` / `'array'`）オプションはありません。関数ごとに戻り値の型が決まっています。
  数値配列が必要なら `Array.from(bytes)`、`ArrayBuffer` が必要なら `bytes.buffer`（`Uint8Array` 全体を指す場合）を使います。
- API はすべて同期です。

```ts
// encoding.js
const sjis = Encoding.convert(str, { to: 'SJIS', from: 'UNICODE', type: 'arraybuffer' });
// moji-toolkit
import { encodeSjis } from 'moji-toolkit';
const sjis = encodeSjis(str); // Uint8Array
```

分類ごとの入口（`moji-toolkit/encoding`）や関数ごとの入口（`moji-toolkit/encoding/encodeSjis`）からも import できます。

## オプション

| encoding.js                                                              | moji-toolkit                                                                                                                            |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `fallback: 'html-entity'` / `'html-entity-hex'` / `'ignore'` / `'error'` | 同じ。`encodeSjis` / `encodeEucjp` / `encodeJis` の第 2 引数 `{ fallback }`。未指定は `?`                                               |
| `bom: true` / `'LE'` / `'BE'`                                            | `encodeUtf16(str, { bom })` のみ有効。解釈は encoding.js と同じ（文字列以外の真値は BE、文字列は先頭が `B`/`b` なら BE、それ以外は LE） |
| `type`                                                                   | なし（関数ごとに戻り値の型が決まる）                                                                                                    |

## `Encoding.convert` の置き換え表

行が `from`、列が `to` です。文字列を渡す場合（`from: 'UNICODE'` 相当）は `encode*`、文字列を受け取る場合（`to: 'UNICODE'` 相当）は `decode*` を使います。

### UNICODE（string）から

| encoding.js (`from: 'UNICODE'`, `to`) | moji-toolkit                 |
| ------------------------------------- | ---------------------------- |
| `SJIS`                                | `encodeSjis(str, options?)`  |
| `EUCJP`                               | `encodeEucjp(str, options?)` |
| `JIS`                                 | `encodeJis(str, options?)`   |
| `UTF8`                                | `encodeUtf8(str)`            |
| `UTF16`                               | `encodeUtf16(str, { bom? })` |
| `UTF16BE`                             | `encodeUtf16be(str)`         |
| `UTF16LE`                             | `encodeUtf16le(str)`         |

### UNICODE（string）へ

| encoding.js (`from`, `to: 'UNICODE'`) | moji-toolkit                                                              |
| ------------------------------------- | ------------------------------------------------------------------------- |
| `SJIS`                                | `decodeSjis(bytes)`                                                       |
| `EUCJP`                               | `decodeEucjp(bytes)`                                                      |
| `JIS`                                 | `decodeJis(bytes)`                                                        |
| `UTF8`                                | `decodeUtf8(bytes)`                                                       |
| `UTF16`                               | `decodeUtf16(bytes)`（BOM があれば従い、なければ encoding.js と同じ判定） |
| `UTF16BE`                             | `decodeUtf16be(bytes)`                                                    |
| `UTF16LE`                             | `decodeUtf16le(bytes)`                                                    |

### 日本語の文字コード同士（バイト列 → バイト列）

テーブルを使わない算術変換で、encoding.js の `SJISToEUCJP` などと同じ結果を返します。

| encoding.js      | moji-toolkit         |
| ---------------- | -------------------- |
| `SJIS` → `EUCJP` | `sjisToEucjp(bytes)` |
| `SJIS` → `JIS`   | `sjisToJis(bytes)`   |
| `EUCJP` → `SJIS` | `eucjpToSjis(bytes)` |
| `EUCJP` → `JIS`  | `eucjpToJis(bytes)`  |
| `JIS` → `SJIS`   | `jisToSjis(bytes)`   |
| `JIS` → `EUCJP`  | `jisToEucjp(bytes)`  |

### Unicode 系と日本語の文字コードの間（バイト列 → バイト列）

UTF-8 との間は直接変換の関数を使います。UTF-16 系との間は、`decode*` で文字列に戻してから `encode*` で書き出します。

| encoding.js (`from` → `to`)               | moji-toolkit                                                                 |
| ----------------------------------------- | ---------------------------------------------------------------------------- |
| `SJIS` → `UTF8`                           | `sjisToUtf8(bytes)`                                                          |
| `EUCJP` → `UTF8`                          | `eucjpToUtf8(bytes)`                                                         |
| `JIS` → `UTF8`                            | `jisToUtf8(bytes)`                                                           |
| `UTF8` → `SJIS`                           | `utf8ToSjis(bytes, options?)`                                                |
| `UTF8` → `EUCJP`                          | `utf8ToEucjp(bytes, options?)`                                               |
| `UTF8` → `JIS`                            | `utf8ToJis(bytes, options?)`                                                 |
| `SJIS` → `UTF16`                          | `encodeUtf16(decodeSjis(bytes))`                                             |
| `SJIS` → `UTF16BE`                        | `encodeUtf16be(decodeSjis(bytes))`                                           |
| `SJIS` → `UTF16LE`                        | `encodeUtf16le(decodeSjis(bytes))`                                           |
| `EUCJP` → `UTF16` / `UTF16BE` / `UTF16LE` | `encodeUtf16(decodeEucjp(bytes))` / `encodeUtf16be(…)` / `encodeUtf16le(…)`  |
| `JIS` → `UTF16` / `UTF16BE` / `UTF16LE`   | `encodeUtf16(decodeJis(bytes))` / `encodeUtf16be(…)` / `encodeUtf16le(…)`    |
| `UTF16` → `SJIS`                          | `encodeSjis(decodeUtf16(bytes))`                                             |
| `UTF16BE` → `SJIS`                        | `encodeSjis(decodeUtf16be(bytes))`                                           |
| `UTF16LE` → `SJIS`                        | `encodeSjis(decodeUtf16le(bytes))`                                           |
| `UTF16*` → `EUCJP` / `JIS`                | 同様に `encodeEucjp(decodeUtf16*(bytes))` / `encodeJis(decodeUtf16*(bytes))` |

### Unicode 系同士（バイト列 → バイト列）

| encoding.js (`from` → `to`) | moji-toolkit                       |
| --------------------------- | ---------------------------------- |
| `UTF8` → `UTF16`            | `encodeUtf16(decodeUtf8(bytes))`   |
| `UTF8` → `UTF16BE`          | `encodeUtf16be(decodeUtf8(bytes))` |
| `UTF8` → `UTF16LE`          | `encodeUtf16le(decodeUtf8(bytes))` |
| `UTF16` → `UTF8`            | `encodeUtf8(decodeUtf16(bytes))`   |
| `UTF16BE` → `UTF8`          | `encodeUtf8(decodeUtf16be(bytes))` |
| `UTF16LE` → `UTF8`          | `encodeUtf8(decodeUtf16le(bytes))` |
| `UTF16` → `UTF16BE`         | `utf16ToUtf16be(bytes)`            |
| `UTF16` → `UTF16LE`         | `utf16ToUtf16le(bytes)`            |
| `UTF16BE` → `UTF16`         | `utf16beToUtf16(bytes, { bom? })`  |
| `UTF16LE` → `UTF16`         | `utf16leToUtf16(bytes, { bom? })`  |
| `UTF16BE` → `UTF16LE`       | `utf16beToUtf16le(bytes)`          |
| `UTF16LE` → `UTF16BE`       | `utf16leToUtf16be(bytes)`          |

この節の表の変換は、不正なバイト列や奇数長の UTF-16 を含め、encoding.js と同じ結果を返します（ランダム入力と、日本語の文字コードは全コード空間でテストしています）。

表にない組み合わせ方をすると、不正な入力で結果が変わることがあります。たとえば `encodeSjis(decodeUtf8(bytes))` は、不正な UTF-8 の列を `utf8ToSjis(bytes)` と違う形で `?` に置き換えます。また、`encodeUtf16le(decodeUtf16be(bytes))` は、奇数長の入力の最後のバイトを `utf16beToUtf16le(bytes)` と違う形で扱います。

### その他

- `from: 'AUTO'`（または省略）: 先に `detect(bytes)` で文字コードを調べ、結果に応じて関数を選びます。
  ```ts
  const decoders = {
    SJIS: decodeSjis,
    EUCJP: decodeEucjp,
    JIS: decodeJis,
    UTF16: decodeUtf16,
    UTF16BE: decodeUtf16be,
    UTF16LE: decodeUtf16le,
  };
  const enc = detect(bytes);
  // UTF8 と ASCII は decodeUtf8 で読める。UTF32・BINARY・false には対応する関数がない
  const decode =
    enc === 'UTF8' || enc === 'ASCII' ? decodeUtf8 : decoders[enc as keyof typeof decoders];
  const str = decode ? decode(bytes) : undefined;
  ```
  `detect` が `UTF32`・`BINARY`・`false` を返した入力は、対応する復号関数がないため、呼び出し側で扱いを決めてください。
- `UTF32`、`BINARY`、`ASCII` への変換: encoding.js では変換せず入力をそのまま返す組み合わせです。moji-toolkit では何もしないのと同じなので、関数はありません。
- 変換元と変換先の組み合わせが未対応のとき（`SJIS` → `SJIS` のような同じ文字コード同士、`ASCII` / `BINARY` / `UTF32` を変換元にする場合など）、encoding.js は入力をそのまま返します。moji-toolkit には対応する関数がないので、変換せず入力をそのまま使ってください。位置引数の形 `Encoding.convert(data, to, from)` も、オプション形（`{ to, from }`）と同じ対応表で置き換えられます。
- 名前の別名（`'CP932'`、`'UTF-8'` など）: moji-toolkit には名前を解釈する入口がないため、関数名で選びます。

## `Encoding.detect` と判定関数

| encoding.js                                           | moji-toolkit                                                  |
| ----------------------------------------------------- | ------------------------------------------------------------- |
| `Encoding.detect(bytes)`                              | `detect(bytes)`                                               |
| `Encoding.detect(bytes, 'SJIS')` / `['UTF8', 'SJIS']` | `detect(bytes, ['SJIS'])` / `detect(bytes, ['UTF8', 'SJIS'])` |
| `Encoding.detect(bytes, 'UTF8')` の真偽判定           | `isUtf8(bytes)` など                                          |

判定の順序とアルゴリズムは encoding.js と同じです。空入力・該当なしは `false` を返します。
判定関数は `isUtf32` / `isUtf16` / `isUtf16be` / `isUtf16le` / `isBinary` / `isAscii` / `isJis` / `isUtf8` / `isEucjp` / `isSjis` です。

## その他の API の置き換え表

| encoding.js                    | moji-toolkit          | 備考                |
| ------------------------------ | --------------------- | ------------------- |
| `Encoding.urlEncode(bytes)`    | `urlEncode(bytes)`    |                     |
| `Encoding.urlDecode(str)`      | `urlDecode(str)`      | `Uint8Array` を返す |
| `Encoding.base64Encode(bytes)` | `base64Encode(bytes)` |                     |
| `Encoding.base64Decode(str)`   | `base64Decode(str)`   | `Uint8Array` を返す |
| `Encoding.codeToString(codes)` | `codeToString(codes)` |                     |
| `Encoding.stringToCode(str)`   | `stringToCode(str)`   | `number[]` を返す   |
| `Encoding.toHankakuCase(str)`  | `toHankakuCase(str)`  | 文字列専用          |
| `Encoding.toZenkakuCase(str)`  | `toZenkakuCase(str)`  | 文字列専用          |
| `Encoding.toHiraganaCase(str)` | `toHiraganaCase(str)` | 文字列専用          |
| `Encoding.toKatakanaCase(str)` | `toKatakanaCase(str)` | 文字列専用          |
| `Encoding.toHankanaCase(str)`  | `toHankanaCase(str)`  | 文字列専用          |
| `Encoding.toZenkanaCase(str)`  | `toZenkanaCase(str)`  | 文字列専用          |
| `Encoding.toHankakuSpace(str)` | `toHankakuSpace(str)` | 文字列専用          |
| `Encoding.toZenkakuSpace(str)` | `toZenkakuSpace(str)` | 文字列専用          |

`Encoding.version` と `Encoding.orders` に相当するものはありません。

## 既知の差分

次の振る舞いは encoding.js と一致しません。それ以外は、新しい型（`string` と `Uint8Array`）で表せる入力と出力が encoding.js と一致します。対象は、`encode*` / `decode*`、バイト列どうしの変換（前節の表の、文字列を経由する組み合わせを含む）、`detect`、`urlEncode` / `urlDecode`、base64、かな変換です。差分を切り替えるオプションはありません。

1. **一括入口 `convert` と `type` オプションがない。** 関数ごとに戻り値の型が決まります。
2. **`detect` は文字列を受け付けず、`UNICODE` を返さない。**
   - 入力はバイト列（`BytesInput`）だけです。encoding.js の `isUNICODE`（255 を超える値があれば `UNICODE`）はバイト列では成り立たないため、提供しません。
   - 候補に指定できるのは正規名の `'UTF32'`・`'UTF16'`・`'UTF16BE'`・`'UTF16LE'`・`'BINARY'`・`'ASCII'`・`'JIS'`・`'UTF8'`・`'EUCJP'`・`'SJIS'` の配列だけです。
     `'AUTO'`、カンマ区切りの文字列、`'CP932'` のような別名、`'UNICODE'` は使えません。未知の名前は `Undefined encoding: …` を投げます。
   - moji-toolkit の `detect` は `'UNICODE'` を返しません。文字列を渡すと `TypeError` になります（下記の入力検査を参照）。255 を超える値を含む数値配列は 256 で割った余りにそろえて判定されるため、意味のある結果にはなりません（例: `detect(stringToCode('あい'))` は `[0x42, 0x44]` として扱われ `'ASCII'` を返します）。JS の文字列はすでに Unicode なので、判定する対象がありません。
3. **`urlDecode` / `base64Decode` は `Uint8Array` を返す。** `base64Decode` の違いは戻り値の型だけで、値は常に 0〜255 です。`urlDecode` では、encoding.js が数値配列に 255 を超える値や `NaN` を入れる入力で結果が一致しません。moji-toolkit の `urlDecode` の扱いは次のとおりです。
   - 255 を超える値になる場合（`%` 以外の非 ASCII 文字を含む入力など）: 256 で割った余りを格納します（`Uint8Array` の通常の代入規則）。
   - `NaN` になる場合（`%zz` のような不正なエスケープ）: `0` になります。
4. **文字種変換は文字列専用。** encoding.js の `toHankakuCase` などが受け付ける数値配列は渡せません。数値配列を扱っていた場合は、`codeToString` で文字列にしてから呼び、必要なら `stringToCode` で戻します。

実装中に確認した、次の差分と補足もあります。

- **文字列・`null` を渡すと `TypeError`。** バイト列を受け取る関数（`BytesInput`）に文字列、`null`、`undefined` を渡すと `TypeError` を投げます（encoding.js は黙って何かを返していました）。文字列は先に `encodeUtf8(str)` や `stringToCode(str)` でバイト列・数値配列にしてください。例外として `detect(null)` / `detect(undefined)` は encoding.js と同じく `false` を返します。文字列を受け取る関数に文字列以外を渡した場合も `TypeError` です。
- **`TableUnavailableError` は ESM と CJS で別のクラス。** 両方のビルドを混在させる場合は `instanceof` ではなく `e.name === 'TableUnavailableError'` で判定してください。
- **`error.view` は共有ビューの名前になることがある。** JIS / EUC-JP の失敗では、`'eucjpDecode'` のように共有している変換表の名前が入る場合があります。

- **`urlEncode` に 255 を超える値を含む数値配列を渡した場合。** encoding.js は `encodeURIComponent` に切り替えて文字列として処理します。moji-toolkit は入力のバイトを 256 で割った余りにそろえてから処理します。`Uint8Array` と 0〜255 の値だけの配列では一致します。
- **`encodeUtf16be` / `encodeUtf16le` は `bom` オプションを無視する。** encoding.js の `UTF16BE` / `UTF16LE` への変換と同じ振る舞いです。BOM を付けられるのは `encodeUtf16` だけです。

## テーブルが必要な環境（`installTables`）

SJIS・EUC-JP・JIS の文字列変換（`encode*` / `decode*`）は、初めて呼ばれたときに変換表を作ります。表は `TextDecoder('shift_jis')` / `TextDecoder('euc-jp')` で全コードをデコードして作り、encoding.js との差分を補正したうえで、チェックサムで検証します。
Node.js、主要なブラウザ、Bun、Deno など、日本語に対応した `TextDecoder` がある環境では、何もせずに使えます。

`TextDecoder` が日本語に対応していない環境（ICU を含めずにビルドした Node.js、一部の組み込み実行環境など）では、`moji-toolkit/tables` を一度読み込んで登録します。

```ts
import { installTables } from 'moji-toolkit/tables';
import { encodeSjis } from 'moji-toolkit';

installTables(); // 変換関数を呼ぶ前に 1 回。2 回目以降は何もしない
const bytes = encodeSjis('日本語');
```

`moji-toolkit/tables` が登録済みなら、そちらの表が使われます。この表は標準の経路で作った表と完全に一致します。
`installTables()` は明示的な関数呼び出しで、import しただけでは何も起きません（パッケージは `sideEffects: false` です）。

`sjisToEucjp` などのバイト列同士の変換と、UTF-8 / UTF-16 の関数、`detect`、文字種変換は表を使いません。

### `TableUnavailableError`

`TextDecoder` が日本語に対応しておらず、`installTables()` も呼ばれていない状態で、表が必要な関数を呼ぶと投げられます。誤った結果を返すことはありません。
`TextDecoder` で作った表がチェックサムの検証に通らなかった場合も同じです。

```ts
import { TableUnavailableError } from 'moji-toolkit';

try {
  encodeSjis('日本語');
} catch (e) {
  if (e instanceof TableUnavailableError) {
    console.log(e.reason); // 'unsupported' | 'checksum-mismatch'
    console.log(e.view); // 作れなかった表の名前
  }
}
```

| `reason`              | 意味                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------- |
| `'unsupported'`       | `TextDecoder` が `shift_jis` / `euc-jp` に対応していない                                    |
| `'checksum-mismatch'` | 表は作れたが、同梱のチェックサムと一致しなかった（実装が encoding.js と違う表を出している） |

どちらの場合も、`moji-toolkit/tables` の `installTables()` を呼べば解決します。
