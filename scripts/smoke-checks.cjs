// smoke.mjs（import で読み込む）と smoke.cjs（require で読み込む）に共通の検査。読み込み方だけが違うので、検査の中身はここに 1 つだけ置く。
// ESM からも import できるよう CJS で書く
const { spawnSync } = require('node:child_process');

const same = (a, b) => a.length === b.length && Array.from(a).every((v, i) => v === b[i]);

/**
 * ビルド成果物が encoding.js と同じ結果を返すことを確かめる。食い違えば終了コード 1 で終える
 *
 * @param {object} p
 * @param {string} p.format - 表示用の読み込み方（`ESM` か `CJS`。どちらも同じ ESM のビルドを読み込む）
 * @param {string} p.self - 呼び出し元のスクリプトのパス（表がない状態の検査を、別のプロセスで動かし直すのに使う）
 * @param {any} p.E - encoding-japanese
 * @param {Record<string, any>} p.all - 全部入りの入口（`moji-toolkit`）
 * @param {Record<string, any>} p.fn - 検査する関数（関数ごと・分類ごとの入口から読み込んだもの）
 * @param {[string, unknown, unknown][]} p.sameEntries - [名前, 関数ごとの入口の関数, 分類の入口の関数]
 */
module.exports = function runSmoke({ format, self, E, all, fn, sameEntries }) {
  const sample = 'Abc 漢字かなカナｶﾅ丂123';
  const fail = (m) => {
    console.error(`MISMATCH (${format}):`, m);
    process.exit(1);
  };
  const ref = (to) => E.convert(sample, { to, from: 'UNICODE', type: 'array' });

  function check(label) {
    const sjis = fn.encodeSjis(sample);
    if (!same(sjis, ref('SJIS'))) fail(`${label} encodeSjis`);
    if (!same(fn.encodeEucjp(sample), ref('EUCJP'))) fail(`${label} encodeEucjp`);
    const jis = Uint8Array.from(ref('JIS'));
    const jisStr = E.convert(Array.from(jis), { to: 'UNICODE', from: 'JIS', type: 'string' });
    if (fn.decodeJis(jis) !== jisStr) fail(`${label} decodeJis`);
    const sjisStr = E.convert(Array.from(sjis), { to: 'UNICODE', from: 'SJIS', type: 'string' });
    if (fn.decodeSjis(sjis) !== sjisStr) fail(`${label} decodeSjis`);
    if (fn.detect(sjis) !== E.detect(Array.from(sjis))) fail(`${label} detect`);
    const utf8 = E.convert(Array.from(sjis), { to: 'UTF8', from: 'SJIS', type: 'array' });
    if (!same(fn.sjisToUtf8(sjis), utf8)) fail(`${label} sjisToUtf8`);
    if (fn.isSjis(sjis) !== (E.detect(Array.from(sjis), ['SJIS']) === 'SJIS'))
      fail(`${label} isSjis`);
    if (!fn.isJisx0208('山田') || fn.isJisx0208('ABC')) fail(`${label} isJisx0208`);
    if (fn.toHiraganaCase(sample) !== E.toHiraganaCase(sample)) fail(`${label} toHiraganaCase`);
    if (fn.base64Encode(sjis) !== E.base64Encode(Array.from(sjis))) fail(`${label} base64Encode`);
    console.log(`ok ${format} ${label} (node ${process.version})`);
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
      fn.encodeSjis(sample);
      fail('encodeSjis did not throw without tables');
    } catch (e) {
      if (!(e instanceof all.TableUnavailableError))
        fail('TableUnavailableError is not the same class');
    }
    // moji-toolkit/tables で登録した表を、関数ごとの入口の関数が使う
    fn.installTables();
    check('after installTables without TextDecoder support');
  } else {
    // 全部入りと関数ごとの入口は、同じ 1 つのファイルを指す
    if (all.encodeSjis !== fn.encodeSjis) fail('encodeSjis is not the same function');
    // 関数ごとの入口は、分類の入口と同じ関数を指す
    for (const [name, direct, viaCategory] of sameEntries)
      if (direct !== viaCategory) fail(`${name} per-function entry is not the same function`);
    check('before installTables');
    fn.installTables();
    check('after installTables');
    // 表は一度作ると作り置かれるため、表がない状態からの検査は別のプロセスで行う
    const r = spawnSync(process.execPath, [self, '--without-decoder'], { stdio: 'inherit' });
    if (r.status !== 0) fail('run without TextDecoder support');
  }
};
