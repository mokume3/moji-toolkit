// tables モード: TextDecoder が utf-8 / utf-16le 以外に対応しない環境を再現し、同梱表を登録する
import { installTables } from '../src/tables/install';

const RealTextDecoder = globalThis.TextDecoder;

class LimitedTextDecoder extends RealTextDecoder {
  constructor(label?: string, options?: TextDecoderOptions) {
    if (label !== undefined && label !== 'utf-8' && label !== 'utf-16le') {
      throw new RangeError(`The "${label}" encoding is not supported`);
    }
    super(label, options);
  }
}

globalThis.TextDecoder = LimitedTextDecoder as typeof TextDecoder;
installTables();
