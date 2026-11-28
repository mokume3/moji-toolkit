// ベンチマーク共通の入力。乱数は固定シードで再現できる
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function range(from: number, to: number): string[] {
  const out: string[] = [];
  for (let c = from; c <= to; c++) out.push(String.fromCharCode(c));
  return out;
}

const hiragana = range(0x3041, 0x3093);
const katakana = range(0x30a1, 0x30f6);
const hankana = range(0xff61, 0xff9f);
const ascii = range(0x20, 0x7e);
// 漢字は Shift_JIS の第 1・第 2 水準（先頭バイト 0x88〜0x9F・0xE0〜0xEA）を TextDecoder で復号して集める。
// SJIS / EUC-JP / JIS のすべてで表せる字だけを使い、フォールバック経路が測定を支配しないようにする
const kanji: string[] = (() => {
  const dec = new TextDecoder('shift_jis');
  const out: string[] = [];
  const leads = [
    ...Array.from({ length: 0x18 }, (_, i) => 0x88 + i),
    ...Array.from({ length: 0xb }, (_, i) => 0xe0 + i),
  ];
  for (const lead of leads) {
    for (let trail = 0x40; trail <= 0xfc; trail++) {
      if (trail === 0x7f) continue;
      const c = dec.decode(Uint8Array.of(lead, trail));
      if (c.length === 1 && /[\u4e00-\u9fff]/.test(c)) out.push(c);
    }
  }
  return out;
})();
const punct = ['、', '。', '「', '」', '・', 'ー', '！', '？'];

/** 漢字 45% / ひらがな 25% / カタカナ 8% / ASCII 12% / 半角カナ 3% / 記号 7% の混在文を targetChars 字作る */
export function japaneseText(targetChars: number, seed = 1): string {
  const r = rng(seed);
  const pick = (a: string[]): string => a[Math.floor(r() * a.length)];
  const parts: string[] = [];
  for (let i = 0; i < targetChars; i++) {
    const x = r();
    if (x < 0.45) parts.push(pick(kanji));
    else if (x < 0.7) parts.push(pick(hiragana));
    else if (x < 0.78) parts.push(pick(katakana));
    else if (x < 0.9) parts.push(pick(ascii));
    else if (x < 0.93) parts.push(pick(hankana));
    else parts.push(pick(punct));
  }
  return parts.join('');
}

/** SJIS で約 1MB になる文字数（平均 1.85 バイト/字） */
export const TEXT_1MB = japaneseText(540_000);

type Fn = () => unknown;

/** moji-toolkit と encoding.js を同じ入力で並べて測る。戻り値は捨てる */
export function compare(
  test: (name: string, fn: (ctx: { bench: any }) => Promise<void>) => void,
  name: string,
  mojiToolkit: Fn,
  oracle: Fn,
): void {
  test(name, async ({ bench }) => {
    await bench.compare(
      bench('moji-toolkit', () => void mojiToolkit()),
      bench('encoding.js', () => void oracle()),
    );
  });
}
