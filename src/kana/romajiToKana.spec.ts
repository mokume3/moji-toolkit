// cspell:disable -- ローマ字の例は辞書にない綴りばかりなので、このファイルは綴りを検査しない
import { expect, test } from 'vitest';
import { forEachRomaji, IME_KANA, IME_KEYS } from '../_internal/romaji';
import { kanaToRomaji } from './kanaToRomaji';
import { romajiToKana } from './romajiToKana';

test.each([
  ['konnichiha', 'こんにちは'],
  ['shimbun', 'しんぶん'],
  ['huzisan', 'ふじさん'],
])('romajiToKana は %s を %s にする', (input, expected) => {
  expect(romajiToKana(input)).toBe(expected);
});

test.each([
  ['shi', 'し'],
  ['si', 'し'],
  ['chi', 'ち'],
  ['ti', 'ち'],
  ['tsu', 'つ'],
  ['tu', 'つ'],
  ['fu', 'ふ'],
  ['hu', 'ふ'],
  ['ji', 'じ'],
  ['zi', 'じ'],
  ['sha', 'しゃ'],
  ['sya', 'しゃ'],
  ['cha', 'ちゃ'],
  ['tya', 'ちゃ'],
  ['ja', 'じゃ'],
  ['zya', 'じゃ'],
  ['jya', 'じゃ'],
  ['di', 'ぢ'],
  ['du', 'づ'],
  ['dya', 'ぢゃ'],
  ['wo', 'を'],
  ['tyu', 'ちゅ'],
])('romajiToKana は書き方を問わず %s を %s と読む', (input, expected) => {
  expect(romajiToKana(input)).toBe(expected);
});

test.each([
  ['fa', 'ふぁ'],
  ['vu', 'ゔ'],
  ['thi', 'てぃ'],
  ['dhi', 'でぃ'],
  ['twu', 'とぅ'],
  ['she', 'しぇ'],
  ['je', 'じぇ'],
  ['che', 'ちぇ'],
  ['tsa', 'つぁ'],
  ['ye', 'いぇ'],
  ['wi', 'うぃ'],
])('romajiToKana は外来語の音 %s を %s と読む', (input, expected) => {
  expect(romajiToKana(input)).toBe(expected);
});

test.each([
  ['xa', 'ぁ'],
  ['la', 'ぁ'],
  ['xya', 'ゃ'],
  ['lyo', 'ょ'],
  ['xwa', 'ゎ'],
  ['xtu', 'っ'],
  ['xtsu', 'っ'],
  ['ltu', 'っ'],
])('romajiToKana は小さいかな %s を %s と読む', (input, expected) => {
  expect(romajiToKana(input)).toBe(expected);
});

test.each([
  ['kan', 'かん'],
  ["kin'en", 'きんえん'],
  ['kinen', 'きねん'],
  ['konna', 'こんな'],
  ['konnnichiha', 'こんにちは'],
  ["n'n", 'んん'],
  ['nn', 'ん'],
  ['shinbun', 'しんぶん'],
  ['homma', 'ほんま'],
  ['sanpo', 'さんぽ'],
  ['sampo', 'さんぽ'],
  ['n', 'ん'],
  ['nya', 'にゃ'],
])('romajiToKana は n・m の %s を %s と読む', (input, expected) => {
  expect(romajiToKana(input)).toBe(expected);
});

test.each([
  ['kitte', 'きって'],
  ['matcha', 'まっちゃ'],
  ['mittsu', 'みっつ'],
  ['zasshi', 'ざっし'],
  ['mattya', 'まっちゃ'],
  ['ra-men', 'らーめん'],
])('romajiToKana は促音と長音の %s を %s と読む', (input, expected) => {
  expect(romajiToKana(input)).toBe(expected);
});

test.each([
  ['KONNICHIHA', 'こんにちは'],
  ['Shimbun', 'しんぶん'],
  ['Q', 'Q'],
  ['kQ', 'kQ'],
])('romajiToKana は大文字の %s を %s と読む', (input, expected) => {
  expect(romajiToKana(input)).toBe(expected);
});

test.each([
  ['q', 'q'],
  ['東京 tokyo 2024', '東京 ときょ 2024'],
  ['ｋａ', 'ｋａ'],
  ['🍣ka', '🍣か'],
  ['\ud800ka', '\ud800か'],
  ['', ''],
])('romajiToKana は読めない %j をそのまま残して %j にする', (input, expected) => {
  expect(romajiToKana(input)).toBe(expected);
});

