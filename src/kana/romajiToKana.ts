import { assertString } from '../_internal/bytes';
import { ROMAJI_TABLE } from '../_internal/romaji';

// 小文字のローマ字 -> ひらがな。最初に呼ばれたときに作る
let table: Map<string, string> | undefined;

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

function buildTable(): Map<string, string> {
  const map = new Map<string, string>();
  // ヘボン式と訓令式で同じ綴りが別のかなに当たるときは、先に出てくる側（「ゕ」の ka より「か」）を残す
  for (let i = 0; i < ROMAJI_TABLE.length; i += 3) {
    for (let j = 1; j <= 2; j++) {
      if (!map.has(ROMAJI_TABLE[i + j])) map.set(ROMAJI_TABLE[i + j], ROMAJI_TABLE[i]);
    }
  }
  for (let i = 0; i < IME_KEYS.length; i++) {
    map.set(IME_KEYS[i], IME_KANA[i]);
  }
  return map;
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
  const t = (table ??= buildTable());
  const len = str.length;
  let out = '';
  let i = 0;
  // 直前の出力が、英字から読んだかなか、そこから続く「ー」か。「-」を「ー」にしてよいかの判定に使う
  let afterKana = false;
  while (i < len) {
    const raw = str.charCodeAt(i);
    const c = lower(raw);
    if (!isLetter(c)) {
      if (raw === 0x2d && afterKana) {
        out += 'ー';
      } else {
        out += str.charAt(i);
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
        const key = String.fromCharCode(c, c1);
        let kana = t.get(key);
        let used = 2;
        if (kana === undefined && i + 2 < len) {
          kana = t.get(key + String.fromCharCode(lower(str.charCodeAt(i + 2))));
          used = 3;
        }
        if (kana !== undefined) {
          out += kana;
          i += used;
          continue;
        }
        out += 'ん';
        i += 1;
        continue;
      }
      if (c1 === 0x27) {
        out += 'ん';
        i += 2;
        continue;
      }
      if (c1 === 0x6e) {
        // nn: 次が母音か y なら最初の n だけ（konna）、そうでなければ nn で「ん」（konnnichiha・kan）
        const c2 = i + 2 < len ? lower(str.charCodeAt(i + 2)) : 0;
        if (isVowel(c2) || c2 === 0x79) {
          out += 'ん';
          i += 1;
        } else {
          out += 'ん';
          i += 2;
        }
        continue;
      }
      out += 'ん';
      i += 1;
      continue;
    }
    if (c === 0x6d && (c1 === 0x62 || c1 === 0x6d || c1 === 0x70)) {
      out += 'ん';
      i += 1;
      continue;
    }
    if (c1 === c && !isVowel(c)) {
      out += 'っ';
      i += 1;
      continue;
    }
    if (c === 0x74 && c1 === 0x63 && i + 2 < len && lower(str.charCodeAt(i + 2)) === 0x68) {
      out += 'っ';
      i += 1;
      continue;
    }
    // 長い組から当てる。英字が続く間だけ集める
    let key = String.fromCharCode(c);
    let end = 1;
    while (end < MAX_KEY && i + end < len) {
      const d = lower(str.charCodeAt(i + end));
      if (!isLetter(d)) break;
      key += String.fromCharCode(d);
      end += 1;
    }
    let matched = false;
    for (let n = end; n >= 1; n--) {
      const kana = t.get(n === end ? key : key.slice(0, n));
      if (kana !== undefined) {
        out += kana;
        i += n;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out += str.charAt(i);
      afterKana = false;
      i += 1;
    }
  }
  return out;
}
