import { assertString, convertedToString } from '../_internal/bytes';
import { forEachRomaji } from '../_internal/romaji';

/**
 * 小文字のローマ字 -> ひらがなの Trie。最初に呼ばれたときに作る。読むたびに文字列を作らずに済む。
 * 節の番号 node の子は `next[node * 32 + (英字 - 0x60)]`（0 は子がない。根は 0 番で、子にはならない）。
 * `kana[node]` は、根からその節までの綴りで読むかな。1 単位目を下位 16 ビット、2 単位目（なければ 0）を
 * 上位 16 ビットに詰めた数で、0 は読めない
 */
interface Trie {
  next: Int16Array;
  kana: Int32Array;
}

let trie: Trie | undefined;

// IME の打ち方。表の組と重なるものは、ここで決めた読みにする（設計書 4 章）
const IME_KEYS = [
  'ti',
  'tyu',
  'di',
  'dyu',
  'tu',
  'du',
  'wo',
  'dya',
  'dyo',
  'jya',
  'jyu',
  'jyo',
  'thi',
  'dhi',
  'twu',
  'dwu',
  'la',
  'li',
  'lu',
  'le',
  'lo',
  'lya',
  'lyu',
  'lyo',
  'lwa',
  'ltu',
  'ltsu',
  'xtu',
];
const IME_KANA = [
  'ち',
  'ちゅ',
  'ぢ',
  'ぢゅ',
  'つ',
  'づ',
  'を',
  'ぢゃ',
  'ぢょ',
  'じゃ',
  'じゅ',
  'じょ',
  'てぃ',
  'でぃ',
  'とぅ',
  'どぅ',
  'ぁ',
  'ぃ',
  'ぅ',
  'ぇ',
  'ぉ',
  'ゃ',
  'ゅ',
  'ょ',
  'ゎ',
  'っ',
  'っ',
  'っ',
];

// 表のローマ字の最長（xtsu・ltsu）
const MAX_KEY = 4;

/** かな（1 単位か 2 単位）を、Trie に入れる数にする */
function valueOf(kana: string): number {
  return kana.charCodeAt(0) | (kana.length > 1 ? kana.charCodeAt(1) << 16 : 0);
}

function buildTrie(): Trie {
  const keys: string[] = [];
  const values: number[] = [];
  // ヘボン式と訓令式で同じ綴りが別のかなに当たるときは、先に出てくる側（「ゕ」の ka より「か」）を残す
  forEachRomaji((kana, hepburn, kunrei) => {
    keys.push(hepburn, kunrei);
    values.push(valueOf(kana), valueOf(kana));
  });
  // 節の数は、根と綴りの字数の合計を超えない
  let capacity = 1;
  for (let i = 0; i < keys.length; i++) capacity += keys[i].length;
  for (let i = 0; i < IME_KEYS.length; i++) capacity += IME_KEYS[i].length;
  const next = new Int16Array(capacity * 32);
  const kana = new Int32Array(capacity);
  let nodes = 1;
  const insert = (key: string, value: number, overwrite: boolean): void => {
    let node = 0;
    for (let i = 0; i < key.length; i++) {
      const at = node * 32 + (key.charCodeAt(i) - 0x60);
      if (next[at] === 0) next[at] = nodes++;
      node = next[at];
    }
    if (overwrite || kana[node] === 0) kana[node] = value;
  };
  for (let i = 0; i < keys.length; i++) insert(keys[i], values[i], false);
  // IME の打ち方は、表の組と重なっても上書きする
  for (let i = 0; i < IME_KEYS.length; i++) insert(IME_KEYS[i], valueOf(IME_KANA[i]), true);
  return { next: next.slice(0, nodes * 32), kana: kana.slice(0, nodes) };
}

// ん・っ・ー
const N = 0x3093;
const SOKUON = 0x3063;
const CHOON = 0x30fc;

/** 表の値のかなを out の n から書き、書いた後の位置を返す */
function writeKana(out: Uint16Array, n: number, kana: number): number {
  out[n++] = kana & 0xffff;
  if (kana > 0xffff) out[n++] = kana >>> 16;
  return n;
}

/** 英字 A〜Z を小文字にした符号を返す。ほかはそのまま */
function lower(c: number): number {
  return c >= 0x41 && c <= 0x5a ? c + 0x20 : c;
}

function isLetter(c: number): boolean {
  return c >= 0x61 && c <= 0x7a;
}

/** 母音の a・i・u・e・o か */
function isVowel(c: number): boolean {
  return c === 0x61 || c === 0x69 || c === 0x75 || c === 0x65 || c === 0x6f;
}

