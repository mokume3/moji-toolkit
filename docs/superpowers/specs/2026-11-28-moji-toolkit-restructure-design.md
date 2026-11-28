# moji-toolkit への改名と es-toolkit 型の構成への作り直し 設計書

- 日付: 2026-11-28
- 対象: mojikit（`main` の現行版。公開前、版は 0.0.0）
- 状態: 設計者承認済み（2026-11-28）

## 1. 目的

2 つの変更を、この順に行う。

1. パッケージ名を `mojikit` から `moji-toolkit` に変える。
2. ソースの構成を es-toolkit（toss/es-toolkit）と同じ形にする。
   - 1 関数 1 ファイル
   - 使用例付きの JSDoc
   - 分類ごと・関数ごとの入口

設計者が挙げた一番の理由は「保守しやすくしたい」。関数を足す・直すときに、触るファイルが決まっていて迷わないことを目指す。

```ts
// 改名と構成の変更の後
import { encodeSjis, isJisx0208 } from 'moji-toolkit'; // 全部入り（今と同じ）
import { encodeSjis } from 'moji-toolkit/encoding'; // 分類ごと
import { encodeSjis } from 'moji-toolkit/encoding/encodeSjis'; // 関数ごと
import { installTables } from 'moji-toolkit/tables'; // 今と同じ
```

## 2. ゴール / 非ゴール / アンチゴール

### ゴール

- 公開しているすべての関数（61 個）を、`src/<分類>/<関数名>.ts` に 1 つずつ置く。
- それぞれの関数に、使用例（`@example`）付きの JSDoc を付ける。
- 各関数の単体テストを、隣の `<関数名>.spec.ts` に置く。
- `moji-toolkit/<分類>` と `moji-toolkit/<分類>/<関数名>` で import できるようにする。
- 関数を足すとき、`package.json` やビルド設定を直さずに済むようにする。
- `src/<分類>/` のファイルと分類の `index.ts` がずれたら、テストが落ちるようにする。

### 非ゴール

- 関数ごとの説明文書（`docs/reference/…`）や文書サイト。
- 関数ごとのベンチマーク。
- 関数の振る舞いの変更。入出力は、encoding.js 2.5.0 と同じまま変えない。
- ローカルの作業フォルダ名（`jisx`）の変更。

### アンチゴール

- 構成を変えたことで、どれかの関数の出力・投げるエラー・バンドルサイズが変わること。
  - 例外は、改名によるエラーメッセージの接頭辞とエラークラス名の変更（3.1）だけ。
- 今あるテストの照合範囲が減ること。テストを移したことで、どこかの照合が抜け落ちること。
- 関数を足すたびに、複数の設定ファイルを手で直す必要が残ること。

## 3. 決定事項

### 3.1 改名（設計者の決定: moji-toolkit にする。先に改名し、別コミットにする）

- npm の `moji-toolkit`・`mojitoolkit`・`moji-kit` と、GitHub の `mokume3/moji-toolkit` は、どれも使われていない（2026-11-28 に確認）。
- 変えるもの:
  - `package.json` の `name`・`homepage`・`bugs`・`repository`
  - GitHub のリポジトリ名
    - `gh repo rename moji-toolkit` で変える。古い URL は GitHub が転送する。
    - ローカルの `origin` の URL も直す。
  - ソース・テスト・README・`docs/migration.md`・`docs/benchmarks.md`・`.size-limit.json`・`.changeset/`・`bench/`・`scripts/` 中の `mojikit`
  - エラーメッセージの接頭辞 `mojikit:` → `moji-toolkit:`
    - `src/internal/bytes.ts`・`src/tables/errors.ts`・`src/detect/detect.ts`
    - メッセージ中の `"mojikit/tables"` も `"moji-toolkit/tables"` にする。
  - 表を登録する場所のキー `Symbol.for('mojikit.tables.v1')` → `Symbol.for('moji-toolkit.tables.v1')`
  - `cspell.json` の単語リスト
