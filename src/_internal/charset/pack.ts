/**
 * 昇順のコードポイント列を文字列に詰める。
 * 直前の値との差を、1 文字あたり 5 ビット + 継続ビットの可変長で並べる。
 * 文字は ALPHABET から選ぶ（クォートやバックスラッシュを含まない）。
 */
const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';

export function packCodePoints(cps: readonly number[]): string {
  let out = '';
  let prev = 0;
  for (const cp of cps) {
    let d = cp - prev;
    if (d < 0) throw new RangeError('code points must be in ascending order');
    prev = cp;
    while (d >= 32) {
      out += ALPHABET[32 + (d & 31)];
      d >>>= 5;
    }
    out += ALPHABET[d];
  }
  return out;
}

export function unpackCodePoints(packed: string): number[] {
  const out: number[] = [];
  let prev = 0;
  let n = 0;
  let shift = 0;
  for (let i = 0; i < packed.length; i++) {
    const c = ALPHABET.indexOf(packed[i]);
    n |= (c & 31) << shift;
    if (c < 32) {
      prev += n;
      out.push(prev);
      n = 0;
      shift = 0;
    } else {
      shift += 5;
    }
  }
  return out;
}