/**
 * ローマ字をひらがなにする。
 *
 * ヘボン式・訓令式・IME の打ち方（`nn`・`xtu`・`la` など）のどれで書いたものも読む。
 * 英字は大文字と小文字を同じに扱う。読めない英字と、英字でない文字はそのまま残す。
 * 英字から読んだかなの後の `-` は「ー」にする。数字の間などの `-` はそのまま残す。カタカナにしたいときは `toKatakanaCase` を重ねる。
 *
 * @param str - 変換する文字列
 * @returns ひらがなにした文字列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * romajiToKana('konnichiha'); // 'こんにちは'
 * romajiToKana('shimbun'); // 'しんぶん'
 * romajiToKana('huzisan'); // 'ふじさん'
 * romajiToKana('ra-men'); // 'らーめん'
 * romajiToKana('2024-11-30'); // '2024-11-30'
 */
export function romajiToKana(str: string): string {
  assertString(str);
  const { next, kana } = (trie ??= buildTrie());
  const len = str.length;
  // どの組も、かなの単位数は読んだローマ字の字数を超えず、英字でない文字は 1 単位ずつ写すので、len で足りる
  const out = new Uint16Array(len);
  let n = 0;
  let i = 0;
  // 直前の出力が、英字から読んだかなか、そこから続く「ー」か。「-」を「ー」にしてよいかの判定に使う
  let afterKana = false;
  while (i < len) {
    const raw = str.charCodeAt(i);
    const c = lower(raw);
    if (!isLetter(c)) {
      if (raw === 0x2d && afterKana) {
        out[n++] = CHOON;
      } else {
        out[n++] = raw;
        afterKana = false;
      }
      i += 1;
      continue;
    }
    // これ以降の分岐は、かなを出すか、読めない英字を写すかのどちらか（写すときは下で戻す）
    afterKana = true;
    const c1 = i + 1 < len ? lower(str.charCodeAt(i + 1)) : 0;
    if (c === 0x6e) {
      // n: 母音・y が続けば次と合わせて読む。当たらなければ「ん」
      if (isVowel(c1) || c1 === 0x79) {
        // n の節（根の子）から、次の 1 字、さらに次の 1 字と降りる
        const node = next[next[0x6e - 0x60] * 32 + (c1 - 0x60)];
        let value = kana[node];
        let used = 2;
        if (value === 0 && node !== 0 && i + 2 < len) {
          const c2 = lower(str.charCodeAt(i + 2));
          if (isLetter(c2)) {
            value = kana[next[node * 32 + (c2 - 0x60)]];
            used = 3;
          }
        }
        if (value !== 0) {
          n = writeKana(out, n, value);
          i += used;
          continue;
        }
        out[n++] = N;
        i += 1;
        continue;
      }
      if (c1 === 0x27) {
        out[n++] = N;
        i += 2;
        continue;
      }
      if (c1 === 0x6e) {
        // nn: 次が母音か y なら最初の n だけ（konna）、そうでなければ nn で「ん」（konnnichiha・kan）
        const c2 = i + 2 < len ? lower(str.charCodeAt(i + 2)) : 0;
        out[n++] = N;
        i += isVowel(c2) || c2 === 0x79 ? 1 : 2;
        continue;
      }
      out[n++] = N;
      i += 1;
      continue;
    }
    if (c === 0x6d && (c1 === 0x62 || c1 === 0x6d || c1 === 0x70)) {
      out[n++] = N;
      i += 1;
      continue;
    }
    if (c1 === c && !isVowel(c)) {
      out[n++] = SOKUON;
      i += 1;
      continue;
    }
    if (c === 0x74 && c1 === 0x63 && i + 2 < len && lower(str.charCodeAt(i + 2)) === 0x68) {
      out[n++] = SOKUON;
      i += 1;
      continue;
    }
    // 英字が続く間だけ Trie を降り、読めた中で最も長い組を当てる
    let node = next[c - 0x60];
    let value = kana[node];
    let used = 1;
    for (let m = 1; node !== 0 && m < MAX_KEY && i + m < len; m++) {
      const d = lower(str.charCodeAt(i + m));
      if (!isLetter(d)) break;
      node = next[node * 32 + (d - 0x60)];
      if (kana[node] !== 0) {
        value = kana[node];
        used = m + 1;
      }
    }
    if (value !== 0) {
      n = writeKana(out, n, value);
      i += used;
    } else {
      out[n++] = raw;
      afterKana = false;
      i += 1;
    }
  }
  return convertedToString(str, out, n);
}
