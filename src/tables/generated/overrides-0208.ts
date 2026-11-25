// 生成物・手で編集しない（scripts/gen-tables.ts を npm run gen:tables で実行して再生成する）
//
// encoding.js (encoding-japanese) の変換結果から導いた補正データを含む。
// encoding.js: Copyright (c) 2012-present polygonplanet
// Released under the MIT license: https://github.com/polygonplanet/encoding.js/blob/master/LICENSE

/** sjisDecode の補正（index * 0x10000 + value）。0 件 */
export const SJIS_DECODE_OVERRIDES: readonly number[] = [];
export const SJIS_DECODE_CHECKSUM: number = 0x6a7485d0;

/** eucjpDecode の補正（index * 0x10000 + value）。10 件 */
export const EUCJP_DECODE_OVERRIDES: readonly number[] = [
  0x04b70000, 0x04b80000, 0x04b90000, 0x04bc0000, 0x04bd0000, 0x04be0000, 0x04c10000, 0x04c20000,
  0x04c30000, 0x21c40000,
];
export const EUCJP_DECODE_CHECKSUM: number = 0xf30e799c;

/** sjisEncode の補正（index * 0x10000 + value）。6 件 */
export const SJIS_ENCODE_OVERRIDES: readonly number[] = [
  0x00a20051, 0x00a30052, 0x00ac008a, 0x20160022, 0x2212003d, 0x301c0021,
];
export const SJIS_ENCODE_CHECKSUM: number = 0x26f18580;
