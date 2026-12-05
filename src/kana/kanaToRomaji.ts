import { assertString, convertedToString } from '../_internal/bytes';
import { forEachRomaji } from '../_internal/romaji';
import type { KanaToRomajiOptions } from '../types';

/**
 * かなの引き表。添字はひらがな（U+3041〜U+3096）の位置 h から作る。値はローマ字（最大 4 字の ASCII）を
 * 1 字 7 ビットで先頭から下位に詰めた数で、組がなければ 0。
 * 1 文字ごとに文字列を作って Map を引き、文字列を連結するより、数の表を直に引いて単位で書くほうが速い
 */
interface RomajiTables {
  /** 1 文字のかな: `single[h * 2 + 訓令式なら 1]` */
  single: Int32Array;
  /** 2 文字の組: `pair[(h * PAIR_SECONDS + second[h2]) * 2 + 訓令式なら 1]` */
  pair: Int32Array;
  /** 組の 2 文字目（小さいかな）の番号。2 文字目にならないかなは -1 */
  second: Int8Array;
}

// ひらがなの範囲の大きさ（U+3041〜U+3096）
const KANA_COUNT = 0x56;
// 組の 2 文字目になる小さいかなの数（ぁぃぅぇぉゃゅょ）
const PAIR_SECONDS = 8;

let tables: RomajiTables | undefined;

/** ローマ字を、表に入れる数にする */
function pack(romaji: string): number {
  let v = 0;
  for (let k = romaji.length - 1; k >= 0; k--) v = (v << 7) | romaji.charCodeAt(k);
  return v;
}

function buildTables(): RomajiTables {
  const single = new Int32Array(KANA_COUNT * 2);
  const pair = new Int32Array(KANA_COUNT * PAIR_SECONDS * 2);
  const second = new Int8Array(KANA_COUNT).fill(-1);
  let seconds = 0;
  forEachRomaji((kana, hepburn, kunrei) => {
    const h = kana.charCodeAt(0) - 0x3041;
    let at = h;
    let target = single;
    if (kana.length === 2) {
      const h2 = kana.charCodeAt(1) - 0x3041;
      if (second[h2] < 0) second[h2] = seconds++;
      at = h * PAIR_SECONDS + second[h2];
      target = pair;
    }
    target[at * 2] = pack(hepburn);
    target[at * 2 + 1] = pack(kunrei);
  });
  return { single, pair, second };
}

/** カタカナ（U+30A1〜U+30F6）をひらがなの符号にする。ほかはそのまま */
function fold(c: number): number {
  return c >= 0x30a1 && c <= 0x30f6 ? c - 0x60 : c;
}

// 「ヷヸヹヺ」の母音
const VU_VOWELS = 'aieo';

/** 母音の a・i・u・e・o か */
function isVowel(c: number): boolean {
  return c === 0x61 || c === 0x69 || c === 0x75 || c === 0x65 || c === 0x6f;
}

/** ローマ字にする対象（ひらがな・カタカナ・「ヷヸヹヺ」・「ー」）でない単位か */
function isPlain(c: number): boolean {
  const h = fold(c);
  return (h < 0x3041 || h > 0x3096) && (c < 0x30f7 || c > 0x30fa) && c !== 0x30fc;
}

/**
 * `str` の `i` からかなの組を 1 つ読み、そのローマ字（表の数）を 4 倍して読んだ単位数を足した数を返す
 * （ローマ字は 28 ビットなので、足しても 31 ビットに収まる）。
 * 表にないもの（「ん」「ー」・かな以外）は 0 を返す。
 */
function readUnit(str: string, i: number, kunrei: number): number {
  const c = str.charCodeAt(i);
  if (c >= 0x30f7 && c <= 0x30fa) {
    // ヷヸヹヺ: v（0x76）に、順に a・i・e・o を続ける
    return ((VU_VOWELS.charCodeAt(c - 0x30f7) << 7) | 0x76) * 4 + 1;
  }
  const h = fold(c) - 0x3041;
  // 範囲外の位置（末尾の次）の charCodeAt は NaN なので、外れる向きの比較にする
  if (!(h >= 0 && h < KANA_COUNT)) return 0;
  const t = (tables ??= buildTables());
  const h2 = fold(str.charCodeAt(i + 1)) - 0x3041;
  if (h2 >= 0 && h2 < KANA_COUNT) {
    const s = t.second[h2];
    if (s >= 0) {
      const r = t.pair[(h * PAIR_SECONDS + s) * 2 + kunrei];
      if (r !== 0) return r * 4 + 2;
    }
  }
  const r = t.single[h * 2 + kunrei];
  return r === 0 ? 0 : r * 4 + 1;
}

