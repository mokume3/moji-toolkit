import { afterEach, expect, test, vi } from 'vitest';
import {
  oracleDecodeView,
  oracleEncodeView,
  type DecodeView,
  type EncodeView,
} from '../scripts/oracle-views';
import { checksum } from '../src/_internal/tables/checksum';
import {
  eucPointer,
  pointerToEuc,
  pointerToSjis,
  sjisPointer,
} from '../src/_internal/tables/pointer';
import { TableUnavailableError } from '../src/index';

afterEach(() => {
  delete (globalThis as any)[Symbol.for('moji-toolkit.tables.v1')];
  vi.unstubAllGlobals();
  vi.resetModules();
});

const oracleCache = new Map<string, Uint16Array>();
function oracle(view: DecodeView | EncodeView): Uint16Array {
  let t = oracleCache.get(view);
  if (!t) {
    t = view.endsWith('Encode')
      ? oracleEncodeView(view as EncodeView)
      : oracleDecodeView(view as DecodeView);
    oracleCache.set(view, t);
  }
  return t;
}

/** 長さと全要素が一致することを確かめる（不一致は先頭 20 件を添字付きで表示） */
function expectSameTable(actual: Uint16Array, expected: Uint16Array): void {
  expect(actual.length).toBe(expected.length);
  const diffs: string[] = [];
  for (let i = 0; i < expected.length && diffs.length < 20; i++) {
    if (actual[i] !== expected[i]) diffs.push(`${i}: ${actual[i]} !== ${expected[i]}`);
  }
  expect(diffs).toEqual([]);
}

async function getter(name: string): Promise<() => Uint16Array> {
  const views: Record<string, unknown> = {
    ...(await import('../src/_internal/tables/views')),
    ...(await import('../src/_internal/tables/views-0212')),
  };
  return views[name] as () => Uint16Array;
}

/** shift_jis / euc-jp などを作ろうとすると RangeError を投げる TextDecoder に差し替える */
function stubUnsupportedTextDecoder(): void {
  const Real = TextDecoder;
  vi.stubGlobal(
    'TextDecoder',
    class extends Real {
      constructor(l?: string, o?: TextDecoderOptions) {
        if (l && l !== 'utf-8') throw new RangeError('unsupported');
        super(l, o);
      }
    },
  );
}

test.each(['sjis', 'eucjp', 'jis', 'eucjp0212', 'jis0212'])(
  '%sDecodeTable は正解ビューと一致',
  async (v) => {
    const table = (await getter(`${v}DecodeTable`))();
    expectSameTable(table, oracle(`${v}Decode` as DecodeView));
  },
);

test.each(['sjis', 'eucjp', 'jis'])('%sEncodeTable は正解ビューと一致', async (v) => {
  const table = (await getter(`${v}EncodeTable`))();
  expectSameTable(table, oracle(`${v}Encode` as EncodeView));
});

test('sjisEncodeBytesTable は正解ビューのポインタを SJIS の 2 バイトにした表', async () => {
  const pointers = oracle('sjisEncode');
  const expected = pointers.map((v) => {
    if (v === 0) return 0;
    const [lead, trail] = pointerToSjis(v - 1);
    return (lead << 8) | trail;
  });
  expectSameTable((await getter('sjisEncodeBytesTable'))(), expected);
});

test('jisCodeEncodeTable は正解ビューのポインタを JIS の 2 バイト（0212 は 0x8000 付き）にした表', async () => {
  const expected = oracle('eucjpEncode').map((v) => {
    if (v === 0) return 0;
    const [b1, b2] = pointerToEuc((v & 0x4000 ? v & 0x3fff : v) - 1);
    return (v & 0x4000 ? 0x8000 : 0) | ((b1 - 0x80) << 8) | (b2 - 0x80);
  });
  expectSameTable((await getter('jisCodeEncodeTable'))(), expected);
});

