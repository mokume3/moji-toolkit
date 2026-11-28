import { deriveEucjpEncode, getJis0212Base } from './base-0212';
import {
  EUCJP_0212_DECODE_CHECKSUM,
  EUCJP_0212_DECODE_OVERRIDES,
  EUCJP_ENCODE_CHECKSUM,
  EUCJP_ENCODE_OVERRIDES,
} from './generated/overrides-0212';
import { pointerToJisCode } from './pointer';
import { copyBase, eucjpDecodeTable, finishView } from './views';

let eucjp0212Decode: Uint16Array | undefined;
let eucjpEncode: Uint16Array | undefined;
let jisCodeEncode: Uint16Array | undefined;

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

/** EUC-JP / JIS の逆引き表を新しく作る。値は 0208 ポインタ + 1、0212 は 0x4000 | (ポインタ + 1)。チェックサムを照合する */
function buildEucjpEncode(): Uint16Array {
  const t = deriveEucjpEncode(eucjpDecodeTable(), eucjp0212DecodeTable());
  return finishView('eucjpEncode', t, EUCJP_ENCODE_OVERRIDES, EUCJP_ENCODE_CHECKSUM);
}

/** EUC-JP / JIS の逆引き表（値はポインタ）。エンコードには jisCodeEncodeTable を使う */
export function eucjpEncodeTable(): Uint16Array {
  return (eucjpEncode ??= buildEucjpEncode());
}

/** 逆引き表の値（ポインタ + 1、0212 は 0x4000 付き）を JIS の 2 バイトにする */
function toJisCode(v: number): number {
  return v & 0x4000 ? 0x8000 | pointerToJisCode((v & 0x3fff) - 1) : pointerToJisCode(v - 1);
}

/**
 * eucjpEncodeTable の値を JIS の 7 ビットの 2 バイト（`b1 << 8 | b2`、各 0x21〜0x7e）にした表（0 は対応なし）。
 * JIS X 0212 の文字は 0x8000 が立つ。EUC-JP は各バイトに 0x80 を足し、0212 なら 0x8f を前に置く。
 * エンコードで 1 文字ごとに区点を計算し直さないためのもの。
 * 65536 要素を走査する代わりに、値を入れたもと（デコード表の各ポインタと補正）から書き出す。
 * 置き換えた値はポインタ + 1 の範囲と重なりうるので、照合済みの表は書き換えずに別の表へ書き出す
 */
export function jisCodeEncodeTable(): Uint16Array {
  if (!jisCodeEncode) {
    const t = buildEucjpEncode();
    const out = new Uint16Array(65536);
    const decode0208 = eucjpDecodeTable();
    for (let p = 0; p < decode0208.length; p++) {
      const cp = decode0208[p];
      if (cp !== 0 && t[cp] === p + 1) out[cp] = pointerToJisCode(p);
    }
    const decode0212 = eucjp0212DecodeTable();
    for (let q = 0; q < decode0212.length; q++) {
      const cp = decode0212[q];
      if (cp !== 0 && t[cp] === (0x4000 | (q + 1))) out[cp] = 0x8000 | pointerToJisCode(q);
    }
    for (let i = 0; i < EUCJP_ENCODE_OVERRIDES.length; i++) {
      const o = EUCJP_ENCODE_OVERRIDES[i];
      const v = o & 0xffff;
      // 値が 0 の補正（対応を消すもの）は、out がもともと 0 なので何もしない
      if (v !== 0) out[o >>> 16] = toJisCode(v);
    }
    jisCodeEncode = out;
  }
  return jisCodeEncode;
}

/** JIS の 0212 デコードビューは EUC-JP と同一（生成スクリプトが一致を確認している） */
export function jis0212DecodeTable(): Uint16Array {
  return eucjp0212DecodeTable();
}

/** JIS のエンコードビューは EUC-JP と同一（生成スクリプトが一致を確認している） */
export function jisEncodeTable(): Uint16Array {
  return eucjpEncodeTable();
}
