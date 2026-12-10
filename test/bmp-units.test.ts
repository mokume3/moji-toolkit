import { afterEach, describe, expect, test, vi } from 'vitest';
import { eucjpDecodeTable, sjisDecodeTable } from '../src/_internal/tables/views';
import { eucjp0212DecodeTable, jis0212DecodeTable } from '../src/_internal/tables/views-0212';
import { allBmpString, oracleDecode, oracleEncode } from './helpers/oracle';
import { restoreInstalledTablesAfterEach } from './helpers/tables';

// bmpUnitsToString（UTF-16LE の TextDecoder）は復号結果にサロゲートと U+FEFF が無いことを前提にしている
describe('復号表にサロゲートと U+FEFF がない', () => {
  const tables: [string, () => Uint16Array][] = [
    ['sjisDecodeTable', sjisDecodeTable],
    ['eucjpDecodeTable', eucjpDecodeTable],
    ['eucjp0212DecodeTable', eucjp0212DecodeTable],
    ['jis0212DecodeTable', jis0212DecodeTable],
  ];
  for (const [name, get] of tables) {
    test(name, () => {
      const bad = get().filter((v) => (v >= 0xd800 && v <= 0xdfff) || v === 0xfeff);
      expect(bad.length).toBe(0);
    });
  }
});

describe('TextDecoder が使えなくても長い入力を復号できる', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });
  restoreInstalledTablesAfterEach();

  const str = allBmpString().replace(/[^ぁ-ヶ一-鿿｡-ﾟ -~]/g, '');
  const cases = [
    ['SJIS', 'decodeSjis', '../src/encoding/decodeSjis'],
    ['EUCJP', 'decodeEucjp', '../src/encoding/decodeEucjp'],
    ['JIS', 'decodeJis', '../src/encoding/decodeJis'],
  ] as const;

  for (const mode of ['未定義', 'コンストラクタが例外を投げる'] as const) {
    for (const [code, fn] of cases) {
      test(`${fn}: TextDecoder が${mode}`, async () => {
        const bytes = oracleEncode(str, code);
        expect(bytes.length).toBeGreaterThan(1024);
        const expected = oracleDecode(bytes, code);

        vi.resetModules();
        const { installTables } = await import('../src/tables');
        installTables();
        vi.stubGlobal(
          'TextDecoder',
          mode === '未定義'
            ? undefined
            : class {
                constructor() {
                  throw new Error('TextDecoder unavailable');
                }
              },
        );
        const mod = (await import(cases.find((c) => c[0] === code)![2])) as Record<
          string,
          (b: Uint8Array) => string
        >;
        expect(mod[fn](bytes)).toBe(expected);
      });
    }
  }
});
