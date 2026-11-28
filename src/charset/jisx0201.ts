import { assertString } from '../_internal/bytes';

/** JIS X 0201 のローマ字（U+0020〜U+007E と ¥・‾）と片仮名（U+FF61〜U+FF9F）だけか */
export function isJisx0201(str: string): boolean {
  assertString(str);
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (!((c >= 0x20 && c <= 0x7e) || c === 0xa5 || c === 0x203e || (c >= 0xff61 && c <= 0xff9f))) {
      return false;
    }
  }
  return true;
}
