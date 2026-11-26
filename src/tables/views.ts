import { applyOverrides, deriveEncode, getJis0208Base } from './base';
import { checksum } from './checksum';
import { MojikitTableUnavailableError } from './errors';
import {
  EUCJP_DECODE_CHECKSUM,
  EUCJP_DECODE_OVERRIDES,
  SJIS_DECODE_CHECKSUM,
  SJIS_DECODE_OVERRIDES,
  SJIS_ENCODE_CHECKSUM,
  SJIS_ENCODE_OVERRIDES,
} from './generated/overrides-0208';

/** EUC-JP / JIS で表せる 0208 ポインタの数（区点 1〜94） */
const EUC_SIZE = 8836;

/** 基底表（の先頭 length 要素）をコピーする。基底がなければ unsupported */
export function copyBase(view: string, base: Uint16Array | null, length?: number): Uint16Array {
  if (base === null) throw new MojikitTableUnavailableError(view, 'unsupported');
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
  if (checksum(table) !== expected)
    throw new MojikitTableUnavailableError(view, 'checksum-mismatch');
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

export function sjisEncodeTable(): Uint16Array {
  if (!sjisEncode) {
    const t = new Uint16Array(65536);
    deriveEncode(sjisDecodeTable(), 0, t);
    sjisEncode = finishView('sjisEncode', t, SJIS_ENCODE_OVERRIDES, SJIS_ENCODE_CHECKSUM);
  }
  return sjisEncode;
}
