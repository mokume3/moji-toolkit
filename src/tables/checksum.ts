/** 表全体の FNV-1a（各値を下位・上位バイトの順に流す）。生成側と実行側で共用 */
export function checksum(table: Uint16Array): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < table.length; i++) {
    const v = table[i];
    h = Math.imul(h ^ (v & 0xff), 0x01000193);
    h = Math.imul(h ^ (v >>> 8), 0x01000193);
  }
  return h >>> 0;
}
