/** U+0000〜U+FFFF のうちサロゲートを除く単独の文字で、pred が真になる数 */
export function countBmp(pred: (s: string) => boolean): number {
  let n = 0;
  for (let c = 0; c <= 0xffff; c++) {
    if (c >= 0xd800 && c <= 0xdfff) continue;
    if (pred(String.fromCharCode(c))) n++;
  }
  return n;
}