// ブラウザモードでは vi.resetModules が効かず、モジュールのキャッシュ済みの表が使われるため Node のみ
test.skipIf(typeof window !== 'undefined')(
  'TextDecoder が日本語に対応していないと unsupported エラー',
  async () => {
    stubUnsupportedTextDecoder();
    const { sjisDecodeTable } = await import('../src/_internal/tables/views');
    expect(() => sjisDecodeTable()).toThrow(
      expect.objectContaining({
        name: 'TableUnavailableError',
        reason: 'unsupported',
        view: 'sjisDecode',
      }),
    );
    const { eucjp0212DecodeTable } = await import('../src/_internal/tables/views-0212');
    expect(() => eucjp0212DecodeTable()).toThrow(
      expect.objectContaining({
        name: 'TableUnavailableError',
        reason: 'unsupported',
        view: 'eucjp0212Decode',
      }),
    );
  },
);

test.skipIf(typeof window !== 'undefined')(
  'TextDecoder が日本語に対応していないと isJisx0208・isJisLevel1・isJisLevel2 は unsupported エラー、isJisx0201 は動く',
  async () => {
    stubUnsupportedTextDecoder();
    const { isJisLevel1, isJisLevel2, isJisx0201, isJisx0208 } = await import('../src/index');
    const unsupported = expect.objectContaining({
      name: 'TableUnavailableError',
      reason: 'unsupported',
    });
    expect(() => isJisx0208('あ')).toThrow(unsupported);
    expect(() => isJisLevel1('山')).toThrow(unsupported);
    expect(() => isJisLevel2('凜')).toThrow(unsupported);
    expect(() => isJisLevel2('凜', { only: true })).toThrow(unsupported);
    expect(isJisx0201('abc')).toBe(true);
  },
);

// かなの種類の判定は範囲の比較だけなので、表を作れない環境でも installTables() なしで動く（README の約束）
test.skipIf(typeof window !== 'undefined')(
  'TextDecoder が日本語に対応していなくても isHiragana・isKatakana・isHankana は動く',
  async () => {
    stubUnsupportedTextDecoder();
    const { isHankana, isHiragana, isKatakana } = await import('../src/index');
    expect(isHiragana('ひらがな')).toBe(true);
    expect(isKatakana('カタカナ')).toBe(true);
    expect(isHankana('ｶﾀｶﾅ')).toBe(true);
  },
);

test.skipIf(typeof window !== 'undefined')(
  'TextDecoder が違う表を出すと checksum-mismatch エラー',
  async () => {
    // shift_jis のときだけ 0x88 0x9F（亜 U+4E9C）を別の文字（一 U+4E00）にずらす
    const Real = TextDecoder;
    vi.stubGlobal(
      'TextDecoder',
      class extends Real {
        decode(input?: AllowSharedBufferSource, options?: TextDecodeOptions): string {
          const s = super.decode(input, options);
          return this.encoding === 'shift_jis' ? s.replace(/亜/g, '一') : s;
        }
      },
    );
    const { sjisDecodeTable } = await import('../src/_internal/tables/views');
    expect(() => sjisDecodeTable()).toThrow(
      expect.objectContaining({
        name: 'TableUnavailableError',
        reason: 'checksum-mismatch',
        view: 'sjisDecode',
      }),
    );
  },
);

test('一括デコードの区切りが揃わないエンジンでは 1 つずつデコードし直して同じ基底表を作る', async () => {
  const { buildJis0208BaseFromTextDecoder } = await import('../src/_internal/tables/base');
  const { buildJis0212BaseFromTextDecoder } = await import('../src/_internal/tables/base-0212');
  const expected0208 = buildJis0208BaseFromTextDecoder()!;
  const expected0212 = buildJis0212BaseFromTextDecoder()!;
  let single = 0;
  const Real = TextDecoder;
  vi.stubGlobal(
    'TextDecoder',
    class extends Real {
      decode(input?: AllowSharedBufferSource, options?: TextDecodeOptions): string {
        const s = super.decode(input, options);
        if ((input as Uint8Array).length > 3) return s + '\n'; // 一括のときだけ区切りを 1 つ増やす
        single++;
        return s;
      }
    },
  );
  expectSameTable(buildJis0208BaseFromTextDecoder()!, expected0208);
  expectSameTable(buildJis0212BaseFromTextDecoder()!, expected0212);
  expect(single).toBe(11280 + 8836);
});

