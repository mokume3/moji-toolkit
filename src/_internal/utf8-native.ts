// 正しい UTF-8 と、孤立サロゲートを含まない文字列に限って、組み込みの TextDecoder / TextEncoder を使う。
// どちらも、正しい入力に対しては encoding.js と同じ結果になる（不正な列や孤立サロゲートの扱いだけが違う）。
// 短い入力では呼び出しの手間や例外のコストのほうが大きいので、一定の長さ以上でだけ使う。
// 組み込みを作れない環境では毎回作り直そうとするが、そうした環境はまれなので、覚えておく手間を省いている。

let fatalDecoder: TextDecoder | undefined;
let encoder: TextEncoder | undefined;

/**
 * 正しい UTF-8 なら復号した文字列を返す（BOM も文字として残す）。不正な列を含むとき、256 バイト未満のとき、
 * TextDecoder が使えないとき（SharedArrayBuffer 上の列を拒む環境を含む）は null。
 * 256 バイト未満では、不正な列で投げる例外のコストが自前の走査を上回る
 */
export function decodeValidUtf8(data: Uint8Array): string | null {
  if (data.length < 256) return null;
  try {
    return (fatalDecoder ??= new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })).decode(
      data,
    );
  } catch {
    return null;
  }
}

/**
 * 孤立サロゲートを含まない文字列なら UTF-8 のバイト列を返す。64 単位未満のとき、
 * `String.prototype.isWellFormed` や TextEncoder が使えないときは null。
 * 64 単位未満では、呼び出しの手間が自前の書き出しを上回る
 */
export function encodeWellFormedUtf8(str: string): Uint8Array | null {
  if (str.length < 64 || !(str as { isWellFormed?: () => boolean }).isWellFormed?.()) return null;
  try {
    return (encoder ??= new TextEncoder()).encode(str);
  } catch {
    return null;
  }
}
