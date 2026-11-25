import E from 'encoding-japanese';
import { describe, test } from 'vitest';
import { decodeSjis, encodeSjis } from '../dist/index.mjs';
import { compare, TEXT_1MB } from './data';

// 表の構築（初回コスト）を測定から除くため、先に 1 回呼ぶ
const bytes = encodeSjis(TEXT_1MB);
decodeSjis(bytes);
E.convert(TEXT_1MB, { to: 'SJIS', from: 'UNICODE', type: 'arraybuffer' });
E.convert(bytes, { to: 'UNICODE', from: 'SJIS', type: 'string' });

describe('SJIS 約 1MB', () => {
  compare(
    test,
    'encode',
    () => encodeSjis(TEXT_1MB),
    () => E.convert(TEXT_1MB, { to: 'SJIS', from: 'UNICODE', type: 'arraybuffer' }),
  );
  compare(
    test,
    'decode',
    () => decodeSjis(bytes),
    () => E.convert(bytes, { to: 'UNICODE', from: 'SJIS', type: 'string' }),
  );
});
