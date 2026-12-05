# moji-toolkit

JavaScript で日本語を扱うためのユーティリティ関数集です。文字コードの変換・判定、かな・全角半角の変換などを、[encoding.js](https://github.com/polygonplanet/encoding.js)（`encoding-japanese` 2.5.0）と同じ出力で、ツリーシェイク可能な関数として提供します。

- 変換の向きごとに独立した関数（`encodeSjis`、`decodeEucjp` など）。使った関数だけがバンドルに入ります。
- encoding.js との出力一致を、全コード空間の全数テストで確認します。テストスイートは Chromium・Firefox・WebKit の実ブラウザと Node 20.19 で CI 実行する構成です。
- SJIS / EUC-JP / JIS は 1MB 程度の入力で encoding.js より速く、SJIS のエンコード・デコードは 2 倍以上です（[ベンチマーク](docs/benchmarks.md)）。
- TypeScript の型定義を同梱。ESM だけを提供し、CommonJS からも `require()` で読み込めます。

## インストール

```sh
npm install moji-toolkit
```

Node.js 20.19 以上（22 系は 22.12 以上）。

ESM だけを提供します。CommonJS からは、Node.js の require(esm) で `require('moji-toolkit')` のまま読み込めます。TypeScript で CommonJS として型を解決する場合は、`module` に `nodenext`（TypeScript 5.8 以上）を指定してください。

## 使い方

import は 3 通りで書けます。どれも同じ関数で、使った関数だけがバンドルに入ります。

```ts
import { encodeSjis } from 'moji-toolkit'; // 全部入りの入口
import { encodeSjis } from 'moji-toolkit/encoding'; // 分類ごとの入口
import { encodeSjis } from 'moji-toolkit/encoding/encodeSjis'; // 関数ごとの入口
```

分類は `encoding`・`convert`・`detect`・`charset`・`kana`・`number`・`date`・`text` の 8 つです（[関数一覧](#関数一覧)）。

### SJIS の CSV を生成する

```ts
import { encodeSjis } from 'moji-toolkit';

const csv = '名前,住所\n山田太郎,東京都千代田区\n';
const bytes = encodeSjis(csv); // Uint8Array
const blob = new Blob([bytes], { type: 'text/csv' });
```

SJIS に存在しない文字は既定で `?` になります。`{ fallback: 'html-entity' | 'html-entity-hex' | 'ignore' | 'error' }` で変えられます。

### SJIS のファイルを読み込む

```ts
import { decodeSjis } from 'moji-toolkit';

const buffer = await file.arrayBuffer(); // File / Blob
const text = decodeSjis(buffer);
```

### 文字コードを判定する

```ts
import { detect, decodeSjis, decodeUtf8 } from 'moji-toolkit';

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

### encoding: 文字列とバイト列の変換

`moji-toolkit/encoding`（例: `moji-toolkit/encoding/encodeSjis`）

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

### convert: バイト列のまま文字コードを変える

`moji-toolkit/convert`（例: `moji-toolkit/convert/sjisToUtf8`）

| 変換元 ＼ 変換先 | Shift_JIS     | EUC-JP        | JIS          | UTF-8         |
| ---------------- | ------------- | ------------- | ------------ | ------------- |
| Shift_JIS        | —             | `sjisToEucjp` | `sjisToJis`  | `sjisToUtf8`  |
| EUC-JP           | `eucjpToSjis` | —             | `eucjpToJis` | `eucjpToUtf8` |
| JIS              | `jisToSjis`   | `jisToEucjp`  | —            | `jisToUtf8`   |
| UTF-8            | `utf8ToSjis`  | `utf8ToEucjp` | `utf8ToJis`  | —             |

UTF-16 どうしの変換には、`utf16ToUtf16be`、`utf16ToUtf16le`、`utf16beToUtf16le`、`utf16leToUtf16be`、`utf16beToUtf16`、`utf16leToUtf16` があります。表にない組み合わせ（Shift_JIS → UTF-16 など）は、`encodeUtf16be(decodeSjis(bytes))` のように文字列を経由します。

### detect: 文字コードの判定

`moji-toolkit/detect`（例: `moji-toolkit/detect/detect`）

- `detect(bytes, candidates?)`: 文字コード名（`'SJIS'`、`'UTF8'` など）を返します。どれにも当たらなければ `false` です。`candidates` で、調べる候補と順番を指定できます。
- `isXxx(bytes)`: バイト列がその文字コードの規則に合えば `true` を返します。`isSjis`・`isEucjp`・`isJis`・`isUtf8`・`isUtf16`・`isUtf16be`・`isUtf16le`・`isUtf32`・`isAscii`・`isBinary` があります。

### charset: 文字集合の判定

`moji-toolkit/charset`（例: `moji-toolkit/charset/isJisx0208`）

文字列のすべての文字が、その JIS の文字集合に含まれれば `true` を返します。1 文字でも含まれなければ `false` です。空文字列は `true` です。漢字の水準（第 1 水準・第 2 水準）とかなの種類（ひらがな・カタカナ・半角カタカナ）の判定も、この分類にあります（[漢字の水準](#漢字の水準isjislevel1isjislevel2)・[かなの種類](#かなの種類ishiraganaiskatakanaishankana)）。

下の字数は、各関数が `true` を返す 1 文字の数です（`asciiForms` は後述）。

| 関数                        | 文字集合                           |   既定 | `asciiForms: true` |
| --------------------------- | ---------------------------------- | -----: | -----------------: |
| `isJisx0201(str)`           | JIS X 0201（ローマ字と半角カナ）   |    160 |                  - |
| `isJisx0208(str, options?)` | JIS X 0208（1〜8 区と 16〜84 区）  |  6,888 |              6,978 |
| `isJisx0212(str, options?)` | JIS X 0212（補助漢字と補助非漢字） |  6,067 |              6,068 |
| `isJisx0213(str, options?)` | JIS X 0213:2004 の第 1 面・第 2 面 | 11,216 |             11,310 |

規格上の字数は、JIS X 0208 が 6,879、JIS X 0212 が 6,067、JIS X 0213 が 11,233（単独の 11,208 字と、2 つのコードポイントの並び 25 字）です。JIS X 0208 と JIS X 0213 の表のほうが多いのは、後述の別の形（JIS X 0208 で 9 字など）も含めて判定するためです。JIS X 0212 は既定では規格と同じ 6,067 字で、`asciiForms: true` で ASCII の形 `~` を含めると 1 字多くなります。JIS X 0213 の 11,216 は、補助面の 303 字を含む単独の文字の数で、並び 25 字は別に数えます。

- `isJisx0201` は、ASCII の印字文字と空白（95 字）、`¥`・`‾`、半角カナ（63 字）です。
- JIS X 0208 は、NEC 特殊文字（13 区）、NEC 選定 IBM 拡張文字（89〜92 区）、IBM 拡張文字を含みません。IBM 拡張漢字は JIS X 0208 に含まれません。`﨑` のように JIS X 0213 に含まれるものもありますが（CP932 の IBM 拡張の漢字 360 字のうち、JIS X 0213 に 276 字、JIS X 0212 に 279 字）、`髙` のようにどの集合にも含まれないものもあります（34 字）。
- `isJisx0213` は、`か゚`（U+304B U+309A）のような 2 つのコードポイントの並び 25 字も、1 文字として判定します（表の字数には含みません）。補助面の文字（`𠀋` など）も判定できます。JIS X 0208 の文字は、すべて JIS X 0213 に含まれます。
- 孤立したサロゲートや、改行・タブなどの制御文字は、どの集合にも含まれません。
- `isJisx0208`・`isJisx0212`・`isJisx0213` は、変換関数と同じく、`TextDecoder` が日本語に対応しているか、`moji-toolkit/tables` の `installTables()` を先に呼ぶ必要があります。表を作れないときは `TableUnavailableError` を投げます。

```ts
isJisx0208('漢字ひらがな'); // true
isJisx0208('髙'); // false
isJisx0213('𠀋'); // true
isJisx0201('ｱｲｳ'); // true
isJisx0208('ｱｲｳ'); // false
```

#### 別の形を持つ文字

同じ JIS の文字を、CP932（Windows）と規格書側とで別の Unicode の文字に当てている場合があります。どちらの形も「含まれる」と判定します（ASCII の範囲の形は、次の節の `asciiForms` 指定時のみ）。

| 位置 | CP932 の形  | 規格書側の形 |
| ---- | ----------- | ------------ |
| 1-17 | `￣` U+FFE3 | `‾` U+203E   |
| 1-29 | `―` U+2015  | `—` U+2014   |
| 1-33 | `～` U+FF5E | `〜` U+301C  |
| 1-34 | `∥` U+2225  | `‖` U+2016   |
| 1-61 | `－` U+FF0D | `−` U+2212   |
| 1-79 | `￥` U+FFE5 | `¥` U+00A5   |
| 1-81 | `￠` U+FFE0 | `¢` U+00A2   |
| 1-82 | `￡` U+FFE1 | `£` U+00A3   |
| 2-44 | `￢` U+FFE2 | `¬` U+00AC   |

JIS X 0212 の 2-23 は、`～` U+FF5E と `~` U+007E の両方です（`~` は `asciiForms` 指定時のみ）。

JIS X 0213 には、さらに次の別の形があります（JIS X 0213 のみ。JIS X 0208 と JIS X 0212 では `false` です）。

| 位置   | 一方の形    | もう一方の形 |
| ------ | ----------- | ------------ |
| 1-2-54 | `｟` U+FF5F | `⦅` U+2985   |
| 1-2-55 | `｠` U+FF60 | `⦆` U+2986   |

どちらの形も `true` です。このほか、全角の `＂` U+FF02 と `＇` U+FF07 も `true` で、ASCII の `"` U+0022 と `'` U+0027 は `asciiForms` 指定時のみ `true` です。

#### ASCII の範囲の形（`asciiForms`）

別の形のうち ASCII の範囲（U+0000〜U+007F）のものは、既定では含めません。たとえば JIS X 0208 の 1-32 の `\`（U+005C）を `true` にすると、半角の記号のうち `\` だけが `true` になってしまうためです。`{ asciiForms: true }` を渡すと含めます。全角英数字や全角記号が ASCII に当てられた形も含まれるので、`'ABC'` も `true` になります。

```ts
isJisx0208('ABC'); // false
isJisx0208('ABC', { asciiForms: true }); // true
isJisx0212('~'); // false
isJisx0212('~', { asciiForms: true }); // true
```

ASCII の範囲の外の形（`¥` `‾` `¢` `£` `¬` など）は、`asciiForms` によらず常に含まれます。`isJisx0201` はオプションを取りません。

`asciiForms: true` でも、JIS X 0208 では `"` `'` `-` `~` と空白は `false` のままです（`isJisx0208('03-1234', { asciiForms: true })` は `false`）。JIS X 0213 で `false` のままなのは空白だけです。

オプションの型は `JisCharsetOptions` です（`import type { JisCharsetOptions } from 'moji-toolkit'`）。

#### 漢字の水準（`isJisLevel1`・`isJisLevel2`）

文字列のすべての文字が、JIS X 0208 の第 1 水準・第 2 水準の漢字なら `true` を返します。空文字列は `true` です。名前や住所の入力を、第 2 水準までの漢字に限るときなどに使います。

| 関数                               | 含める漢字                 |  字数 |
| ---------------------------------- | -------------------------- | ----: |
| `isJisLevel1(str, options?)`       | 第 1 水準（16〜47 区）     | 2,965 |
| `isJisLevel2(str, options?)`       | 第 2 水準まで（16〜84 区） | 6,355 |
| `isJisLevel2(str, { only: true })` | 第 2 水準だけ（48〜84 区） | 3,390 |

`isJisLevel2` は、既定では第 1 水準の漢字も含めます。第 1 水準と第 2 水準の漢字が混ざった `'山田凜'`（`凜` は第 2 水準）を判定できるようにするためです。第 2 水準の漢字だけに限るときは `only: true` を渡します。

かな・記号・空白、JIS X 0208 の非漢字（`々`・`〇` など）、JIS X 0208 にない漢字（`髙`・`﨑` など）は含みません。許すときは、かなの種類の判定と同じく `allow` に足したい文字を渡します。

```ts
isJisLevel1('山田太郎'); // true
isJisLevel1('山田凜'); // false
isJisLevel2('山田凜'); // true
isJisLevel2('山田凜', { only: true }); // false
isJisLevel2('山田　凜', { allow: '　' }); // true
```

JIS X 0208 の表から作るので、`isJisx0208` と同じく、`TextDecoder` が日本語に対応しているか、`installTables()` を先に呼ぶ必要があります。オプションの型は `JisLevel1Options`・`JisLevel2Options` です。

#### かなの種類（`isHiragana`・`isKatakana`・`isHankana`）

文字列のすべての文字が、ひらがな・全角カタカナ・半角カタカナなら `true` を返します。空文字列は `true` です。範囲の比較だけで判定するので、`installTables()` は要りません。

| 関数                        | 含める文字                                                                        |
| --------------------------- | --------------------------------------------------------------------------------- |
| `isHiragana(str, options?)` | ぁ〜ゖ、濁点・半濁点（結合用の U+3099・U+309A と単独の ゛゜）、ゝゞゟ、長音「ー」 |
| `isKatakana(str, options?)` | ァ〜ヺ、長音「ー」、ヽヾヿ、小書きの ㇰ〜ㇿ、濁点・半濁点（結合用と単独）         |
| `isHankana(str, options?)`  | ｦ〜ﾟ（長音 ｰ と濁点 ﾞﾟ を含む）                                                      |

空白（半角・全角）、中黒「・」、句読点「、。」、半角の「｡｢｣､･」は含みません。許すときは、`allow` に足したい文字を渡します（コードポイント単位なので、サロゲートペアの文字も渡せます）。

```ts
isKatakana('ハーバー'); // true
isKatakana('ヤマダ　タロウ'); // false
isKatakana('ヤマダ　タロウ', { allow: '　' }); // true
isHiragana('らーめん'); // true
isHankana('ｶﾞｯｺｳ'); // true
```

オプションの型は `KanaCharsetOptions` です。

### kana: かな・ローマ字・全角半角の変換（文字列 → 文字列）

`moji-toolkit/kana`（例: `moji-toolkit/kana/toHiraganaCase`）

| 関数             | 変換                          | 例                               |
| ---------------- | ----------------------------- | -------------------------------- |
| `toHankakuCase`  | 全角英数字・記号 → 半角       | `'ＡＢＣ１２３！'` → `'ABC123!'` |
| `toZenkakuCase`  | 半角英数字・記号 → 全角       | `'ABC123!'` → `'ＡＢＣ１２３！'` |
| `toHiraganaCase` | カタカナ → ひらがな           | `'カタカナ'` → `'かたかな'`      |
| `toKatakanaCase` | ひらがな → カタカナ           | `'ひらがな'` → `'ヒラガナ'`      |
| `toHankanaCase`  | 全角カタカナ → 半角カタカナ   | `'ガッコウ'` → `'ｶﾞｯｺｳ'`          |
| `toZenkanaCase`  | 半角カタカナ → 全角カタカナ   | `'ｶﾞｯｺｳ'` → `'ガッコウ'`          |
| `toHankakuSpace` | 全角スペース → 半角スペース   | `'a　b'` → `'a b'`               |
| `toZenkakuSpace` | 半角スペース → 全角スペース   | `'a b'` → `'a　b'`               |
| `kanaToRomaji`   | ひらがな・カタカナ → ローマ字 | `'しんぶん'` → `'shinbun'`       |
| `romajiToKana`   | ローマ字 → ひらがな           | `'konnichiha'` → `'こんにちは'`  |

`kanaToRomaji(str, options?)` は、ひらがなとカタカナを小文字のローマ字にします。`system` で書き方を選びます（既定は `'hepburn'`、訓令式は `'kunrei'`）。ヘボン式は「し」を `shi`、「ふ」を `fu` と書き、訓令式は `si`、`hu` と書きます。「ん」は `n` と書き、母音・`y`・もう 1 つの「ん」の前では `n'` と書きます（`'きんえん'` → `"kin'en"`）。「っ」は次の子音を重ねます（`'マッチャ'` → `'matcha'`。ヘボン式の `ch` の前は `t` を足します）。重ねられないとき（母音・な行・ま行・「っ」・小さいかなの前、末尾、かなでない文字の前）は `xtsu`（訓令式は `xtu`）と書きます。「ー」は直前の母音を繰り返し（`'ラーメン'` → `'raamen'`）、繰り返せないときは `-` と書きます。かな以外の文字はそのままです。長音の記号（ā など）、パスポート式、半角カタカナは扱いません。踊り字（ゝ・ゞ・ヽ・ヾ）と結合文字の濁点・半濁点（U+3099・U+309A）は変換しません。結合文字は先に `normalize('NFC')` をかけてください。読み戻すと別のかなになる出力もあります（`'ティ'` → `ti` → 「ち」、`'ラーメン'` → `raamen` → 「らあめん」）。

`romajiToKana(str)` は、ヘボン式・訓令式・IME の書き方（`nn`、`xtu`、`la` など）を、大文字小文字を区別せずに読み、ひらがなにします。`b`・`m`・`p` の前の `m` は「ん」になります（`'shimbun'` → `'しんぶん'`）。カタカナにするには `toKatakanaCase` を続けて呼びます。英字から読んだかなの後の `-` は「ー」になります（`'ra-men'` → `'らーめん'`）。数字の間などの `-` はそのままです。読めない英字とその他の文字はそのままです。

```ts
import { kanaToRomaji, romajiToKana } from 'moji-toolkit/kana';

kanaToRomaji('ふじさん', { system: 'kunrei' }); // 'huzisan'
romajiToKana('huzisan'); // 'ふじさん'
romajiToKana('ra-men'); // 'らーめん'
romajiToKana('2024-11-30'); // '2024-11-30'
```

### number: 漢数字と数値の変換

`moji-toolkit/number`（例: `moji-toolkit/number/kanjiToNumber`）

| 関数                         | 内容          | 例                                       |
| ---------------------------- | ------------- | ---------------------------------------- |
| `kanjiToNumber(str)`         | 漢数字 → 数値 | `kanjiToNumber('千二百三十四')` → `1234` |
| `numberToKanji(n, options?)` | 数値 → 漢数字 | `numberToKanji(1234)` → `'千二百三十四'` |

`kanjiToNumber` は、単位を使う書き方（「千二百三十四」）と数字を並べる書き方（「二〇二四」）のどちらも読めます。算用数字・全角数字との混ぜ書き（「1万2千」）と大字（「壱萬弐阡」）も読めます。読めない書き方、空文字列、`Number.MAX_SAFE_INTEGER` を超える値は `NaN` を返します。

```ts
import { kanjiToNumber, numberToKanji } from 'moji-toolkit/number';

kanjiToNumber('二〇二四'); // 2024
kanjiToNumber('1万2千'); // 12000
kanjiToNumber('壱萬弐阡'); // 12000
kanjiToNumber('十百'); // NaN

numberToKanji(1234); // '千二百三十四'
numberToKanji(2024, { style: 'positional' }); // '二〇二四'
numberToKanji(12000, { style: 'daiji' }); // '壱萬弐阡'
```

`numberToKanji` の `style` は 3 つです。`'unit'` は単位を使う書き方（既定）、`'positional'` は数字を並べる書き方、`'daiji'` は大字です。変えられるのは 0 以上 `Number.MAX_SAFE_INTEGER` 以下の整数で、範囲外の数は `RangeError` を投げます。戻り値は `kanjiToNumber` で同じ数に戻ります。オプションの型は `NumberToKanjiOptions` です。

### date: 和暦と西暦の変換

`moji-toolkit/date`（例: `moji-toolkit/date/parseWareki`）

| 関数                       | 内容                | 例                                                                      |
| -------------------------- | ------------------- | ----------------------------------------------------------------------- |
| `parseWareki(str)`         | 和暦 → 西暦の年月日 | `parseWareki('令和6年11月29日')` → `{ year: 2024, month: 11, day: 29 }` |
| `toWareki(date, options?)` | 西暦の年月日 → 和暦 | `toWareki({ year: 2024, month: 11, day: 29 })` → `'令和6年11月29日'`    |

`parseWareki` は、年月日の書き方（「令和6年11月29日」）と、区切りを使う書き方（「R6.11.29」）を読みます。区切りは `.`・`/`・`-` とその全角です。1 つの日付の中では同じ区切りを使います（`R6.11/29` は読めません）。月と日は省けます（年だけの書き方は年月日の形だけ）。元号は漢字（令和）・1 文字（㋿）・略字（`R`。半角・全角、大文字・小文字）のどれでも書けます。数は算用数字・全角数字・漢数字のどれでもよく、年は「元年」と「1年」のどちらも 1 年です。部分の間には空白を入れられます。戻り値は `{ year, month, day }` で、書かれていない月・日は `undefined` です。読めない書き方は `null` を返し、文字列でない値は `TypeError` を投げます。

```ts
import { parseWareki, toWareki } from 'moji-toolkit/date';

parseWareki('令和6年11月29日'); // { year: 2024, month: 11, day: 29 }
parseWareki('R6.11.29'); // { year: 2024, month: 11, day: 29 }
parseWareki('平成元年'); // { year: 1989, month: undefined, day: undefined }
parseWareki('令和六年十一月'); // { year: 2024, month: 11, day: undefined }
parseWareki('平成元年1月7日'); // null

toWareki({ year: 2024, month: 11, day: 29 }); // '令和6年11月29日'
toWareki({ year: 2019 }); // '令和元年'
toWareki({ year: 2024, month: 11, day: 29 }, { numerals: 'kanji' }); // '令和六年十一月二十九日'
```

元号の境目の扱いは次のとおりです。

- 元号が始まる前の日付は読めず、`null` を返します（「平成元年1月7日」は昭和 64 年 1 月 7 日なので `null`）。
- 元号が終わった後の年は、延ばして読みます（「平成32年」は 2020 年）。
- 明治 5 年（1872 年）以前は旧暦なので、月日のある書き方（「明治5年12月2日」）は読めず、`null` を返します。`toWareki` も、1873 年より前の月日には `RangeError` を投げます。
- 西暦にして 9999 年を超える日付は `null` です。

`toWareki` は、元号が変わる日は新しい元号で書きます。月日がないときは、その年（月）の終わりの日の元号で書きます（2019 年は令和元年、2019 年 4 月は平成 31 年 4 月）。`year` は 1868 以上 9999 以下で、戻り値は `parseWareki` で同じ年月日に戻ります。`options` は次の 2 つです。

| オプション | 値                            | 内容                                                              |
| ---------- | ----------------------------- | ----------------------------------------------------------------- |
| `numerals` | `'arabic'`（既定）・`'kanji'` | 数を算用数字で書くか、漢数字で書くか                              |
| `gannen`   | `true`（既定）・`false`       | `true` なら年が 1 のとき「元年」と書く。`false` なら「1年」と書く |

`date` が範囲の外やない日付のときは `RangeError`、型が違うときは `TypeError` を投げます。`options` がオブジェクトでない値や `null` のときは、既定の値で書きます。型は `WarekiDate` と `ToWarekiOptions` です。

### text: URL・Base64 とその他

`moji-toolkit/text`（例: `moji-toolkit/text/urlEncode`）

| 関数                                        | 内容                                       | 例                                                 |
| ------------------------------------------- | ------------------------------------------ | -------------------------------------------------- |
| `urlEncode(bytes)` / `urlDecode(str)`       | バイト列とパーセントエンコード文字列の変換 | `urlEncode(encodeSjis('日本'))` → `'%93%FA%96%7B'` |
| `base64Encode(bytes)` / `base64Decode(str)` | バイト列と Base64 文字列の変換             | `base64Encode(encodeUtf8('あ'))` → `'44GC'`        |
| `stringToCode(str)` / `codeToString(codes)` | 文字列と UTF-16 コード単位の配列の変換     | `stringToCode('あa')` → `[12354, 97]`              |

`TextDecoder` が日本語に対応していない環境向けに、`moji-toolkit/tables` の `installTables()` と、変換表を作れなかったときに投げる `TableUnavailableError` もあります（下記参照）。

## サイズ

その関数だけを import してバンドル・minify・gzip した後の値です（`pnpm size`、size-limit）。

| 用途                                   |   サイズ |   上限 |
| -------------------------------------- | -------: | -----: |
| `encodeSjis` だけ                      |  1.63 KB |   3 KB |
| `encodeSjis`（関数ごとの入口から）     |  1.64 KB |   3 KB |
| `decodeSjis` だけ                      |  1.38 KB |   2 KB |
| `detect` だけ                          |  1.50 KB |   2 KB |
| `isJisx0208` だけ                      |  1.50 KB |   2 KB |
| `isJisx0213` だけ                      |  4.75 KB |   6 KB |
| `sjisToUtf8`（関数ごとの入口から）     |  1.67 KB |   3 KB |
| `isJisLevel2`（関数ごとの入口から）    |  1.33 KB |   2 KB |
| `isKatakana`（関数ごとの入口から）     |  0.44 KB |   1 KB |
| `toHankanaCase`（関数ごとの入口から）  |  0.95 KB |   1 KB |
| `kanaToRomaji`（関数ごとの入口から）   |  2.05 KB | 2.5 KB |
| `kanjiToNumber`（関数ごとの入口から）  |  0.63 KB |   1 KB |
| `parseWareki`（関数ごとの入口から）    |  1.40 KB |   2 KB |
| `base64Encode`（関数ごとの入口から）   |  0.71 KB |   1 KB |
| 全関数（`moji-toolkit/tables` を除く） | 18.89 KB |  19 KB |
| `moji-toolkit/tables`                  | 15.53 KB |  29 KB |

変換表は `TextDecoder` から実行時に作るため、表のデータはバンドルに入りません。

## `TextDecoder` が日本語に対応していない環境

`moji-toolkit/tables` を一度登録します。

```ts
import { installTables } from 'moji-toolkit/tables';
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
pnpm coverage  # テストを実行し、通っていない行・分岐を表示（下回ってはいけない割合は vitest.config.ts）
pnpm lint      # oxlint（型情報を使うルールは tsrs で実行する）
pnpm format    # oxfmt で整形（確認だけなら pnpm format:check）
pnpm spell     # cspell で綴りを検査（単語は cspell.json に足す）
pnpm lint:package  # ビルドして publint と arethetypeswrong で公開物の exports・型解決を検査
```

- コミット時に、lefthook が変更したファイルを oxfmt で整形し、oxlint と cspell で検査します。push 時には型検査とテストを実行します。
- Claude Code 向けのコードの書き方は `CLAUDE.md`、共有の設定（よく使う検査コマンドの許可と、編集したファイルを整形・lint するフック）は `.claude/settings.json` にあります。
- 関数を足すときの手順:
  1. `src/<分類>/<関数名>.ts` を作り、JSDoc を書く。`@example` は 1 行に 1 つ、`呼び出し; // 結果` の形で書く（`test/examples.test.ts` が実行して結果を確かめる。バイト列の結果は `Uint8Array [0x82, 0xa0]` と書く）
  2. 隣に `<関数名>.spec.ts` を書く
  3. `src/<分類>/index.ts` に 1 行足す
  4. `pnpm test` で、ずれの検出テスト（`test/structure.test.ts`）と例のテストが通ることを確かめる
- 利用者に影響する変更には `pnpm changeset` で変更内容を書き添えます。
- テストは乱数のバイト列でも encoding.js と出力を照らし合わせます。通常は種が固定ですが、`.github/workflows/fuzz.yml` が毎晩、違う種で件数を 200 倍にして走らせます。失敗したときは、ジョブの概要に出るコマンド（`MOJI_FUZZ_SEED` と `MOJI_FUZZ_SCALE` を付けて vitest を実行する）で同じ入力を再現できます。
- 依存の更新は Dependabot が毎週月曜に PR で届けます（公開から 3 日たった版だけ）。`encoding-japanese` は出力を合わせる基準の版なので対象外です。

### リリース

リリースは `.github/workflows/release.yml` が行います。

1. 変更記録（`.changeset/*.md`）が main に入ると、版と CHANGELOG を上げる「リリース PR」が作られる
2. リリース PR をマージすると、`pnpm release` で公開物を検査してから npm に公開し、Git のタグと GitHub のリリースを作る

npm の認証はトークンを置かず、Trusted Publishing（GitHub の OIDC）で行います。ワークフローを動かす前に、次の準備が要ります。

1. 最初の版だけは手元から公開する（Trusted Publishing は npm 上にパッケージがないと設定できないため）。`pnpm version-packages` で版を上げてコミットし、`npm login` してから `pnpm release` を実行する
2. npmjs.com のパッケージ設定で、Trusted Publisher に GitHub Actions（リポジトリ `mokume3/moji-toolkit`、ワークフロー `release.yml`）を登録する
3. GitHub のリポジトリ設定の Actions > General で、「Allow GitHub Actions to create and approve pull requests」を有効にする
4. リポジトリの変数（Settings > Secrets and variables > Actions > Variables）に `RELEASE_ENABLED` = `true` を足す

非公開のリポジトリからは、npm の provenance（どのコミットから作ったかの証明）は付きません。リポジトリを公開すると自動で付きます。

## ライセンス

MIT。[LICENSE](LICENSE) を見てください。
