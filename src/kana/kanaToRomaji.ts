import { assertString } from '../_internal/bytes';
import { ROMAJI_TABLE } from '../_internal/romaji';
import type { KanaToRomajiOptions } from '../types';

// かな（1 文字か 2 文字）-> [ヘボン式, 訓令式]。最初に呼ばれたときに作る
let table: Map<string, readonly [string, string]> | undefined;

function buildTable(): Map<string, readonly [string, string]> {
  const map = new Map<string, readonly [string, string]>();
  for (let i = 0; i < ROMAJI_TABLE.length; i += 3) {
    map.set(ROMAJI_TABLE[i], [ROMAJI_TABLE[i + 1], ROMAJI_TABLE[i + 2]]);
  }
  return map;
}

/** カタカナ（U+30A1〜U+30F6）をひらがなの符号にする。ほかはそのまま */
function fold(c: number): number {
  return c >= 0x30a1 && c <= 0x30f6 ? c - 0x60 : c;
}

const VA_VI_VE_VO = ['va', 'vi', 've', 'vo'];

/**
 * `str` の `i` からかなの組を 1 つ読み、そのローマ字を `res[0]` に入れて読んだ単位数を返す。
 * 表にないもの（「ん」「ー」・かな以外）は 0 を返す。
 */
function readUnit(str: string, i: number, kunrei: number, res: string[]): number {
  const c = str.charCodeAt(i);
  if (c >= 0x30f7 && c <= 0x30fa) {
    res[0] = VA_VI_VE_VO[c - 0x30f7];
    return 1;
  }
  const h = fold(c);
  if (h < 0x3041 || h > 0x3096) return 0;
  const t = (table ??= buildTable());
  if (i + 1 < str.length) {
    const pair = t.get(String.fromCharCode(h, fold(str.charCodeAt(i + 1))));
    if (pair !== undefined) {
      res[0] = pair[kunrei];
      return 2;
    }
  }
  const single = t.get(String.fromCharCode(h));
  if (single === undefined) return 0;
  res[0] = single[kunrei];
  return 1;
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
  const cur = [''];
  const next = [''];
  let out = '';
  // 直前に変換して書いたローマ字の最後の文字。かなでない文字を写した後は ''。
  // 「ー」のたびに out を読み戻すと連結の中身を平らにし直すので、手元に持つ
  let last = '';
  let i = 0;
  while (i < len) {
    const c = str.charCodeAt(i);
    const h = fold(c);
    const n = readUnit(str, i, kunrei, cur);
    if (n > 0) {
      const r = cur[0];
      if (h === 0x3063) {
        // 「っ」: 次の組が子音で始まるなら重ねる。母音・n・かな以外が続くときは単独の形
        const m = readUnit(str, i + 1, kunrei, next);
        if (m > 0) {
          const head = next[0].charAt(0);
          const first = next[0].charCodeAt(0);
          // a i u e o n m 以外の小文字が子音。x は「っ」や小さいかなで、m は mm を「ん」+ m と読むので、重ねると読み戻せないため除く
          if ('aiueonmx'.indexOf(head) < 0 && first >= 0x61 && first <= 0x7a) {
            // ヘボン式の ch は t を重ねる（matcha）
            last = kunrei === 0 && next[0].startsWith('ch') ? 't' : head;
            out += last;
            i += 1;
            continue;
          }
        }
      }
      out += r;
      last = r.charAt(r.length - 1);
      i += n;
      continue;
    }
    if (h === 0x3093) {
      // 「ん」: 次が母音・y・ん のときは区切りの ' を付ける
      let apostrophe = false;
      if (i + 1 < len) {
        if (fold(str.charCodeAt(i + 1)) === 0x3093) {
          apostrophe = true;
        } else if (readUnit(str, i + 1, kunrei, next) > 0) {
          apostrophe = 'aiueoy'.indexOf(next[0].charAt(0)) >= 0;
        }
      }
      out += apostrophe ? "n'" : 'n';
      last = apostrophe ? "'" : 'n';
      i += 1;
      continue;
    }
    if (c === 0x30fc) {
      // 「ー」: 直前に変換して書いたローマ字が母音で終わるなら重ねる
      if (last !== '' && 'aiueo'.indexOf(last) >= 0) {
        out += last;
      } else {
        out += '-';
        last = '-';
      }
      i += 1;
      continue;
    }
    out += str.charAt(i);
    last = '';
    i += 1;
  }
  return out;
}