- エラークラスの名前（builder の判断。設計者が修正可）:
  - `MojikitTableUnavailableError` → `TableUnavailableError`
  - `MojikitTableUnavailableReason` → `TableUnavailableReason`
  - `error.name` も `'TableUnavailableError'` にする。
  - 理由: パッケージ名を含まない名前なら、改名のたびに公開の名前を変えずに済む。
- 変えないもの: `docs/superpowers/` の過去の設計書・計画書。当時の記録なので書き換えない。
- 作業の進め方（builder の判断。設計者が修正可）:
  - 作業用のブランチで進める。前回の JIS 文字集合の判定と同じく、終わったら `main` への取り込み方を設計者に聞く。
  - GitHub のリポジトリ名の変更（`gh repo rename`）と `origin` の付け替えは、外部に影響する操作なので、builder が実行する直前に設計者に確認する。
    - 時期は、ブランチを push する前、または `main` に取り込む前。
    - push するまでは、`package.json` の URL が新しい名前を指していても困らない。

### 3.2 分類（設計者の決定）

| 分類（入口） | 関数 | 数 |
| --- | --- | --- |
| `encoding` | `encodeUtf8` `decodeUtf8` `encodeUtf16` `encodeUtf16be` `encodeUtf16le` `decodeUtf16` `decodeUtf16be` `decodeUtf16le` `encodeSjis` `decodeSjis` `encodeEucjp` `decodeEucjp` `encodeJis` `decodeJis` | 14 |
| `convert` | `sjisToEucjp` `sjisToJis` `eucjpToSjis` `eucjpToJis` `jisToSjis` `jisToEucjp` `utf8ToSjis` `utf8ToEucjp` `utf8ToJis` `sjisToUtf8` `eucjpToUtf8` `jisToUtf8` `utf16ToUtf16be` `utf16ToUtf16le` `utf16beToUtf16le` `utf16leToUtf16be` `utf16beToUtf16` `utf16leToUtf16` | 18 |
| `detect` | `detect` `isUtf32` `isUtf16` `isUtf16be` `isUtf16le` `isBinary` `isAscii` `isJis` `isUtf8` `isEucjp` `isSjis` | 11 |
| `charset` | `isJisx0201` `isJisx0208` `isJisx0212` `isJisx0213` | 4 |
| `kana` | `toHankakuCase` `toZenkakuCase` `toHiraganaCase` `toKatakanaCase` `toHankanaCase` `toZenkanaCase` `toHankakuSpace` `toZenkakuSpace` | 8 |
| `text` | `codeToString` `stringToCode` `urlEncode` `urlDecode` `base64Encode` `base64Decode` | 6 |

- `moji-toolkit`（全部入り）と `moji-toolkit/tables` は残す。
- `moji-toolkit/tables` の公開内容は `installTables` のまま。

### 3.3 ソースの構成（設計者が承認した案）

```
src/
  index.ts                 全部入り。各分類の index.ts を再公開し、型とエラークラスも公開する
  types.ts                 公開する型（今と同じ）
  encoding/
    index.ts               この分類の関数を公開する
    encodeSjis.ts          公開する関数 1 つ（ファイル名 = 関数名）
    encodeSjis.spec.ts     その関数の単体テスト
    …
  convert/ detect/ charset/ kana/ text/   （同じ形）
  tables/
    index.ts               moji-toolkit/tables の入口（installTables）
  _internal/               複数の関数で使う部品。公開しない
    bytes.ts fallback.ts …
    tables/                変換表の部品（views・base・registry・errors・generated など）
    charset/               判定用の bitset・pack・generated
    …
test/                      全関数に関わるテストと、テスト用の部品
```

- 1 つのファイルが公開するのは、ファイル名と同じ名前の関数 1 つだけにする。
  - その関数の引数の型は、`types.ts` から import する。
- 複数の関数で共有する本体は `src/_internal/` に移す。
  - 共有する本体の例: `sjisEncode`・`jisEncode`・`jisUtf8Bytes`、判定の走査関数、かな変換の表。
  - `_internal/` の中の分け方は builder に任せる。
- 生成データの置き場所は、`src/_internal/tables/generated/` と `src/_internal/charset/generated/` にする。
  - `scripts/gen-tables.ts`・`scripts/gen-charsets.ts` の出力先も、合わせて変える。

