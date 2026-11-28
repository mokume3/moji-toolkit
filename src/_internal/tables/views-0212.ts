import { deriveEucjpEncode, getJis0212Base } from './base-0212';
import {
  EUCJP_0212_DECODE_CHECKSUM,
  EUCJP_0212_DECODE_OVERRIDES,
  EUCJP_ENCODE_CHECKSUM,
  EUCJP_ENCODE_OVERRIDES,
} from './generated/overrides-0212';
import { copyBase, eucjpDecodeTable, finishView } from './views';

let eucjp0212Decode: Uint16Array | undefined;
let eucjpEncode: Uint16Array | undefined;

export function eucjp0212DecodeTable(): Uint16Array {
  if (!eucjp0212Decode) {
    const t = copyBase('eucjp0212Decode', getJis0212Base());
    eucjp0212Decode = finishView(
      'eucjp0212Decode',
      t,
      EUCJP_0212_DECODE_OVERRIDES,
      EUCJP_0212_DECODE_CHECKSUM,
    );
  }
  return eucjp0212Decode;
}

export function eucjpEncodeTable(): Uint16Array {
  if (!eucjpEncode) {
    const t = deriveEucjpEncode(eucjpDecodeTable(), eucjp0212DecodeTable());
    eucjpEncode = finishView('eucjpEncode', t, EUCJP_ENCODE_OVERRIDES, EUCJP_ENCODE_CHECKSUM);
  }
  return eucjpEncode;
}

/** JIS の 0212 デコードビューは EUC-JP と同一（生成スクリプトが一致を確認している） */
export function jis0212DecodeTable(): Uint16Array {
  return eucjp0212DecodeTable();
}

/** JIS のエンコードビューは EUC-JP と同一（生成スクリプトが一致を確認している） */
export function jisEncodeTable(): Uint16Array {
  return eucjpEncodeTable();
}
