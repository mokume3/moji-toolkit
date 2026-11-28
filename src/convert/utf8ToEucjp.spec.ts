import { expect, test } from 'vitest';
import {
  outputContractMismatch,
  utf8RandomMismatch,
  utf8SequencesMismatch,
  utf8ValidMismatch,
} from '../../test/helpers/convert';
import { utf8ToEucjp } from './utf8ToEucjp';

test('utf8ToEucjp は正しい UTF-8（全 BMP と補助面）で一致', () => {
  expect(utf8ValidMismatch(utf8ToEucjp, 'EUCJP')).toBeNull();
});

// CI では 2.3〜4.7 秒かかり、既定の 5 秒の制限に近いので、長めに取る
test(
  'utf8ToEucjp は 2・3 バイトの列のすべてと 4 バイトの列の代表で一致',
  { timeout: 30_000 },
  () => {
    expect(utf8SequencesMismatch(utf8ToEucjp, 'EUCJP')).toBeNull();
  },
);

test('utf8ToEucjp はランダムな入力・途中で切れた列で一致（fallback のすべて、error のメッセージも）', () => {
  expect(utf8RandomMismatch(utf8ToEucjp, 'EUCJP')).toBeNull();
});

test('utf8ToEucjp は末尾で切れた列の error メッセージで足りないバイトを空欄にする', () => {
  expect(() => utf8ToEucjp(Uint8Array.of(0x61, 0xe3, 0x81), { fallback: 'error' })).toThrow(
    'Character cannot be represented: [227, 129, ]',
  );
});

test('utf8ToEucjp は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(utf8ToEucjp)).toBeNull();
});

test('JSDoc の例', () => {
  expect(utf8ToEucjp(new Uint8Array([0xe3, 0x81, 0x82]))).toEqual(new Uint8Array([0xa4, 0xa2]));
});
