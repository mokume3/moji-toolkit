---
'moji-toolkit': patch
---

UTF-8 の変換を速くした。正しい UTF-8 の入力と、孤立サロゲートを含まない文字列では、組み込みの `TextDecoder` / `TextEncoder` を使う（`decodeUtf8` は約 4 倍、`encodeUtf8` は約 7 倍、`utf8ToSjis` などは約 1.6 倍、`sjisToUtf8` などは約 1.5 倍）。出力は変わらない
