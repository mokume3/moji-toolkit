// tables プロジェクト専用: setup-tables-mode.ts が実際に効いていることを確認する
import { expect, test } from 'vitest';
import { getInstalledTables } from '../src/_internal/tables/registry';

test('TextDecoder が shift_jis に対応せず、同梱表が登録されている', () => {
  expect(() => new TextDecoder('shift_jis')).toThrow(RangeError);
  expect(getInstalledTables()).toBeDefined();
});
