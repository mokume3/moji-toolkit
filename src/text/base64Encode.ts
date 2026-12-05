import { BASE64_CHARS } from '../_internal/base64';
import { asciiToString, toBytes } from '../_internal/bytes';
import type { BytesInput } from '../types';

/** `Uint8Array.prototype.toBase64`（ES2026）。tsconfig の lib（ES2020）に型がないので、ここで書く */
interface WithToBase64 {
  toBase64?: (() => string) | undefined;
}

/**
 * バイト列を Base64 文字列にする。
 *
 * @param data - 符号化するバイト列
 * @returns Base64 文字列（末尾は `=` で埋める）
 * @throws {TypeError} `data` がバイト列として読めないとき
 *
 * @example
 * base64Encode([0x41, 0x42, 0x43]); // 'QUJD'
 */
export function base64Encode(data: BytesInput): string {
  const bytes = toBytes(data);
  // 組み込みがあれば使う。既定の形（標準の 64 文字・末尾を = で埋める）は下の書き出しと同じ結果になる。
  // toBase64 を上書きしたサブクラス（base64url を返すものなど）でも同じ出力にするため、標準のものを呼ぶ
  const native = (Uint8Array.prototype as WithToBase64).toBase64;
  if (typeof native === 'function') {
    try {
      return native.call(bytes);
    } catch {
      // 切り離された ArrayBuffer などで投げたときは、下の書き出しに任せる
    }
  }
  const len = bytes.length;
  // 出力はすべて ASCII なので、1 文字ずつ連結せずにバイト列へ書いてから一度に文字列にする
  const out = new Uint8Array(Math.ceil(len / 3) * 4);
  let n = 0;
  let i = 0;
  while (i + 2 < len) {
    const c1 = bytes[i++];
    const c2 = bytes[i++];
    const c3 = bytes[i++];
    out[n++] = BASE64_CHARS.charCodeAt(c1 >> 2);
    out[n++] = BASE64_CHARS.charCodeAt(((c1 & 0x3) << 4) | (c2 >> 4));
    out[n++] = BASE64_CHARS.charCodeAt(((c2 & 0xf) << 2) | (c3 >> 6));
    out[n++] = BASE64_CHARS.charCodeAt(c3 & 0x3f);
  }
  if (i < len) {
    const c1 = bytes[i++];
    out[n++] = BASE64_CHARS.charCodeAt(c1 >> 2);
    if (i === len) {
      out[n++] = BASE64_CHARS.charCodeAt((c1 & 0x3) << 4);
      out[n++] = 0x3d;
    } else {
      const c2 = bytes[i];
      out[n++] = BASE64_CHARS.charCodeAt(((c1 & 0x3) << 4) | (c2 >> 4));
      out[n++] = BASE64_CHARS.charCodeAt((c2 & 0xf) << 2);
    }
    out[n++] = 0x3d;
  }
  return asciiToString(out, n);
}
