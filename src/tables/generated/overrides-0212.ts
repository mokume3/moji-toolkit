// 生成物・手で編集しない（scripts/gen-tables.ts を npm run gen:tables で実行して再生成する）
//
// encoding.js (encoding-japanese) の変換結果から導いた補正データを含む。
// encoding.js: Copyright (c) 2012-present polygonplanet
// Released under the MIT license: https://github.com/polygonplanet/encoding.js/blob/master/LICENSE

/** eucjp0212Decode の補正（index * 0x10000 + value）。22 件 */
export const EUCJP_0212_DECODE_OVERRIDES: readonly number[] = [
  0x0074007e, 0x1e1c0000, 0x1e1d0000, 0x1e1e0000, 0x1e1f0000, 0x1e200000, 0x1e210000, 0x1e220000,
  0x1e230000, 0x1e240000, 0x1e250000, 0x1e260000, 0x1e270000, 0x1e280000, 0x1e290000, 0x1e2a0000,
  0x1e2b0000, 0x1e2c0000, 0x1e2d0000, 0x1e2e0000, 0x1e2f0000, 0x1e320000,
];
export const EUCJP_0212_DECODE_CHECKSUM: number = 0x7c193a73;

/** eucjpEncode の補正（index * 0x10000 + value）。8 件 */
export const EUCJP_ENCODE_OVERRIDES: readonly number[] = [
  0x007e0000, 0x00a20051, 0x00a30052, 0x00ac008a, 0x20160022, 0x211640af, 0x2212003d, 0x301c0021,
];
export const EUCJP_ENCODE_CHECKSUM: number = 0xf60bd72f;