### 3.4 公開の入口（設計者の決定: ビルドは 1 モジュール 1 ファイル）

- tsdown の `unbundle`（1 モジュールを 1 つの出力ファイルにする）でビルドする。
  - ビルドの入口は、`src/index.ts`、6 つの分類の `index.ts`、`src/tables/index.ts` の 8 つ。
  - ESM（`.mjs`）と CJS（`.cjs`）の両方を出す。今と同じ。
- `package.json` の `exports`:
  - `"."` と `"./tables"`
  - 分類ごとの `"./encoding"` など 6 つ
  - ワイルドカード `"./encoding/*"` など 6 つ。`"./encoding/*"` は `dist/encoding/*.mjs`（`require` では `.cjs`）と、それぞれの型に当てる。
  - 関数を足しても `exports` は直さない。分類を足すときだけ 2 行足す。
- 古い型解決（node10）の扱い（builder の判断。設計者が修正可）:
  - `typesVersions` を 1 つのワイルドカードの対応（`"*"` → `dist/*.d.cts` と `dist/*/index.d.cts`）にまとめる。
    - これで、分類ごと・関数ごとの入口も node10 で型が読める。
  - 前回の案では「関数ごとの入口の node10 対応はしない」としていたが、この形なら設定 1 か所で済み、関数を足しても直す必要がない。そのため対応する。
  - うまくいかない場合は、全部入りと `tables` だけの対応に戻してよい。そのときは `.attw.json` などで、検査の対象をそれに合わせる。
- 公開する型（`EncodeOptions` など）とエラークラスは、全部入りから公開する（今と同じ）。
  - 分類の `index.ts` からも、その分類の関数が使う型を再公開する（builder の判断）。
- 変換表を登録する場所（registry）は、ビルド後も 1 つのファイルのままにする。
  - 全部入り・分類・関数ごとのどの入口から読み込んでも、同じ登録を共有する。テストで確かめる（3.6）。

### 3.5 分類の index.ts のずれの検出（設計者の決定: 手で書き、テストで検出する）

- 分類の `index.ts` は手で書く。関数を足したら 1 行書き足す。
- 次の 3 点をテストで確かめる（`test/` に置く）:
  1. `src/<分類>/` の各ファイルが、`index.ts` から同じ名前で公開されている。対象は `.spec.ts` を除くファイル。
  2. 各ファイルは、ファイル名と同じ名前の関数を 1 つだけ公開している。
  3. `src/index.ts` が 6 つの分類をすべて再公開している。`package.json` の `exports` に、6 つの分類の入口とワイルドカードがある。

### 3.6 テスト

- 各関数の単体テストは `src/<分類>/<関数名>.spec.ts` に置く。encoding.js と照らし合わせるテストも、主に照らし合わせる関数の spec に移す。
- 複数の関数をまとめて回すテスト（例: `utf8ToSjis`・`utf8ToEucjp`・`utf8ToJis` を `describe.each` で回すもの）の扱い:
  - 関数ごとの spec に分ける。
  - 共通の入力や照合の手順は、`test/helpers/` に置いて共有する。
- `test/` に残すもの:
  - 全関数に関わる入力の検査
  - ツリーシェイク
  - 表を外から入れる場合（tables）
  - BMP の単位の検査
  - 3.5 のずれの検出
  - 入口の検査（下記）
  - テスト用の部品（`test/helpers/`）
  - 公開していない部品のテスト（builder の判断）
    - 対象: `bytes.test.ts`・`charset-data.test.ts`、`tables.test.ts` の registry とチェックサムの部分など。
    - 公開する関数に属さないので `test/` に残す。`src/_internal/` には spec を置かない。
- 移す前後で照合範囲が減らないこと（アンチゴール）を、次の方法で確かめる:
  - 移す前のテストの名前と件数を一覧にしておく。
  - 移した後、各テストがどこへ行ったかの対応表を作る。
  - テストの件数は、分割で増えてもよい。減ってはいけない。
