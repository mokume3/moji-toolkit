import { describe, expect, test } from 'vitest';
import { buildJis0208BaseFromTextDecoder } from '../src/_internal/tables/base';
import { buildJis0212BaseFromTextDecoder } from '../src/_internal/tables/base-0212';
import { getInstalledTables } from '../src/_internal/tables/registry';
import { installTables } from '../src/tables';
import { restoreInstalledTablesAfterEach } from './helpers/tables';

restoreInstalledTablesAfterEach();

describe('installTables', () => {
  test('installTables 後の基底表は TextDecoder から作ったものと完全に一致', () => {
    installTables();
    const t = getInstalledTables()!;
    expect(t.jis0208).toEqual(buildJis0208BaseFromTextDecoder());
    expect(t.jis0212).toEqual(buildJis0212BaseFromTextDecoder());
  });

  test('2 回呼んでも同じ表のまま（再展開しない）', () => {
    installTables();
    const a = getInstalledTables()!;
    installTables();
    expect(getInstalledTables()).toBe(a);
  });
});