test.skipIf(typeof window !== 'undefined')(
  '失敗はキャッシュされず、後から登録した表で成功する',
  async () => {
    const { buildJis0208BaseFromTextDecoder } = await import('../src/_internal/tables/base');
    const { buildJis0212BaseFromTextDecoder } = await import('../src/_internal/tables/base-0212');
    const jis0208 = buildJis0208BaseFromTextDecoder()!;
    const jis0212 = buildJis0212BaseFromTextDecoder()!;
    stubUnsupportedTextDecoder();
    const { sjisDecodeTable } = await import('../src/_internal/tables/views');
    const { eucjpEncodeTable } = await import('../src/_internal/tables/views-0212');
    expect(() => sjisDecodeTable()).toThrow(expect.objectContaining({ reason: 'unsupported' }));
    expect(() => eucjpEncodeTable()).toThrow(expect.objectContaining({ reason: 'unsupported' }));

    const { setInstalledTables } = await import('../src/_internal/tables/registry');
    setInstalledTables({ jis0208, jis0212 });
    expectSameTable(sjisDecodeTable(), oracle('sjisDecode'));
    expectSameTable(eucjpEncodeTable(), oracle('eucjpEncode'));
  },
);

test('JIS の getter は EUC-JP と同じビューを返す', async () => {
  for (const [jis, euc] of [
    ['jisDecodeTable', 'eucjpDecodeTable'],
    ['jis0212DecodeTable', 'eucjp0212DecodeTable'],
    ['jisEncodeTable', 'eucjpEncodeTable'],
  ]) {
    expect((await getter(jis))()).toBe((await getter(euc))());
  }
});

test('EUC-JP / JIS の 0208 デコードビューは区点 1〜94 の 8836 要素', async () => {
  expect((await getter('eucjpDecodeTable'))().length).toBe(8836);
  expect((await getter('sjisDecodeTable'))().length).toBe(11280);
});

test('2 回目以降は同じインスタンスを返す', async () => {
  for (const name of [
    'sjisDecodeTable',
    'sjisEncodeTable',
    'sjisEncodeBytesTable',
    'eucjp0212DecodeTable',
    'jisEncodeTable',
    'jisCodeEncodeTable',
  ]) {
    const get = await getter(name);
    expect(get()).toBe(get());
  }
});

test('登録先は globalThis の Symbol.for("moji-toolkit.tables.v1") で、登録済みの基底表が優先される', async () => {
  const jis0208 = new Uint16Array(11280);
  const jis0212 = new Uint16Array(8836);
  const { setInstalledTables, getInstalledTables } =
    await import('../src/_internal/tables/registry');
  expect(getInstalledTables()).toBeUndefined();
  setInstalledTables({ jis0208, jis0212 });
  expect((globalThis as any)[Symbol.for('moji-toolkit.tables.v1')]).toEqual({ jis0208, jis0212 });
  const { getJis0208Base } = await import('../src/_internal/tables/base');
  const { getJis0212Base } = await import('../src/_internal/tables/base-0212');
  expect(getJis0208Base()).toBe(jis0208);
  expect(getJis0212Base()).toBe(jis0212);
});