- vitest の 3 つの実行設定（node・tables・browser）が探す場所に、`src/**/*.spec.ts` を加える。
  - Node 専用のテストの除外一覧も、移した先の名前に合わせて直す。
- 入口の検査（ビルド後）:
  - `scripts/smoke.mjs` と `scripts/smoke.cjs` で、パッケージ名経由で import・require して動くことを確かめる。
    - 対象: 全部入り・分類ごと（6 つ）・関数ごと（各分類から 1 つ以上）・`moji-toolkit/tables`
  - `installTables()` を `moji-toolkit/tables` から呼んだ後、関数ごとの入口から読んだ関数でも登録された表が使われることを確かめる。
- `pnpm lint:package`（publint と arethetypeswrong）が通ること。

### 3.7 JSDoc

- 公開するすべての関数に、日本語で次のものを書く。
  - 一言の説明
  - `@param`（オプションがあればその意味）
  - `@returns`
  - `@throws`（投げる場合）
  - `@example`
- `@example` の値は実際の出力と一致させる。同じ例を、その関数の spec にテストとして入れる。
- 今ファイルの先頭や関数の上にある、encoding.js との差や挙動の注記は消さず、JSDoc に移す。

### 3.8 サイズとツリーシェイク

- 既存の `.size-limit.json` の計測値（全部入りから名前を指定して import）は、改名以外は変えない。値が増えないこと（アンチゴール）を確かめる。
  - 「増えない」の判定（builder の判断。設計者が修正可）:
    - 構成を変える前に、各計測の実測値（gzip 後のバイト数）を記録しておく。
    - 変えた後の値は、その 1% 以内の増加まで許す。1 モジュール 1 ファイルのビルドを esbuild でまとめ直すと、数バイトずれることがあるため。
    - それを超えて増えたら不具合として直す。上限（limit）の値は変えない。
- 関数ごとの入口から import した場合の計測を 1 つ加える（例: `moji-toolkit/encoding/encodeSjis`）。値は全部入りから同じ関数を import した場合以下にする。
- `test/treeshake.test.ts` の各検査は、新しいファイルの場所に合わせて書き直す。何を確かめるかは変えない。

### 3.9 文書

- README:
  - 関数一覧を分類ごとに並べ、各分類の import のパスを書く。
  - 「開発」の節に、関数を足すときの手順を書く。
    1. ファイルを作る
    2. spec を書く
    3. 分類の `index.ts` に 1 行足す
- `docs/migration.md` の `mojikit` を `moji-toolkit` に直す。
- changeset を 1 つ足す。内容は、改名と、入口の追加。

## 4. 検討した作り方

### 4.1 分類の index.ts を保つ方法

| 案 | 内容 | 長所 | 短所 |
| --- | --- | --- | --- |
| **A（採用）** | 手で書き、ずれはテストで検出する | 仕組みが単純で、保守する道具が増えない。es-toolkit も手で書いている | 関数を足すとき 1 行書く手間がある |
| B | スクリプトで生成し、生成し忘れは CI で検出する | 書き足す手間がない | 生成スクリプトそのものを保守することになる |

### 4.2 ビルドの方法

| 案 | 内容 | 長所 | 短所 |
| --- | --- | --- | --- |
| **A（採用）** | 1 モジュール 1 ファイル（tsdown の `unbundle`） | ワイルドカードの入口がそのまま使える。関数を足しても設定を直さない。es-toolkit と同じ | 出力ファイルが多い |
| B | 関数ごとに入口を列挙してビルドする | 出力ファイルの数を抑えられる | 関数を足すたびに設定を書き足す。保守しやすさに反する |

### 4.3 進める順番

設計者は「先に改名、そのあと構成の変更、別コミット」を選んだ。

## 5. builder に任せること

- `_internal/` の中の分け方とファイル名。
- 照合テストを関数ごとの spec に分ける具体的な手順と、`test/helpers/` に置く共有部品の形。
- 3.5 の検出テストの実装方法。ソースを文字列として読むか、import して公開名を調べるか。
- 作業の分け方。分類ごとに移すかどうかなど。
- changeset の文面。