/**
 * かなをローマ字にする。
 *
 * ひらがなとカタカナは同じに扱う。かな以外の文字はそのまま残す。
 * 長音は伸ばした母音を重ねて書く（「ラーメン」は raamen）。
 * 「ん」の次が母音か y のときは `n'` と書く。「っ」は次の子音を重ねて書く。
 *
 * @param str - 変換する文字列
 * @param options - オプション
 * @param options.system - 書き方。`'hepburn'`（ヘボン式。既定）・`'kunrei'`（訓令式）
 * @returns ローマ字にした文字列
 * @throws {TypeError} `str` が文字列でないとき、`options.system` が `'hepburn'`・`'kunrei'` 以外のとき（`undefined` と `null` は省いたものとして既定になる）
 *
 * @example
 * kanaToRomaji('しんぶん'); // 'shinbun'
 * kanaToRomaji('マッチャ'); // 'matcha'
 * kanaToRomaji('きんえん'); // "kin'en"
 * kanaToRomaji('ラーメン'); // 'raamen'
 * kanaToRomaji('ふじさん', { system: 'kunrei' }); // 'huzisan'
 */
export function kanaToRomaji(str: string, options?: KanaToRomajiOptions): string {
  assertString(str);
  const system = options?.system ?? 'hepburn';
  if (system !== 'hepburn' && system !== 'kunrei') {
    throw new TypeError('moji-toolkit: system must be "hepburn" or "kunrei".');
  }
  const kunrei = system === 'kunrei' ? 1 : 0;
  const len = str.length;
  // 出力は 1 単位あたり最大 4 字（単独の「っ」の xtsu）。多くはそれより短いので、足りなくなったら広げる
  let out = new Uint16Array(len * 2 + 8);
  let n = 0;
  // 直前に変換して書いたローマ字の最後の文字。かなでない文字を写した後は 0
  let last = 0;
  let i = 0;
  while (i < len) {
    if (n + 4 > out.length) {
      const wider = new Uint16Array(out.length * 2);
      wider.set(out);
      out = wider;
    }
    const c = str.charCodeAt(i);
    const h = fold(c);
    const unit = readUnit(str, i, kunrei);
    if (unit !== 0) {
      let r = unit >>> 2;
      if (h === 0x3063) {
        // 「っ」: 次の組が子音で始まるなら重ねる。母音・n・かな以外が続くときは単独の形
        const following = readUnit(str, i + 1, kunrei) >>> 2;
        const first = following & 0x7f;
        // a i u e o n m 以外の小文字が子音。x は「っ」や小さいかなで、m は mm を「ん」+ m と読むので、重ねると読み戻せないため除く
        if (
          first >= 0x61 &&
          first <= 0x7a &&
          !isVowel(first) &&
          first !== 0x6e &&
          first !== 0x6d &&
          first !== 0x78
        ) {
          // ヘボン式の ch は t を重ねる（matcha）
          last =
            kunrei === 0 && first === 0x63 && ((following >>> 7) & 0x7f) === 0x68 ? 0x74 : first;
          out[n++] = last;
          i += 1;
          continue;
        }
      }
      while (r !== 0) {
        last = r & 0x7f;
        out[n++] = last;
        r >>>= 7;
      }
      i += unit & 3;
      continue;
    }
    if (h === 0x3093) {
      // 「ん」: 次が母音・y・ん のときは区切りの ' を付ける
      let apostrophe = false;
      if (i + 1 < len) {
        if (fold(str.charCodeAt(i + 1)) === 0x3093) {
          apostrophe = true;
        } else {
          const first = (readUnit(str, i + 1, kunrei) >>> 2) & 0x7f;
          apostrophe = isVowel(first) || first === 0x79;
        }
      }
      out[n++] = 0x6e;
      if (apostrophe) out[n++] = 0x27;
      last = apostrophe ? 0x27 : 0x6e;
      i += 1;
      continue;
    }
    if (c === 0x30fc) {
      // 「ー」: 直前に変換して書いたローマ字が母音で終わるなら重ねる
      if (!isVowel(last)) last = 0x2d;
      out[n++] = last;
      i += 1;
      continue;
    }
    // かなでない文字は、続く間をまとめて写す
    const end = n + (len - i);
    if (end > out.length) {
      const wider = new Uint16Array(end + len);
      wider.set(out.subarray(0, n));
      out = wider;
    }
    out[n++] = c;
    i += 1;
    while (i < len) {
      const d = str.charCodeAt(i);
      if (!isPlain(d)) break;
      out[n++] = d;
      i += 1;
    }
    last = 0;
  }
  return convertedToString(str, out, n);
}
