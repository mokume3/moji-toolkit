/** Base64 の符号化に使う 64 文字 */
export const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// ASCII の各文字の 6 ビットの値。Base64 の文字でなければ -1。最初に呼ばれたときに作る
let decodeTable: Int8Array | undefined;

/** ASCII の各文字（0x00〜0x7F）を 6 ビットの値にする表。Base64 の文字でなければ -1 */
export function getBase64DecodeTable(): Int8Array {
  if (decodeTable === undefined) {
    decodeTable = new Int8Array(0x80).fill(-1);
    for (let i = 0; i < 64; i++) decodeTable[BASE64_CHARS.charCodeAt(i)] = i;
  }
  return decodeTable;
}
