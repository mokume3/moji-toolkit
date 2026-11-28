import { toBytes, unitsToString } from '../_internal/bytes';
import { decodeValidUtf8 } from '../_internal/utf8-native';
import type { BytesInput } from '../types';

/**
 * UTF-8 のバイト列を文字列にする。
 *
 * 不正な列や途中で切れた列も、encoding.js と同じ規則で読み進める。
 *
 * @param bytes - UTF-8 のバイト列（`Uint8Array`・`ArrayBuffer`・数値の配列）
 * @returns 復号した文字列
 * @throws {TypeError} `bytes` がバイト列として扱えないとき
 *
 * @example
 * decodeUtf8(new Uint8Array([0xe3, 0x81, 0x82])); // 'あ'
 */
export function decodeUtf8(bytes: BytesInput): string {
  const data = toBytes(bytes);
  const valid = decodeValidUtf8(data);
  if (valid !== null) return valid;
  const len = data.length;
  const units = new Uint16Array(len * 2);
  let n = 0;
  let i = 0;
  while (i < len) {
    const c = data[i++];
    const nibble = c >> 4;
    let code: number;
    if (nibble <= 7) {
      code = c;
    } else if (nibble === 12 || nibble === 13) {
      code = ((c & 0x1f) << 6) | (data[i++] & 0x3f);
    } else if (nibble === 14) {
      const c2 = data[i++];
      const c3 = data[i++];
      code = ((c & 0x0f) << 12) | ((c2 & 0x3f) << 6) | (c3 & 0x3f);
    } else if (nibble === 15) {
      const c2 = data[i++];
      const c3 = data[i++];
      const c4 = data[i++];
      code = ((c & 0x7) << 18) | ((c2 & 0x3f) << 12) | ((c3 & 0x3f) << 6) | (c4 & 0x3f);
    } else {
      continue;
    }
    if (code <= 0xffff) {
      units[n++] = code;
    } else {
      code -= 0x10000;
      units[n++] = (code >> 10) + 0xd800;
      units[n++] = (code % 0x400) + 0xdc00;
    }
  }
  return unitsToString(units, n);
}
