// Node 20 で CJS から require() でビルド成果物（ESM）を読み込めることを確かめるスモークテスト（検査の中身は smoke-checks.cjs）。
// CJS のビルドは出さず、CJS の利用者は Node.js の require(esm)（20.19・22.12 以降）で読み込む
// パッケージ名（自己参照）で、package.json の exports を通して読み込む
const E = require('encoding-japanese');
const all = require('moji-toolkit');
const { isJisx0208 } = require('moji-toolkit/charset');
const { isJisx0208: isJisx0208Direct } = require('moji-toolkit/charset/isJisx0208');
const { sjisToUtf8 } = require('moji-toolkit/convert');
const { sjisToUtf8: sjisToUtf8Direct } = require('moji-toolkit/convert/sjisToUtf8');
const { isSjis } = require('moji-toolkit/detect');
const { detect } = require('moji-toolkit/detect/detect');
const { decodeJis, encodeEucjp } = require('moji-toolkit/encoding');
const { decodeSjis } = require('moji-toolkit/encoding/decodeSjis');
const { encodeSjis } = require('moji-toolkit/encoding/encodeSjis');
const { toHiraganaCase } = require('moji-toolkit/kana');
const { toHiraganaCase: toHiraganaCaseDirect } = require('moji-toolkit/kana/toHiraganaCase');
const { installTables } = require('moji-toolkit/tables');
const { base64Encode } = require('moji-toolkit/text');
const { base64Encode: base64EncodeDirect } = require('moji-toolkit/text/base64Encode');
const runSmoke = require('./smoke-checks.cjs');

runSmoke({
  format: 'CJS',
  self: __filename,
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
