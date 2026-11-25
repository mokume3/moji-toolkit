// Node 20 でビルド成果物（CJS）が動くことを確かめるスモークテスト
const E = require('encoding-japanese');
const { decodeJis, decodeSjis, detect, encodeEucjp, encodeSjis } = require('../dist/index.cjs');
const { installTables } = require('../dist/tables.cjs');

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
  console.log(`ok ${label} (node ${process.version})`);
}

check('before installTables');
installTables();
check('after installTables');
