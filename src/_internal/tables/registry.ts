/** moji-toolkit/tables が登録する基底表 */
export interface InstalledTables {
  jis0208: Uint16Array;
  jis0212: Uint16Array;
}

// ESM 版と CJS 版、重複インストールの間でも共有するため globalThis に置く
const KEY = Symbol.for('moji-toolkit.tables.v1');

export function getInstalledTables(): InstalledTables | undefined {
  return (globalThis as Record<symbol, InstalledTables | undefined>)[KEY];
}

export function setInstalledTables(t: InstalledTables): void {
  (globalThis as Record<symbol, InstalledTables | undefined>)[KEY] = t;
}
