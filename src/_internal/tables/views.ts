import { applyOverrides, deriveEncode, getJis0208Base } from './base';
import { checksum } from './checksum';
import { TableUnavailableError } from './errors';
import {
  EUCJP_DECODE_CHECKSUM,
  EUCJP_DECODE_OVERRIDES,
  SJIS_DECODE_CHECKSUM,
  SJIS_DECODE_OVERRIDES,
  SJIS_ENCODE_CHECKSUM,
  SJIS_ENCODE_OVERRIDES,
} from './generated/overrides-0208';
import { pointerToSjisCode } from './pointer';

/** EUC-JP / JIS で表せる 0208 ポインタの数（区点 1〜94） */
const EUC_SIZE = 8836;

/** 基底表（の先頭 length 要素）をコピーする。基底がなければ unsupported */
export function copyBase(view: string, base: Uint16Array | null, length?: number): Uint16Array {
  if (base === null) throw new TableUnavailableError(view, 'unsupported');
  return base.slice(0, length);
}

/** 補正を当ててチェックサムを照合する。一致しなければ checksum-mismatch */
export function finishView(
  view: string,
  table: Uint16Array,
  overrides: readonly number[],
  expected: number,
): Uint16Array {
  applyOverrides(table, overrides);
  if (checksum(table) !== expected) throw new TableUnavailableError(view, 'checksum-mismatch');
  return table;
}

let sjisDecode: Uint16Array | undefined;
let eucjpDecode: Uint16Array | undefined;
let sjisEncode: Uint16Array | undefined;

export function sjisDecodeTable(): Uint16Array {
  if (!sjisDecode) {
    const t = copyBase('sjisDecode', getJis0208Base());
    sjisDecode = finishView('sjisDecode', t, SJIS_DECODE_OVERRIDES, SJIS_DECODE_CHECKSUM);
  }
  return sjisDecode;
}

export function eucjpDecodeTable(): Uint16Array {
  if (!eucjpDecode) {
    const t = copyBase('eucjpDecode', getJis0208Base(), EUC_SIZE);
    eucjpDecode = finishView('eucjpDecode', t, EUCJP_DECODE_OVERRIDES, EUCJP_DECODE_CHECKSUM);
  }
  return eucjpDecode;
}

/** JIS の 0208 デコードビューは EUC-JP と同一（生成スクリプトが一致を確認している） */
export function jisDecodeTable(): Uint16Array {
  return eucjpDecodeTable();
}

/** SJIS の逆引き表を新しく作る。値は 0208 ポインタ + 1（0 は対応なし）で、チェックサムを照合する */
function buildSjisEncode(): Uint16Array {
  const t = new Uint16Array(65536);
  deriveEncode(sjisDecodeTable(), 0, t);
  return finishView('sjisEncode', t, SJIS_ENCODE_OVERRIDES, SJIS_ENCODE_CHECKSUM);
}

/** SJIS の逆引き表（値は 0208 ポインタ + 1）。エンコードには sjisEncodeBytesTable を使う */
export function sjisEncodeTable(): Uint16Array {
  return (sjisEncode ??= buildSjisEncode());
}

let sjisEncodeBytes: Uint16Array | undefined;

/**
 * sjisEncodeTable の値を SJIS の 2 バイト（`lead << 8 | trail`）に置き換えた表（0 は対応なし）。
 * エンコードで 1 文字ごとにポインタを計算し直さないためのもの。照合済みの表をその場で置き換えるので、
 * ポインタの表はキャッシュに残らない
 */
export function sjisEncodeBytesTable(): Uint16Array {
  if (!sjisEncodeBytes) {
    const t = buildSjisEncode();
    // 65536 要素を走査する代わりに、値を入れたもと（デコード表の各ポインタと補正）から置き換える。
    // 置き換えた値は 0x8140 以上で、ポインタ + 1（11280 以下）とは重ならない
    const decode = sjisDecodeTable();
    for (let p = 0; p < decode.length; p++) {
      const cp = decode[p];
      if (cp !== 0 && t[cp] === p + 1) t[cp] = pointerToSjisCode(p);
    }
    for (let i = 0; i < SJIS_ENCODE_OVERRIDES.length; i++) {
      const o = SJIS_ENCODE_OVERRIDES[i];
      if ((o & 0xffff) !== 0) t[o >>> 16] = pointerToSjisCode((o & 0xffff) - 1);
    }
    sjisEncodeBytes = t;
  }
  return sjisEncodeBytes;
}
