import type { BytesInput } from '../types';

const tagOf = (x: object): string => Object.prototype.toString.call(x);

/** 入力をバイト列にする。Uint8Array（Buffer 含む）はコピーしない。型の範囲外（文字列・null・数値など）は TypeError */
export function toBytes(input: BytesInput): Uint8Array {
  if (input instanceof Uint8Array) return input;
  if (typeof input !== 'object' || input === null) {
    throw new TypeError(
      'moji-toolkit: expected bytes (Uint8Array, ArrayBuffer or an array of numbers) but got ' +
        (input === null ? 'null' : typeof input) +
        '. To convert a string, use encodeUtf8(str) or stringToCode(str).',
    );
  }
  // 別レルム（vm / iframe）の ArrayBuffer・SharedArrayBuffer も instanceof では判定できないのでタグで見る
  const tag = tagOf(input);
  if (tag === '[object ArrayBuffer]' || tag === '[object SharedArrayBuffer]') {
    return new Uint8Array(input as ArrayBuffer);
  }
  if (tag === '[object DataView]') {
    const v = input as unknown as DataView;
    return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
  }
  return Uint8Array.from(input as ArrayLike<number>);
}

/** 文字列を受け取る関数の引数検査 */
export function assertString(str: unknown): asserts str is string {
  if (typeof str !== 'string') {
    throw new TypeError(
      'moji-toolkit: expected a string but got ' + (str === null ? 'null' : typeof str) + '.',
    );
  }
}

export interface ByteSink {
  buf: Uint8Array;
  len: number;
}

export function createSink(capacity: number): ByteSink {
  return { buf: new Uint8Array(capacity), len: 0 };
}

export function pushByte(s: ByteSink, b: number): void {
  if (s.len === s.buf.length) {
    const next = new Uint8Array(s.buf.length === 0 ? 16 : s.buf.length * 2);
    next.set(s.buf);
    s.buf = next;
  }
  s.buf[s.len++] = b;
}

export function finishSink(s: ByteSink): Uint8Array {
  return s.buf.slice(0, s.len);
}

const CHUNK = 8192;

export function unitsToString(units: Uint16Array, length: number): string {
  if (length <= CHUNK) {
    return String.fromCharCode.apply(null, units.subarray(0, length) as unknown as number[]);
  }
  let out = '';
  for (let i = 0; i < length; i += CHUNK) {
    out += String.fromCharCode.apply(
      null,
      units.subarray(i, Math.min(i + CHUNK, length)) as unknown as number[],
    );
  }
  return out;
}

let utf16leDecoder: TextDecoder | null | undefined;

/**
 * unitsToString と同じ結果を、サロゲートを含まない UTF-16 単位列（SJIS / EUC-JP / JIS の復号結果）に限って
 * より速く返す。UTF-16LE の TextDecoder は孤立サロゲートを U+FFFD に置き換えるので、
 * サロゲートを含みうる列には使わないこと。長い入力かつリトルエンディアンの環境でだけ TextDecoder を使う
 */
export function bmpUnitsToString(units: Uint16Array, length: number): string {
  if (length >= 1024) {
    if (utf16leDecoder === undefined) {
      try {
        utf16leDecoder =
          new Uint8Array(Uint16Array.of(1).buffer)[0] === 1
            ? new TextDecoder('utf-16le', { ignoreBOM: true })
            : null;
      } catch {
        utf16leDecoder = null;
      }
    }
    if (utf16leDecoder) return utf16leDecoder.decode(units.subarray(0, length));
  }
  return unitsToString(units, length);
}
