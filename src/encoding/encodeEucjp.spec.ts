import { afterEach, describe, expect, test, vi } from 'vitest';
import { describeJisFamilyEncode, stubTextDecoderToThrow } from '../../test/helpers/encoding';
import { decodeEucjp } from './decodeEucjp';
import { encodeEucjp } from './encodeEucjp';

// encoding.js との一致の検査は JIS と共通（test/helpers/encoding.ts）
describeJisFamilyEncode('EUCJP', encodeEucjp, decodeEucjp);

describe('表の遅延生成', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  test('EUC-JP: ASCII と半角カナだけなら表を作らない', async () => {
    stubTextDecoderToThrow();
    const mod = await import('./encodeEucjp');
    expect(Array.from(mod.encodeEucjp('abcｱ'))).toEqual([0x61, 0x62, 0x63, 0x8e, 0xb1]);
  });
});
