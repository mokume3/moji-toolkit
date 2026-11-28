import { afterEach, describe, expect, test, vi } from 'vitest';
import { describeJisFamilyEncode, stubTextDecoderToThrow } from '../../test/helpers/encoding';
import { decodeJis } from './decodeJis';
import { encodeJis } from './encodeJis';

// encoding.js との一致の検査は EUC-JP と共通（test/helpers/encoding.ts）
describeJisFamilyEncode('JIS', encodeJis, decodeJis);

describe('表の遅延生成', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  test('JIS: ASCII と半角カナだけなら表を作らない', async () => {
    stubTextDecoderToThrow();
    const mod = await import('./encodeJis');
    expect(Array.from(mod.encodeJis('aｱ'))).toEqual([
      0x61, 0x1b, 0x28, 0x49, 0x31, 0x1b, 0x28, 0x42,
    ]);
  });
});