test('ポインタの計算は SJIS / EUC-JP の全 2 バイトで往復する', () => {
  let count = 0;
  for (let lead = 0; lead <= 0xff; lead++) {
    for (let trail = 0; trail <= 0xff; trail++) {
      const p = sjisPointer(lead, trail);
      const valid =
        ((lead >= 0x81 && lead <= 0x9f) || (lead >= 0xe0 && lead <= 0xfc)) &&
        trail >= 0x40 &&
        trail <= 0xfc &&
        trail !== 0x7f;
      if (!valid) {
        expect(p).toBe(-1);
        continue;
      }
      expect(pointerToSjis(p)).toEqual([lead, trail]);
      count++;
    }
  }
  expect(count).toBe(11280);
  for (let b1 = 0; b1 <= 0xff; b1++) {
    for (let b2 = 0; b2 <= 0xff; b2++) {
      const p = eucPointer(b1, b2);
      if (b1 < 0xa1 || b1 > 0xfe || b2 < 0xa1 || b2 > 0xfe) expect(p).toBe(-1);
      else expect(pointerToEuc(p)).toEqual([b1, b2]);
    }
  }
  expect(eucPointer(0xfe, 0xfe)).toBe(8835);
});

test('deriveEncode は小さいポインタを優先し、既存の値を上書きしない', async () => {
  const { deriveEncode } = await import('../src/_internal/tables/base');
  const into = new Uint16Array(65536);
  into[0x3000] = 7;
  deriveEncode(Uint16Array.from([0, 0x4e00, 0x4e01, 0x4e00, 0x3000]), 0x4000, into);
  expect([into[0x4e00], into[0x4e01], into[0x3000], into[0]]).toEqual([0x4002, 0x4003, 7, 0]);
});

test('deriveEncode は pointerOffset を足した絶対ポインタを入れる', async () => {
  const { deriveEncode } = await import('../src/_internal/tables/base');
  const into = new Uint16Array(65536);
  const decode = Uint16Array.from([0x4e00, 0, 0x4e01]);
  deriveEncode(decode.subarray(2), 0, into, 2);
  expect(into[0x4e01]).toBe(3);
  deriveEncode(decode.subarray(0, 2), 0x4000, into);
  expect(into[0x4e00]).toBe(0x4001);
});

test('EUC-JP のエンコード導出は 0208 の 1〜88 区 → 0212 → 0208 の 89〜94 区の順', async () => {
  const { deriveEucjpEncode } = await import('../src/_internal/tables/base-0212');
  const d0208 = new Uint16Array(8836);
  const d0212 = new Uint16Array(8836);
  d0208[8271] = 0x4e00; // 88 区の最後
  d0212[0] = 0x4e00;
  d0212[1] = 0x4e01;
  d0208[8272] = 0x4e01; // 89 区の最初
  d0208[8835] = 0x4e02; // 94 区の最後
  const t = deriveEucjpEncode(d0208, d0212);
  expect([t[0x4e00], t[0x4e01], t[0x4e02]]).toEqual([8272, 0x4000 | 2, 8836]);
});

test('checksum は FNV-1a（下位・上位バイトの順）', () => {
  expect(checksum(new Uint16Array(0))).toBe(0x811c9dc5);
  // 'a' (0x61) と 0x00 を流した FNV-1a 32bit
  let h = 0x811c9dc5;
  h = Math.imul(h ^ 0x61, 0x01000193);
  h = Math.imul(h ^ 0x00, 0x01000193);
  expect(checksum(Uint16Array.of(0x61))).toBe(h >>> 0);
  expect(checksum(Uint16Array.of(0x0061))).not.toBe(checksum(Uint16Array.of(0x6100)));
});

test('TableUnavailableError は公開され、移行先を案内するメッセージを持つ', () => {
  const e = new TableUnavailableError('sjisDecode', 'unsupported');
  expect(e).toBeInstanceOf(Error);
  expect(e.name).toBe('TableUnavailableError');
  expect(e.message).toBe(
    'moji-toolkit: conversion table "sjisDecode" is unavailable (unsupported). Call installTables() from "moji-toolkit/tables" once before converting.',
  );
});
