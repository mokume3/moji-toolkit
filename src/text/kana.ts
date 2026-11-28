import { assertString, unitsToString } from '../_internal/bytes';
import {
  getHankanaTable,
  getZenkanaTable,
  HANKANA_BASE,
  HANKANA_MARKS,
  hankanaSonant,
} from '../_internal/kana-table';

/** 全角英数記号（U+FF01〜U+FF5E）を半角にする */
export function toHankakuCase(str: string): string {
  assertString(str);
  const len = str.length;
  const out = new Uint16Array(len);
  for (let i = 0; i < len; i++) {
    const c = str.charCodeAt(i);
    out[i] = c >= 0xff01 && c <= 0xff5e ? c - 0xfee0 : c;
  }
  return unitsToString(out, len);
}

/** 半角英数記号（U+0021〜U+007E）を全角にする */
export function toZenkakuCase(str: string): string {
  assertString(str);
  const len = str.length;
  const out = new Uint16Array(len);
  for (let i = 0; i < len; i++) {
    const c = str.charCodeAt(i);
    out[i] = c >= 0x21 && c <= 0x7e ? c + 0xfee0 : c;
  }
  return unitsToString(out, len);
}

/** 全角カタカナを全角ひらがなにする */
export function toHiraganaCase(str: string): string {
  assertString(str);
  const len = str.length;
  // 「ワ゛」等は 2 単位になるので最大 2 倍
  const out = new Uint16Array(len * 2);
  let n = 0;
  for (let i = 0; i < len; i++) {
    let c = str.charCodeAt(i);
    if (c >= 0x30a1 && c <= 0x30f6) {
      c -= 0x60;
    } else if (c >= 0x30f7 && c <= 0x30fa) {
      out[n++] = c - 0x30f7 + 0x308f; // ワヰヱヲ -> わゐゑを
      c = 0x309b;
    }
    out[n++] = c;
  }
  return unitsToString(out, n);
}

/** 全角ひらがなを全角カタカナにする */
export function toKatakanaCase(str: string): string {
  assertString(str);
  const len = str.length;
  const out = new Uint16Array(len);
  let n = 0;
  for (let i = 0; i < len; i++) {
    let c = str.charCodeAt(i);
    if (c >= 0x3041 && c <= 0x3096) {
      if (c >= 0x308f && c <= 0x3092 && i + 1 < len && str.charCodeAt(i + 1) === 0x309b) {
        c = c - 0x308f + 0x30f7; // わ゛ゐ゛ゑ゛を゛ -> ヷヸヹヺ
        i++;
      } else {
        c += 0x60;
      }
    }
    out[n++] = c;
  }
  return unitsToString(out, n);
}

/** 全角カタカナを半角カタカナにする（濁点・半濁点は別単位になる） */
export function toHankanaCase(str: string): string {
  assertString(str);
  const len = str.length;
  const table = getHankanaTable();
  // 濁点付きは 2 単位になるので最大 2 倍
  const out = new Uint16Array(len * 2);
  let n = 0;
  for (let i = 0; i < len; i++) {
    const c = str.charCodeAt(i);
    if (c >= 0x3001 && c <= 0x30fc) {
      const t = table[c - HANKANA_BASE];
      if (t !== 0) {
        out[n++] = t;
        continue;
      }
    }
    if (c === 0x30f4 || c === 0x30f7 || c === 0x30fa) {
      out[n++] = hankanaSonant(c);
      out[n++] = 0xff9e;
    } else if (c >= 0x30ab && c <= 0x30c9) {
      out[n++] = table[c - 1 - HANKANA_BASE];
      out[n++] = 0xff9e;
    } else if (c >= 0x30cf && c <= 0x30dd) {
      const d = c % 3;
      out[n++] = table[c - d - HANKANA_BASE];
      out[n++] = HANKANA_MARKS[d - 1];
    } else {
      out[n++] = c;
    }
  }
  return unitsToString(out, n);
}

/** 半角カタカナを全角カタカナにする（濁点・半濁点は結合する） */
export function toZenkanaCase(str: string): string {
  assertString(str);
  const len = str.length;
  const table = getZenkanaTable();
  const out = new Uint16Array(len);
  let n = 0;
  for (let i = 0; i < len; i++) {
    let c = str.charCodeAt(i);
    if (c > 0xff60 && c < 0xffa0) {
      let code = table[c - 0xff61];
      if (i + 1 < len) {
        const next = str.charCodeAt(i + 1);
        if (next === 0xff9e && c === 0xff73) {
          code = 0x30f4;
          i++;
        } else if (next === 0xff9e && c === 0xff9c) {
          code = 0x30f7;
          i++;
        } else if (next === 0xff9e && c === 0xff66) {
          code = 0x30fa;
          i++;
        } else if (next === 0xff9e && ((c > 0xff75 && c < 0xff85) || (c > 0xff89 && c < 0xff8f))) {
          code++;
          i++;
        } else if (next === 0xff9f && c > 0xff89 && c < 0xff8f) {
          code += 2;
          i++;
        }
      }
      c = code;
    }
    out[n++] = c;
  }
  return unitsToString(out, n);
}

/** 全角スペース（U+3000）を半角スペースにする */
export function toHankakuSpace(str: string): string {
  assertString(str);
  return str.replace(/　/g, ' ');
}

/** 半角スペースを全角スペース（U+3000）にする */
export function toZenkakuSpace(str: string): string {
  assertString(str);
  return str.replace(/ /g, '　');
}
