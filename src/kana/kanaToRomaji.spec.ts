// cspell:disable -- ローマ字の例は辞書にない綴りばかりなので、このファイルは綴りを検査しない
import { expect, test } from 'vitest';
import { forEachRomaji, PAIR_SECONDS } from '../_internal/romaji';
import { kanaToRomaji } from './kanaToRomaji';

test.each([
  ['しんぶん', 'shinbun'],
  ['マッチャ', 'matcha'],
  ['きんえん', "kin'en"],
  ['ラーメン', 'raamen'],
  ['とうきょう', 'toukyou'],
  ['しゃしゅしょ', 'shashusho'],
  ['ちゃちゅちょ', 'chachucho'],
  ['つ', 'tsu'],
  ['ふ', 'fu'],
  ['じゃじゅじょ', 'jajujo'],
  ['ぢ', 'ji'],
  ['づ', 'zu'],
  ['を', 'o'],
  ['きゃぎゃぴょ', 'kyagyapyo'],
  ['ゔ', 'vu'],
  ['ヴ', 'vu'],
  ['ヷヸヹヺ', 'vavivevo'],
  ['ゐゑ', 'ie'],
  ['ヵヶ', 'kake'],
  ['ファフィフェフォ', 'fafifefo'],
  ['ティディ', 'tidi'],
  ['トゥドゥ', 'tudu'],
  ['ウィウェウォ', 'wiwewo'],
  ['シェジェチェ', 'shejeche'],
  ['ツァ', 'tsa'],
  ['イェ', 'ye'],
  ['デュ', 'dyu'],
  ['ぁ', 'xa'],
  ['ゃ', 'xya'],
  ['ゎ', 'xwa'],
  ['ほんや', "hon'ya"],
  ['こんな', 'konna'],
  ['んん', "n'n"],
  ['かん', 'kan'],
  ['ぐんま', 'gunma'],
  ['きって', 'kitte'],
  ['みっつ', 'mittsu'],
  ['ざっし', 'zasshi'],
  ['っ', 'xtsu'],
  ['あっ', 'axtsu'],
  ['っあ', 'xtsua'],
  ['っな', 'xtsuna'],
  ['っA', 'xtsuA'],
  ['いっぱい', 'ippai'],
  ['ー', '-'],
  ['ンー', 'n-'],
  ['コーヒー', 'koohii'],
  ['東京タワー', '東京tawaa'],
  ['ABC あ 123', 'ABC a 123'],
  ['ｶﾅ', 'ｶﾅ'],
  ['🍣か', '🍣ka'],
  ['\ud800か', '\ud800ka'],
  ['カタカナ', 'katakana'],
  ['かたかな', 'katakana'],
])('kanaToRomaji は %j を %j にする', (input, expected) => {
  expect(kanaToRomaji(input)).toBe(expected);
});

test.each([
  ['っっか', 'xtsukka'],
  ['っま', 'xtsuma'],
  ['っみゃ', 'xtsumya'],
  ['っっ', 'xtsuxtsu'],
  ['っぁ', 'xtsuxa'],
  ['aー', 'a-'],
  ['あaー', 'aa-'],
  ['かー', 'kaa'],
  ['東ー', '東-'],
])('kanaToRomaji は %j を %j にする（促音と長音の境目）', (input, expected) => {
  expect(kanaToRomaji(input)).toBe(expected);
});

test('kanaToRomaji は訓令式でも「っっ」を単独の形で書く', () => {
  expect(kanaToRomaji('っっか', { system: 'kunrei' })).toBe('xtukka');
  expect(kanaToRomaji('っま', { system: 'kunrei' })).toBe('xtuma');
});

test('kanaToRomaji は「ー」の多い長い入力を速く変える', () => {
  const out = kanaToRomaji('あかーきゃ'.repeat(40000));
  expect(out.length).toBe(40000 * 'akaakya'.length);
  expect(out.slice(0, 7)).toBe('akaakya');
}, 2000);

test.each([
  ['ふじさん', 'huzisan'],
  ['しゃしゅしょ', 'syasyusyo'],
  ['ちゃちゅちょ', 'tyatyutyo'],
  ['つ', 'tu'],
  ['じゃ', 'zya'],
  ['ぢ', 'zi'],
  ['まっちゃ', 'mattya'],
  ['みっつ', 'mittu'],
  ['っ', 'xtu'],
  ['ファ', 'fa'],
])('kanaToRomaji は訓令式で %j を %j にする', (input, expected) => {
  expect(kanaToRomaji(input, { system: 'kunrei' })).toBe(expected);
});

test('kanaToRomaji はオプションの system が空なら省略時と同じ', () => {
  expect(kanaToRomaji('ふ', {})).toBe('fu');
  expect(kanaToRomaji('ふ', { system: undefined })).toBe('fu');
  expect(kanaToRomaji('ふ', { system: null as never })).toBe('fu');
  expect(kanaToRomaji('ふ', { system: 'hepburn' })).toBe('fu');
});

test('kanaToRomaji は不正な入力で TypeError', () => {
  expect(() => kanaToRomaji(1 as never)).toThrow(TypeError);
  expect(() => kanaToRomaji(null as never)).toThrow(TypeError);
  expect(() => kanaToRomaji('あ', { system: 'passport' as never })).toThrow(TypeError);
  expect(() => kanaToRomaji('あ', { system: 'passport' as never })).toThrow(/^moji-toolkit: /);
});

test('kanaToRomaji は長い入力でも、短く切って変えたものをつないだ結果と一致する', () => {
  // 「っ」「ん」「ー」が区切りの前後で読みを変えないよう、区切りの前を「。」にする
  const parts = [
    'きゃっきゃ🍣ん\ud800あーラーメン。',
    'ヷヸヹヺっっ漢字ABCしんぶん。',
    'っ。',
    'ゔぁゔゅ\udfffきんえん。',
  ];
  for (const system of ['hepburn', 'kunrei'] as const) {
    let long = '';
    let expected = '';
    for (let k = 0; k < 600; k++) {
      const part = parts[k % parts.length];
      long += part;
      expected += kanaToRomaji(part, { system });
    }
    expect(kanaToRomaji(long, { system })).toBe(expected);
  }
});

test('kanaToRomaji は「っ」だけの長い入力で出力の確保を広げる', () => {
  expect(kanaToRomaji('っ'.repeat(5000))).toBe('xtsu'.repeat(5000));
  expect(kanaToRomaji('ん'.repeat(3000) + 'あ')).toBe("n'".repeat(3000) + 'a');
});

test('kanaToRomaji は「っ」で出力が伸びた後に、かなでない文字が長く続いても確保を広げて写す', () => {
  // 「っ」60 個で 240 字書いた後、残りの 100 字が初めの確保（(60 + 100) * 2 + 8 = 328）に収まらない
  expect(kanaToRomaji('っ'.repeat(60) + 'A'.repeat(100))).toBe('xtsu'.repeat(60) + 'A'.repeat(100));
});

test('kanaToRomaji の引き表は、組の 2 文字目が PAIR_SECONDS 種類以内に収まる', () => {
  // 超えると、組の表の位置が次のかなの組と重なり、別の組のローマ字を黙って上書きする
  const seconds = new Set<string>();
  forEachRomaji((kana) => {
    if (kana.length === 2) seconds.add(kana.charAt(1));
  });
  expect(seconds.size).toBeLessThanOrEqual(PAIR_SECONDS);
});
