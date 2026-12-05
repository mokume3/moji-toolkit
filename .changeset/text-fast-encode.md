---
'moji-toolkit': patch
---

`urlEncode`・`base64Encode` を速くした。出力を 1 文字ずつ連結せず、バイト列に書いてから組み込みの `TextDecoder` で一度に文字列にする。`base64Encode` は、組み込みの `Uint8Array.prototype.toBase64` があればそれを使う（約 1MB で `urlEncode` は約 9 倍、`base64Encode` は組み込みがあれば約 100 倍、なくても約 6 倍）。出力は変わらない
