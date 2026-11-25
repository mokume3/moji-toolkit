import type { BytesInput } from '../types';

/** 入力をバイト列にする。Uint8Array（Buffer 含む）はコピーしない */
export function toBytes(input: BytesInput): Uint8Array {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  return Uint8Array.from(input as ArrayLike<number>);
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
