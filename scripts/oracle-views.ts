/**
 * encoding.js（encoding-japanese@2.5.0）から「正解ビュー」を作る。
 * 生成スクリプトとテストで共用する。
 */
import E from 'encoding-japanese';
import {
  eucPointer,
  pointerToEuc,
  pointerToSjis,
  sjisPointer,
} from '../src/_internal/tables/pointer';

export type DecodeView =
  | 'sjisDecode'
  | 'eucjpDecode'
  | 'jisDecode'
  | 'eucjp0212Decode'
  | 'jis0212Decode';
export type EncodeView = 'sjisEncode' | 'eucjpEncode' | 'jisEncode';
export type ViewName = DecodeView | EncodeView;

export const VIEW_NAMES: readonly ViewName[] = [
  'sjisDecode',
  'eucjpDecode',
  'jisDecode',
  'eucjp0212Decode',
  'jis0212Decode',
  'sjisEncode',
  'eucjpEncode',
  'jisEncode',
];

const JIS0208_SIZE = 11280;
const EUC_SIZE = 8836;

/** ポインタに対応するバイト列と、その文字コード名 */
// oxlint-disable-next-line typescript/consistent-return -- switch が DecodeView を網羅していることは tsc が確かめている
function decodeInput(view: DecodeView, p: number): [number[], string] {
  switch (view) {
    case 'sjisDecode':
      return [pointerToSjis(p), 'SJIS'];
    case 'eucjpDecode':
      return [pointerToEuc(p), 'EUCJP'];
    case 'jisDecode': {
      const [b1, b2] = pointerToEuc(p);
      return [[0x1b, 0x24, 0x42, b1 - 0x80, b2 - 0x80, 0x1b, 0x28, 0x42], 'JIS'];
    }
    case 'eucjp0212Decode':
      return [[0x8f, ...pointerToEuc(p)], 'EUCJP'];
    case 'jis0212Decode': {
      const [b1, b2] = pointerToEuc(p);
      return [[0x1b, 0x24, 0x28, 0x44, b1 - 0x80, b2 - 0x80, 0x1b, 0x28, 0x42], 'JIS'];
    }
  }
}

/** 正解のデコードビュー。結果がちょうど 1 単位で '?' でなければその値、他は 0 */
export function oracleDecodeView(view: DecodeView): Uint16Array {
  // EUC-JP / JIS で表せるのは区点 1〜94（8836 ポインタ）だけ
  const size = view === 'sjisDecode' ? JIS0208_SIZE : EUC_SIZE;
  const table = new Uint16Array(size);
  for (let p = 0; p < size; p++) {
    const input = decodeInput(view, p);
    const out = E.convert(input[0], { from: input[1], to: 'UNICODE', type: 'array' });
    if (out.length === 1 && out[0] !== 0x3f) table[p] = out[0];
  }
  return table;
}

/** encoding.js の出力から 2 バイト文字を取り出し、表の値（0 / p + 1 / 0x4000 | (q + 1)）にする */
function encodeValue(view: EncodeView, out: number[]): number {
  if (view === 'sjisEncode') {
    if (out.length !== 2) return 0;
    const lead = out[0];
    if (!((lead >= 0x81 && lead <= 0x9f) || (lead >= 0xe0 && lead <= 0xfc))) return 0;
    const p = sjisPointer(lead, out[1]);
    return p < 0 ? 0 : p + 1;
  }
  if (view === 'eucjpEncode') {
    if (out.length === 2) {
      const p = eucPointer(out[0], out[1]);
      return p < 0 ? 0 : p + 1;
    }
    if (out.length === 3 && out[0] === 0x8f) {
      const q = eucPointer(out[1], out[2]);
      return q < 0 ? 0 : 0x4000 | (q + 1);
    }
    return 0;
  }
  // JIS: ESC $ B b1 b2 … または ESC $ ( D b1 b2 …
  if (out.length >= 5 && out[0] === 0x1b && out[1] === 0x24 && out[2] === 0x42) {
    const p = eucPointer(out[3] + 0x80, out[4] + 0x80);
    return p < 0 ? 0 : p + 1;
  }
  if (out.length >= 6 && out[0] === 0x1b && out[1] === 0x24 && out[2] === 0x28 && out[3] === 0x44) {
    const q = eucPointer(out[4] + 0x80, out[5] + 0x80);
    return q < 0 ? 0 : 0x4000 | (q + 1);
  }
  return 0;
}

const ENCODE_TO: Record<EncodeView, string> = {
  sjisEncode: 'SJIS',
  eucjpEncode: 'EUCJP',
  jisEncode: 'JIS',
};

/** 正解のエンコードビュー。BMP の各単位（サロゲート除く）を 1 つずつ encoding.js で変換する */
export function oracleEncodeView(view: EncodeView): Uint16Array {
  const table = new Uint16Array(65536);
  const to = ENCODE_TO[view];
  for (let cp = 0; cp <= 0xffff; cp++) {
    if (cp >= 0xd800 && cp <= 0xdfff) continue;
    const out = E.convert([cp], { from: 'UNICODE', to, type: 'array' });
    table[cp] = encodeValue(view, out);
  }
  return table;
}

export function oracleView(view: ViewName): Uint16Array {
  return view === 'sjisEncode' || view === 'eucjpEncode' || view === 'jisEncode'
    ? oracleEncodeView(view)
    : oracleDecodeView(view);
}
