export type BytesInput = Uint8Array | ArrayBuffer | ArrayLike<number>;

export type Fallback = 'html-entity' | 'html-entity-hex' | 'ignore' | 'error';

// 省略可能なプロパティには `| undefined` を明示する。利用者が exactOptionalPropertyTypes を有効にしていても、
// `{ fallback: maybeUndefined }` のように値が undefined になりうる変数をそのまま渡せるようにするため
export interface EncodeOptions {
  /** 変換先に存在しない文字の扱い。未指定時は `?` に置き換える */
  fallback?: Fallback | undefined;
}

export interface Utf16EncodeOptions {
  /**
   * BOM の付与。真で文字列以外なら BE、文字列は先頭が `B`/`b` なら BE、それ以外は LE
   * （encoding.js と同じ解釈）
   */
  bom?: boolean | string | undefined;
}

export type DetectedEncoding =
  | 'UTF32'
  | 'UTF16'
  | 'UTF16BE'
  | 'UTF16LE'
  | 'BINARY'
  | 'ASCII'
  | 'JIS'
  | 'UTF8'
  | 'EUCJP'
  | 'SJIS';

export interface JisCharsetOptions {
  /**
   * 規格の対応表で ASCII の範囲（U+0000〜U+007F）の文字に当てられた形も、含まれると判定するか。
   * 既定は false（含めない）
   */
  asciiForms?: boolean | undefined;
}

/** `isHiragana`・`isKatakana`・`isHankana` のオプション */
export interface KanaCharsetOptions {
  /**
   * 含める文字に足す文字（コードポイント単位）。たとえば `'\u3000・'` で全角スペースと中黒も許す。
   * 既定は何も足さない
   */
  allow?: string | undefined;
}

/** `isJisLevel1` のオプション */
export interface JisLevel1Options {
  /**
   * 含める文字に足す文字（コードポイント単位）。たとえば `'\u3000'` で全角スペースも許す。
   * 既定は何も足さない
   */
  allow?: string | undefined;
}

/** `isJisLevel2` のオプション */
export interface JisLevel2Options extends JisLevel1Options {
  /**
   * `true` のとき、第 1 水準の漢字を含めず、第 2 水準の漢字（48〜84 区）だけにする。
   * 既定は false（第 2 水準までの漢字。16〜84 区）
   */
  only?: boolean | undefined;
}

/** `numberToKanji` のオプション */
export interface NumberToKanjiOptions {
  /**
   * 書き方。`'unit'` は単位を使う（千二百三十四）、`'positional'` は数字を並べる（一二三四）、
   * `'daiji'` は大字で単位を使う（壱阡弐佰参拾肆）。既定は `'unit'`
   */
  style?: 'unit' | 'positional' | 'daiji' | undefined;
}

/** `kanaToRomaji` のオプション */
export interface KanaToRomajiOptions {
  /** 書き方。`'hepburn'` はヘボン式、`'kunrei'` は訓令式。既定は `'hepburn'` */
  system?: 'hepburn' | 'kunrei' | undefined;
}

/** 和暦の読み書きで使う西暦の年月日。`month`・`day` は書かれていないとき `undefined` */
export interface WarekiDate {
  /** 西暦の年 */
  year: number;
  /** 月（1〜12） */
  month?: number | undefined;
  /** 日 */
  day?: number | undefined;
}

/** `toWareki` のオプション */
export interface ToWarekiOptions {
  /** 数の書き方。`'arabic'` は算用数字（令和6年）、`'kanji'` は漢数字（令和六年）。既定は `'arabic'` */
  numerals?: 'arabic' | 'kanji' | undefined;
  /** `true` なら年が 1 のとき「元年」と書く。`false` なら「1年」と書く。既定は `true` */
  gannen?: boolean | undefined;
}
