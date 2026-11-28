import { E, oracleEncode, randomByteArrays } from './oracle';

const pool = [0x1b, 0x24, 0x42, 0x28, 0x8e, 0x8f, 0xa4, 0x82, 0xe3, 0xfe, 0xff, 0x00, 0x0d];

/** 判定関数の照合に使う入力（乱数・空・各文字コードの実データ） */
export const detectInputs: Uint8Array[] = [
  ...randomByteArrays(3, 5000, 64, pool),
  new Uint8Array(),
  oracleEncode('日本語テキスト', 'SJIS'),
  oracleEncode('日本語', 'EUCJP'),
  oracleEncode('日本語', 'JIS'),
  oracleEncode('日本語', 'UTF8'),
  oracleEncode('日本語', 'UTF16', { bom: true }),
];

/** encoding.js の detect が、指定した 1 つの文字コードだけを候補にしたときの判定結果 */
export function oracleIs(bytes: Uint8Array, name: string): boolean {
  return E.detect(Array.from(bytes), [name]) === name;
}

/** encoding.js の detect（候補指定なしなら既定順）。UNICODE は moji-toolkit にないので false に寄せる */
export function oracleDetect(bytes: Uint8Array, candidates?: readonly string[]) {
  const r = E.detect(Array.from(bytes), candidates ? [...candidates] : undefined);
  return candidates === undefined && r === 'UNICODE' ? false : r;
}
