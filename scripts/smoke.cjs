// Node 20 でビルド成果物（CJS）が動くことを確かめるスモークテスト
// パッケージ名（自己参照）で、package.json の exports を通して読み込む
const E = require('encoding-japanese');
const all = require('moji-toolkit');
const { isJisx0208 } = require('moji-toolkit/charset');
const { sjisToUtf8 } = require('moji-toolkit/convert');
const { isSjis } = require('moji-toolkit/detect');
const { detect } = require('moji-toolkit/detect/detect');
const { decodeJis, encodeEucjp } = require('moji-toolkit/encoding');
const { decodeSjis } = require('moji-toolkit/encoding/decodeSjis');
const { encodeSjis } = require('moji-toolkit/encoding/encodeSjis');
const { toHiraganaCase } = require('moji-toolkit/kana');
const { installTables } = require('moji-toolkit/tables');
const { base64Encode } = require('moji-toolkit/text');

const sample = 'Abc 漢字かなカナｶﾅ丂123';
const fail = (m) => {
  console.error('MISMATCH:', m);
  process.exit(1);
};
const same = (a, b) => a.length === b.length && Array.from(a).every((v, i) => v === b[i]);
const ref = (to) => E.convert(sample, { to, from: 'UNICODE', type: 'array' });

// 全部入りと関数ごとの入口は、同じ 1 つのファイルを指す
if (all.encodeSjis !== encodeSjis) fail('encodeSjis is not the same function');

// TextDecoder が shift_jis に対応しない環境で、関数ごとの入口が投げるエラーは全部入りの TableUnavailableError
// 表は成功したときだけ作り置くので、確かめた後に TextDecoder を戻せば以降の検査に影響しない
const RealTextDecoder = globalThis.TextDecoder;
globalThis.TextDecoder = class extends RealTextDecoder {
  constructor(label, options) {
    if (label !== undefined && label !== 'utf-8' && label !== 'utf-16le')
      throw new RangeError(label);
    super(label, options);
  }
};
try {
  encodeSjis(sample);
  fail('encodeSjis did not throw without tables');
} catch (e) {
  if (!(e instanceof all.TableUnavailableError))
    fail('TableUnavailableError is not the same class');
} finally {
  globalThis.TextDecoder = RealTextDecoder;
}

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

check('before installTables');
installTables();
check('after installTables');
