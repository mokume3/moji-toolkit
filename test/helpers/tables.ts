import { afterEach, beforeEach } from 'vitest';

const KEY = Symbol.for('moji-toolkit.tables.v1');

/**
 * 同梱表の登録を、各テストの前の状態に戻す。
 * 登録先は globalThis なので、vi.resetModules では消えない。node・tables プロジェクトは isolate: false で
 * 同じワーカーが次のファイルに状態を引き継ぐため、テストの中で installTables() を呼ぶファイルはこれを使う。
 * tables プロジェクトでは setup が登録した表を残す必要があるので、消すのではなく前の値に戻す
 */
export function restoreInstalledTablesAfterEach(): void {
  const g = globalThis as Record<symbol, unknown>;
  let saved: unknown;
  beforeEach(() => {
    saved = g[KEY];
  });
  afterEach(() => {
    if (saved === undefined) delete g[KEY];
    else g[KEY] = saved;
  });
}