test.each([
  ['2024-11-30', '2024-11-30'],
  ['03-1234-5678', '03-1234-5678'],
  ['-', '-'],
  ['-a', '-あ'],
  ['q-', 'q-'],
  ['ka -', 'か -'],
  ['n-', 'んー'],
  ['a--', 'あーー'],
])('romajiToKana は %j の「-」を読んで %j にする', (input, expected) => {
  expect(romajiToKana(input)).toBe(expected);
});

test.each([
  ['dyu', 'ぢゅ'],
  ['dyo', 'ぢょ'],
  ['dwu', 'どぅ'],
  ['jyu', 'じゅ'],
  ['jyo', 'じょ'],
  ['li', 'ぃ'],
  ['lu', 'ぅ'],
  ['le', 'ぇ'],
  ['lo', 'ぉ'],
  ['lya', 'ゃ'],
  ['lyu', 'ゅ'],
  ['lwa', 'ゎ'],
  ['ltsu', 'っ'],
])('romajiToKana は IME の打ち方 %s を %s と読む', (input, expected) => {
  expect(romajiToKana(input)).toBe(expected);
});

test('romajiToKana は文字列でない引数に TypeError を投げる', () => {
  expect(() => romajiToKana(1 as never)).toThrow(TypeError);
  expect(() => romajiToKana(null as never)).toThrow(TypeError);
});

test('romajiToKana は 20 万文字の入力を速く変える', () => {
  const start = performance.now();
  const result = romajiToKana('konnnichiha-'.repeat(20000));
  expect(performance.now() - start).toBeLessThan(2000);
  expect(result.length).toBe(6 * 20000);
  expect(result.startsWith('こんにちはー')).toBe(true);
});

const S = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわ'
  .split('')
  .concat('がぎぐげござじずぜぞだでどばびぶべぼぱぴぷぺぽゔん'.split(''))
  .concat([
    'きゃ',
    'きゅ',
    'きょ',
    'ぎゃ',
    'ぎゅ',
    'ぎょ',
    'しゃ',
    'しゅ',
    'しょ',
    'じゃ',
    'じゅ',
    'じょ',
  ])
  .concat([
    'ちゃ',
    'ちゅ',
    'ちょ',
    'にゃ',
    'にゅ',
    'にょ',
    'ひゃ',
    'ひゅ',
    'ひょ',
    'びゃ',
    'びゅ',
    'びょ',
  ])
  .concat(['ぴゃ', 'ぴゅ', 'ぴょ', 'みゃ', 'みゅ', 'みょ', 'りゃ', 'りゅ', 'りょ', 'っ']);
const T = ['ん', 'っ', 'あ', 'な', 'にゃ', 'や', 'ち', 'つ', 'し'];

test('romajiToKana は kanaToRomaji の出力を読み戻せる', () => {
  const inputs: string[] = [];
  for (const a of S) {
    for (const b of S) {
      inputs.push(a + b);
    }
  }
  for (const a of T) {
    for (const b of T) {
      for (const c of T) inputs.push(a + b + c);
    }
  }
  const wrong: { s: string; system: string; romaji: string; back: string }[] = [];
  for (const system of ['hepburn', 'kunrei'] as const) {
    for (const s of inputs) {
      const romaji = kanaToRomaji(s, { system });
      const back = romajiToKana(romaji);
      if (back !== s) wrong.push({ s, system, romaji, back });
    }
  }
  expect(inputs.length).toBe(S.length ** 2 + T.length ** 3);
  expect(wrong).toEqual([]);
});

test('romajiToKana は長い入力でも、短く切って変えたものをつないだ結果と一致する', () => {
  // 区切りの前後で読みが変わらないよう、区切りの前を空白にする
  const parts = ['kyakkya🍣n\ud800a-ramen ', 'XTSU shimbun ltsu ', "nn\udfffn'a vyu ", 'q tch ~ '];
  let long = '';
  let expected = '';
  for (let k = 0; k < 600; k++) {
    const part = parts[k % parts.length];
    long += part;
    expected += romajiToKana(part);
  }
  expect(romajiToKana(long)).toBe(expected);
});

test('romajiToKana の表は、どの組でもかなの単位数がローマ字の字数を超えない', () => {
  // 出力を入力と同じ長さの Uint16Array に書く前提。崩れると、範囲外の書き込みが捨てられて末尾が欠ける
  const longer: string[] = [];
  forEachRomaji((kana, hepburn, kunrei) => {
    if (kana.length > hepburn.length) longer.push(kana + hepburn);
    if (kana.length > kunrei.length) longer.push(kana + kunrei);
  });
  for (let i = 0; i < IME_KEYS.length; i++) {
    if (IME_KANA[i].length > IME_KEYS[i].length) longer.push(IME_KANA[i] + IME_KEYS[i]);
  }
  expect(IME_KANA.length).toBe(IME_KEYS.length);
  expect(longer).toEqual([]);
});
