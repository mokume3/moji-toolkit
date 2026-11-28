import { expect, test } from 'vitest';
import {
  outputContractMismatch,
  utf8RandomMismatch,
  utf8SequencesMismatch,
  utf8ValidMismatch,
} from '../../test/helpers/convert';
import { utf8ToJis } from './utf8ToJis';

test('utf8ToJis は正しい UTF-8（全 BMP と補助面）で一致', () => {
  expect(utf8ValidMismatch(utf8ToJis, 'JIS')).toBeNull();
});

// CI では 2.3〜4.7 秒かかり、既定の 5 秒の制限に近いので、長めに取る
test('utf8ToJis は 2・3 バイトの列のすべてと 4 バイトの列の代表で一致', { timeout: 30_000 }, () => {
  expect(utf8SequencesMismatch(utf8ToJis, 'JIS')).toBeNull();
});

test('utf8ToJis はランダムな入力・途中で切れた列で一致（fallback のすべて、error のメッセージも）', () => {
  expect(utf8RandomMismatch(utf8ToJis, 'JIS')).toBeNull();
});

test('utf8ToJis は末尾で切れた列の error メッセージで足りないバイトを空欄にする', () => {
  expect(() => utf8ToJis(Uint8Array.of(0x61, 0xe3, 0x81), { fallback: 'error' })).toThrow(
    'Character cannot be represented: [227, 129, ]',
  );
});

test('utf8ToJis は新しい Uint8Array を返し、入力型を問わない', () => {
  expect(outputContractMismatch(utf8ToJis)).toBeNull();
});

test('JSDoc の例', () => {
  expect(utf8ToJis(new Uint8Array([0xe3, 0x81, 0x82]))).toEqual(
    new Uint8Array([0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42]),
  );
});
