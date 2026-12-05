---
'moji-toolkit': patch
---

`decodeUtf16`・`decodeUtf16be`・`decodeUtf16le` を速くした。孤立サロゲートを含まない 256 バイト以上の偶数長の入力は、組み込みの `TextDecoder` で復号する（約 1MB で約 4.4〜5.5 倍）。孤立サロゲートを含む入力や奇数長の入力はこれまでどおり自前で復号し、出力は変わらない
