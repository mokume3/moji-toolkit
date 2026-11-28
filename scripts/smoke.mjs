// Node 20 でビルド成果物（ESM）が動くことを確かめるスモークテスト（検査の中身は smoke-checks.cjs）
// パッケージ名（自己参照）で、package.json の exports を通して読み込む
import { fileURLToPath } from 'node:url';
import E from 'encoding-japanese';
import * as all from 'moji-toolkit';
import { isJisx0208 } from 'moji-toolkit/charset';
import { isJisx0208 as isJisx0208Direct } from 'moji-toolkit/charset/isJisx0208';
import { sjisToUtf8 } from 'moji-toolkit/convert';
import { sjisToUtf8 as sjisToUtf8Direct } from 'moji-toolkit/convert/sjisToUtf8';
import { isSjis } from 'moji-toolkit/detect';
import { detect } from 'moji-toolkit/detect/detect';
import { decodeJis, encodeEucjp } from 'moji-toolkit/encoding';
import { decodeSjis } from 'moji-toolkit/encoding/decodeSjis';
import { encodeSjis } from 'moji-toolkit/encoding/encodeSjis';
import { toHiraganaCase } from 'moji-toolkit/kana';
import { toHiraganaCase as toHiraganaCaseDirect } from 'moji-toolkit/kana/toHiraganaCase';
import { installTables } from 'moji-toolkit/tables';
import { base64Encode } from 'moji-toolkit/text';
import { base64Encode as base64EncodeDirect } from 'moji-toolkit/text/base64Encode';
import runSmoke from './smoke-checks.cjs';

runSmoke({
  format: 'ESM',
  self: fileURLToPath(import.meta.url),
  E,
  all,
  fn: {
    encodeSjis,
    encodeEucjp,
    decodeJis,
    decodeSjis,
    detect,
    sjisToUtf8,
    isSjis,
    isJisx0208,
    toHiraganaCase,
    base64Encode,
    installTables,
  },
  sameEntries: [
    ['sjisToUtf8', sjisToUtf8Direct, sjisToUtf8],
    ['isJisx0208', isJisx0208Direct, isJisx0208],
    ['toHiraganaCase', toHiraganaCaseDirect, toHiraganaCase],
    ['base64Encode', base64EncodeDirect, base64Encode],
  ],
});
