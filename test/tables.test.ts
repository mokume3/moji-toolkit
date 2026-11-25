import { afterEach, expect, test, vi } from 'vitest';
import { oracleDecodeView, oracleEncodeView, type DecodeView, type EncodeView } from '../scripts/oracle-views';
import { JisxTableUnavailableError } from '../src/index';
import { checksum } from '../src/tables/checksum';
import { eucPointer, pointerToEuc, pointerToSjis, sjisPointer } from '../src/tables/pointer';

afterEach(() => {
  delete (globalThis as any)[Symbol.for('jisx.tables.v1')];
  vi.unstubAllGlobals();
  vi.resetModules();
});

const oracleCache = new Map<string, Uint16Array>();
function oracle(view: DecodeView | EncodeView): Uint16Array {
  let t = oracleCache.get(view);
  if (!t) {
    t = view.endsWith('Encode') ? oracleEncodeView(view as EncodeView) : oracleDecodeView(view as DecodeView);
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
  const views: Record<string, unknown> = { ...(await import('../src/tables/views')), ...(await import('../src/tables/views-0212')) };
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

test.each(['sjis', 'eucjp', 'jis', 'eucjp0212', 'jis0212'])('%sDecodeTable は正解ビューと一致', async (v) => {
  const table = (await getter(`${v}DecodeTable`))();
  expectSameTable(table, oracle(`${v}Decode` as DecodeView));
});

test.each(['sjis', 'eucjp', 'jis'])('%sEncodeTable は正解ビューと一致', async (v) => {
  const table = (await getter(`${v}EncodeTable`))();
  expectSameTable(table, oracle(`${v}Encode` as EncodeView));
});

test('TextDecoder が日本語に対応していないと unsupported エラー', async () => {
  stubUnsupportedTextDecoder();
  const { sjisDecodeTable } = await import('../src/tables/views');
  expect(() => sjisDecodeTable()).toThrow(
    expect.objectContaining({ name: 'JisxTableUnavailableError', reason: 'unsupported', view: 'sjisDecode' }),
  );
  const { eucjp0212DecodeTable } = await import('../src/tables/views-0212');
  expect(() => eucjp0212DecodeTable()).toThrow(
    expect.objectContaining({ name: 'JisxTableUnavailableError', reason: 'unsupported', view: 'eucjp0212Decode' }),
  );
});

test('TextDecoder が違う表を出すと checksum-mismatch エラー', async () => {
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
  const { sjisDecodeTable } = await import('../src/tables/views');
  expect(() => sjisDecodeTable()).toThrow(
    expect.objectContaining({ name: 'JisxTableUnavailableError', reason: 'checksum-mismatch', view: 'sjisDecode' }),
  );
});

test('一括デコードの区切りが揃わないエンジンでは 1 つずつデコードし直して同じ基底表を作る', async () => {
  const { buildJis0208BaseFromTextDecoder } = await import('../src/tables/base');
  const { buildJis0212BaseFromTextDecoder } = await import('../src/tables/base-0212');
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

test('失敗はキャッシュされず、後から登録した表で成功する', async () => {
  const { buildJis0208BaseFromTextDecoder } = await import('../src/tables/base');
  const { buildJis0212BaseFromTextDecoder } = await import('../src/tables/base-0212');
  const jis0208 = buildJis0208BaseFromTextDecoder()!;
  const jis0212 = buildJis0212BaseFromTextDecoder()!;
  stubUnsupportedTextDecoder();
  const { sjisDecodeTable } = await import('../src/tables/views');
  const { eucjpEncodeTable } = await import('../src/tables/views-0212');
  expect(() => sjisDecodeTable()).toThrow(expect.objectContaining({ reason: 'unsupported' }));
  expect(() => eucjpEncodeTable()).toThrow(expect.objectContaining({ reason: 'unsupported' }));

  const { setInstalledTables } = await import('../src/tables/registry');
  setInstalledTables({ jis0208, jis0212 });
  expectSameTable(sjisDecodeTable(), oracle('sjisDecode'));
  expectSameTable(eucjpEncodeTable(), oracle('eucjpEncode'));
});

test('2 回目以降は同じインスタンスを返す', async () => {
  for (const name of ['sjisDecodeTable', 'sjisEncodeTable', 'eucjp0212DecodeTable', 'jisEncodeTable']) {
    const get = await getter(name);
    expect(get()).toBe(get());
  }
});

test('登録先は globalThis の Symbol.for("jisx.tables.v1") で、登録済みの基底表が優先される', async () => {
  const jis0208 = new Uint16Array(11280);
  const jis0212 = new Uint16Array(8836);
  const { setInstalledTables, getInstalledTables } = await import('../src/tables/registry');
  expect(getInstalledTables()).toBeUndefined();
  setInstalledTables({ jis0208, jis0212 });
  expect((globalThis as any)[Symbol.for('jisx.tables.v1')]).toEqual({ jis0208, jis0212 });
  const { getJis0208Base } = await import('../src/tables/base');
  const { getJis0212Base } = await import('../src/tables/base-0212');
  expect(getJis0208Base()).toBe(jis0208);
  expect(getJis0212Base()).toBe(jis0212);
});

test('ポインタの計算は SJIS / EUC-JP の全 2 バイトで往復する', () => {
  let count = 0;
  for (let lead = 0; lead <= 0xff; lead++) {
    for (let trail = 0; trail <= 0xff; trail++) {
      const p = sjisPointer(lead, trail);
      const valid = ((lead >= 0x81 && lead <= 0x9f) || (lead >= 0xe0 && lead <= 0xfc)) && trail >= 0x40 && trail <= 0xfc && trail !== 0x7f;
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
  const { deriveEncode } = await import('../src/tables/base');
  const into = new Uint16Array(65536);
  into[0x3000] = 7;
  deriveEncode(Uint16Array.from([0, 0x4e00, 0x4e01, 0x4e00, 0x3000]), 0x4000, into);
  expect([into[0x4e00], into[0x4e01], into[0x3000], into[0]]).toEqual([0x4002, 0x4003, 7, 0]);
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

test('JisxTableUnavailableError は公開され、移行先を案内するメッセージを持つ', () => {
  const e = new JisxTableUnavailableError('sjisDecode', 'unsupported');
  expect(e).toBeInstanceOf(Error);
  expect(e.name).toBe('JisxTableUnavailableError');
  expect(e.message).toBe(
    'jisx: conversion table "sjisDecode" is unavailable (unsupported). Call installTables() from "jisx/tables" once before converting.',
  );
});
