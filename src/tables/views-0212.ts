import { deriveEncode } from './base';
import { getJis0212Base } from './base-0212';
import {
  EUCJP_0212_DECODE_CHECKSUM,
  EUCJP_0212_DECODE_OVERRIDES,
  EUCJP_ENCODE_CHECKSUM,
  EUCJP_ENCODE_OVERRIDES,
  JIS_0212_DECODE_CHECKSUM,
  JIS_0212_DECODE_OVERRIDES,
  JIS_ENCODE_CHECKSUM,
  JIS_ENCODE_OVERRIDES,
} from './generated/overrides-0212';
import { copyBase, eucjpDecodeTable, finishView, jisDecodeTable } from './views';

let eucjp0212Decode: Uint16Array | undefined;
let jis0212Decode: Uint16Array | undefined;
let eucjpEncode: Uint16Array | undefined;
let jisEncode: Uint16Array | undefined;

export function eucjp0212DecodeTable(): Uint16Array {
  if (!eucjp0212Decode) {
    const t = copyBase('eucjp0212Decode', getJis0212Base());
    eucjp0212Decode = finishView('eucjp0212Decode', t, EUCJP_0212_DECODE_OVERRIDES, EUCJP_0212_DECODE_CHECKSUM);
  }
  return eucjp0212Decode;
}

export function jis0212DecodeTable(): Uint16Array {
  if (!jis0212Decode) {
    const t = copyBase('jis0212Decode', getJis0212Base());
    jis0212Decode = finishView('jis0212Decode', t, JIS_0212_DECODE_OVERRIDES, JIS_0212_DECODE_CHECKSUM);
  }
  return jis0212Decode;
}

export function eucjpEncodeTable(): Uint16Array {
  if (!eucjpEncode) {
    const t = new Uint16Array(65536);
    deriveEncode(eucjpDecodeTable(), 0, t);
    deriveEncode(eucjp0212DecodeTable(), 0x4000, t);
    eucjpEncode = finishView('eucjpEncode', t, EUCJP_ENCODE_OVERRIDES, EUCJP_ENCODE_CHECKSUM);
  }
  return eucjpEncode;
}

export function jisEncodeTable(): Uint16Array {
  if (!jisEncode) {
    const t = new Uint16Array(65536);
    deriveEncode(jisDecodeTable(), 0, t);
    deriveEncode(jis0212DecodeTable(), 0x4000, t);
    jisEncode = finishView('jisEncode', t, JIS_ENCODE_OVERRIDES, JIS_ENCODE_CHECKSUM);
  }
  return jisEncode;
}
