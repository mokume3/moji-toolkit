import { assertString } from '../_internal/bytes';

// ASCII の各文字の 16 進の値。16 進の文字でなければ -1。最初に呼ばれたときに作る
let hexTable: Int8Array | undefined;

function buildHexTable(): Int8Array {
  const t = new Int8Array(0x80).fill(-1);
  for (let i = 0; i < 10; i++) t[0x30 + i] = i;
  for (let i = 0; i < 6; i++) {
    t[0x41 + i] = 10 + i;
    t[0x61 + i] = 10 + i;
  }
  return t;
}

/**
 * パーセントエンコードされた文字列をバイト列にする。
 *
 * `%` 以外の文字はコード単位を 256 で割った剰余、不正なエスケープ（NaN）は 0 になる。
 *
 * @param str - パーセントエンコードされた文字列
 * @returns 復号したバイト列
 * @throws {TypeError} `str` が文字列でないとき
 *
 * @example
 * urlDecode('%82%A0A'); // Uint8Array [0x82, 0xa0, 0x41]
 */
export function urlDecode(str: string): Uint8Array {
  assertString(str);
  const t = (hexTable ??= buildHexTable());
  const len = str.length;
  const out = new Uint8Array(len);
  let n = 0;
  let i = 0;
  while (i < len) {
    const c = str.charCodeAt(i++);
    if (c === 0x25) {
      // 範囲外の位置の charCodeAt は NaN なので、比較で外れて -1 になる
      const c1 = str.charCodeAt(i);
      const c2 = str.charCodeAt(i + 1);
      const hi = c1 < 0x80 ? t[c1] : -1;
      const lo = c2 < 0x80 ? t[c2] : -1;
      if (hi >= 0 && lo >= 0) {
        out[n++] = (hi << 4) | lo;
      } else {
        // 2 桁とも 16 進の文字でないときは encoding.js と同じく Number.parseInt に任せる。
        // '4G' は 4、' 4' は前の空白を飛ばして 4、'-1' は -1（書き込むと 255）、読めなければ NaN（0）になる
        out[n++] = Number.parseInt(str.charAt(i) + str.charAt(i + 1), 16);
      }
      i += 2;
    } else {
      out[n++] = c;
    }
  }
  return out.slice(0, n);
}
