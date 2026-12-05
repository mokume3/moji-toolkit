/**
 * かなとローマ字の組の表。組を空白で区切り、各組は「かな」「ヘボン式」の順に続けて書く。
 * 訓令式がヘボン式と違う組だけ、`/` の後に訓令式を書く（`しshi/si`）。
 * かなはひらがなで 1 文字か 2 文字（拗音・外来語の音）。「ん」と「ー」は文脈で決まるので入れない。
 * カタカナだけにある「ヷヸヹヺ」はひらがなにないので、`kanaToRomaji` の中で扱う。
 * 9 割近くの組はヘボン式と訓令式が同じなので、3 つ組の配列で持つより小さくなる
 */
const ROMAJI_TABLE =
  // 五十音
  'あa いi うu えe おo かka きki くku けke こko さsa しshi/si すsu せse そso たta ちchi/ti つtsu/tu てte とto なna にni ぬnu ねne のno はha ひhi ふfu/hu へhe ほho まma みmi むmu めme もmo やya ゆyu よyo らra りri るru れre ろro わwa ゐi ゑe をo ' +
  // 濁音・半濁音
  'がga ぎgi ぐgu げge ごgo ざza じji/zi ずzu ぜze ぞzo だda ぢji/zi づzu でde どdo ばba びbi ぶbu べbe ぼbo ぱpa ぴpi ぷpu ぺpe ぽpo ゔvu ' +
  // 拗音
  'きゃkya きゅkyu きょkyo ぎゃgya ぎゅgyu ぎょgyo しゃsha/sya しゅshu/syu しょsho/syo じゃja/zya じゅju/zyu じょjo/zyo ぢゃja/zya ぢゅju/zyu ぢょjo/zyo ちゃcha/tya ちゅchu/tyu ちょcho/tyo にゃnya にゅnyu にょnyo ひゃhya ひゅhyu ひょhyo びゃbya びゅbyu びょbyo ぴゃpya ぴゅpyu ぴょpyo みゃmya みゅmyu みょmyo りゃrya りゅryu りょryo ' +
  // 外来語の音
  'ふぁfa ふぃfi ふぇfe ふぉfo ふゅfyu ゔぁva ゔぃvi ゔぇve ゔぉvo ゔゅvyu うぃwi うぇwe うぉwo いぇye しぇshe じぇje ちぇche つぁtsa つぃtsi つぇtse つぉtso てぃti でぃdi てゅtyu でゅdyu とぅtu どぅdu ' +
  // 組にならない小さいかな
  'ぁxa ぃxi ぅxu ぇxe ぉxo ゃxya ゅxyu ょxyo ゎxwa ゕka ゖke ' +
  // 単独の「っ」
  'っxtsu/xtu';

/**
 * 組の 2 文字目になる小さいかなの数（ぁぃぅぇぉゃゅょ）。`kanaToRomaji` の組の表はこの数で区切って並べるので、
 * 2 文字目の種類を増やすときはこの数も増やす（`kanaToRomaji.spec.ts` で確かめる）
 */
export const PAIR_SECONDS = 8;

/** 表の組を順に `fn(かな, ヘボン式, 訓令式)` に渡す */
export function forEachRomaji(fn: (kana: string, hepburn: string, kunrei: string) => void): void {
  const entries = ROMAJI_TABLE.split(' ');
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    // かなは 1 文字か 2 文字で、ローマ字は ASCII
    const k = entry.charCodeAt(1) < 0x80 ? 1 : 2;
    const slash = entry.indexOf('/', k);
    const hepburn = slash < 0 ? entry.slice(k) : entry.slice(k, slash);
    fn(entry.slice(0, k), hepburn, slash < 0 ? hepburn : entry.slice(slash + 1));
  }
}

// IME の打ち方（romajiToKana だけが読む）。表の組と重なるものは、ここで決めた読みにする（設計書 4 章）
export const IME_KEYS = [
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
export const IME_KANA = [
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
