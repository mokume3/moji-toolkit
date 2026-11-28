// Node 20 でビルド成果物（CJS）が動くことを確かめるスモークテスト
// パッケージ名（自己参照）で、package.json の exports を通して読み込む
const { spawnSync } = require('node:child_process');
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

const sample = 'Abc 漢字かなカナｶﾅ丂123';
const fail = (m) => {
  console.error('MISMATCH:', m);
  process.exit(1);
};
const same = (a, b) => a.length === b.length && Array.from(a).every((v, i) => v === b[i]);
const ref = (to) => E.convert(sample, { to, from: 'UNICODE', type: 'array' });

function check(label) {
  const sjis = encodeSjis(sample);
  if (!same(sjis, ref('SJIS'))) fail(`${label} encodeSjis`);
  if (!same(encodeEucjp(sample), ref('EUCJP'))) fail(`${label} encodeEucjp`);
  const jis = Uint8Array.from(ref('JIS'));
  const jisStr = E.convert(Array.from(jis), { to: 'UNICODE', from: 'JIS', type: 'string' });
  if (decodeJis(jis) !== jisStr) fail(`${label} decodeJis`);
  const sjisStr = E.convert(Array.from(sjis), { to: 'UNICODE', from: 'SJIS', type: 'string' });
  if (decodeSjis(sjis) !== sjisStr) fail(`${label} decodeSjis`);
  if (detect(sjis) !== E.detect(Array.from(sjis))) fail(`${label} detect`);
  const utf8 = E.convert(Array.from(sjis), { to: 'UTF8', from: 'SJIS', type: 'array' });
  if (!same(sjisToUtf8(sjis), utf8)) fail(`${label} sjisToUtf8`);
  if (isSjis(sjis) !== (E.detect(Array.from(sjis), ['SJIS']) === 'SJIS')) fail(`${label} isSjis`);
  if (!isJisx0208('山田') || isJisx0208('ABC')) fail(`${label} isJisx0208`);
  if (toHiraganaCase(sample) !== E.toHiraganaCase(sample)) fail(`${label} toHiraganaCase`);
  if (base64Encode(sjis) !== E.base64Encode(Array.from(sjis))) fail(`${label} base64Encode`);
  console.log(`ok ${label} (node ${process.version})`);
}

if (process.argv[2] === '--without-decoder') {
  // 子プロセス: TextDecoder が shift_jis / euc-jp に対応せず、まだ表を 1 つも作っていない状態
  globalThis.TextDecoder = class extends globalThis.TextDecoder {
    constructor(label, options) {
      if (label !== undefined && label !== 'utf-8' && label !== 'utf-16le')
        throw new RangeError(label);
      super(label, options);
    }
  };
  // 関数ごとの入口が投げるエラーは、全部入りの TableUnavailableError
  try {
    encodeSjis(sample);
    fail('encodeSjis did not throw without tables');
  } catch (e) {
    if (!(e instanceof all.TableUnavailableError))
      fail('TableUnavailableError is not the same class');
  }
  // moji-toolkit/tables で登録した表を、関数ごとの入口の関数が使う
  installTables();
  check('after installTables without TextDecoder support');
} else {
  // 全部入りと関数ごとの入口は、同じ 1 つのファイルを指す
  if (all.encodeSjis !== encodeSjis) fail('encodeSjis is not the same function');
  // 関数ごとの入口は、分類の入口と同じ関数を指す
  for (const [name, direct, viaCategory] of [
    ['sjisToUtf8', sjisToUtf8Direct, sjisToUtf8],
    ['isJisx0208', isJisx0208Direct, isJisx0208],
    ['toHiraganaCase', toHiraganaCaseDirect, toHiraganaCase],
    ['base64Encode', base64EncodeDirect, base64Encode],
  ])
    if (direct !== viaCategory) fail(`${name} per-function entry is not the same function`);
  check('before installTables');
  installTables();
  check('after installTables');
  // 表は一度作ると作り置かれるため、表がない状態からの検査は別のプロセスで行う
  const r = spawnSync(process.execPath, [__filename, '--without-decoder'], { stdio: 'inherit' });
  if (r.status !== 0) fail('run without TextDecoder support');
}
