import { applyOverrides, deriveEncode, getJis0208Base } from './base';
import { checksum } from './checksum';
import { JisxTableUnavailableError } from './errors';
import {
  EUCJP_DECODE_CHECKSUM,
  EUCJP_DECODE_OVERRIDES,
  JIS_DECODE_CHECKSUM,
  JIS_DECODE_OVERRIDES,
  SJIS_DECODE_CHECKSUM,
  SJIS_DECODE_OVERRIDES,
  SJIS_ENCODE_CHECKSUM,
  SJIS_ENCODE_OVERRIDES,
} from './generated/overrides-0208';

/** 基底表をコピーする。基底がなければ unsupported */
export function copyBase(view: string, base: Uint16Array | null): Uint16Array {
  if (base === null) throw new JisxTableUnavailableError(view, 'unsupported');
  return base.slice();
}

/** 補正を当ててチェックサムを照合する。一致しなければ checksum-mismatch */
export function finishView(
  view: string,
  table: Uint16Array,
  overrides: readonly number[],
  expected: number,
): Uint16Array {
  applyOverrides(table, overrides);
  if (checksum(table) !== expected) throw new JisxTableUnavailableError(view, 'checksum-mismatch');
  return table;
}

let sjisDecode: Uint16Array | undefined;
let eucjpDecode: Uint16Array | undefined;
let jisDecode: Uint16Array | undefined;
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
    const t = copyBase('eucjpDecode', getJis0208Base());
    eucjpDecode = finishView('eucjpDecode', t, EUCJP_DECODE_OVERRIDES, EUCJP_DECODE_CHECKSUM);
  }
  return eucjpDecode;
}

export function jisDecodeTable(): Uint16Array {
  if (!jisDecode) {
    const t = copyBase('jisDecode', getJis0208Base());
    jisDecode = finishView('jisDecode', t, JIS_DECODE_OVERRIDES, JIS_DECODE_CHECKSUM);
  }
  return jisDecode;
}

export function sjisEncodeTable(): Uint16Array {
  if (!sjisEncode) {
    const t = new Uint16Array(65536);
    deriveEncode(sjisDecodeTable(), 0, t);
    sjisEncode = finishView('sjisEncode', t, SJIS_ENCODE_OVERRIDES, SJIS_ENCODE_CHECKSUM);
  }
  return sjisEncode;
}
