import { vi } from 'vitest';
import { E, allBmpString, randomByteArrays, type OracleTo } from './oracle';

export const fallbacks = [undefined, 'html-entity', 'html-entity-hex', 'ignore'] as const;

/** `fallback: 'error'` で encoding.js が投げるエラーのメッセージ */
export function oracleErrorMessage(s: string, to: OracleTo): string {
  try {
    E.convert(s, { to, from: 'UNICODE', fallback: 'error' });
  } catch (e) {
    return (e as Error).message;
  }
  throw new Error('encoding.js が投げなかった');
}

/** 1 回ならしてから 5 回測った最小時間（ミリ秒）。処理時間が線形かを見る検査に使う */
export function bestTime(f: () => void): number {
  f();
  let min = Infinity;
  for (let k = 0; k < 5; k++) {
    const a = performance.now();
    f();
    min = Math.min(min, performance.now() - a);
  }
  return min;
}

/** 全 BMP から、ひらがな・カタカナ・漢字・（任意で半角カナ）・ASCII だけを残した長い文字列（復号の長い入力の検査用） */
export function longKanaString(withHankakuKana: boolean): string {
  return allBmpString().replace(withHankakuKana ? /[^ぁ-ヶ一-鿿｡-ﾟ -~]/g : /[^ぁ-ヶ一-鿿 -~]/g, '');
}

/** UTF-8 / UTF-16 の復号の検査用（ランダム入力と途中切れ） */
export function unicodeDecodeInputs(): Uint8Array[] {
  return [
    ...randomByteArrays(2, 3000, 48, [0xc2, 0xe3, 0xf0, 0x80, 0xbf, 0xfe, 0xff, 0x00]),
    new Uint8Array([0xe3, 0x81]),
    new Uint8Array([0xf0, 0x9f, 0x8d]),
    new Uint8Array([0xfe, 0xff, 0x30]),
    new Uint8Array([0xff, 0xfe, 0x30]),
    new Uint8Array([0x30]),
    new Uint8Array([0x00]),
    new Uint8Array(),
  ];
}

/** 大きな入力（チャンク境界を超える長さ） */
export function largeUnicodeString(): string {
  return allBmpString() + '🍣'.repeat(5000);
}

/** UTF-16 のエンコードオプションの検査用 */
export const utf16Options = [
  undefined,
  { bom: true },
  { bom: 'LE' },
  { bom: 'BE' },
  { bom: 'le' },
  { bom: '' },
  { bom: false },
] as const;

/** モジュールを読み直す準備をして、TextDecoder を作ろうとすると投げるものに差し替える（表の遅延生成の検査用） */
export function stubTextDecoderToThrow(): void {
  vi.resetModules();
  vi.stubGlobal(
    'TextDecoder',
    class {
      constructor() {
        throw new Error('TextDecoder must not be constructed');
      }
    },
  );
}
