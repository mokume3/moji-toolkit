// node モード: ネイティブの TextDecoder の経路を確かめる。
// isolate: false で同じワーカーが前のファイルの状態を引き継ぐため、同梱表の登録や TextDecoder の差し替えが
// 漏れていると、テストは通ったまま別の経路を確かめることになる。ファイルの始めに漏れがないかを確かめる
import { getInstalledTables } from '../src/_internal/tables/registry';

if (getInstalledTables()) {
  throw new Error('前のテストファイルが同梱表を登録したまま後始末していない');
}
function supportsShiftJis(): boolean {
  try {
    return new TextDecoder('shift_jis').encoding === 'shift_jis';
  } catch {
    return false;
  }
}
if (!supportsShiftJis()) {
  throw new Error('前のテストファイルが TextDecoder を差し替えたまま戻していない');
}
