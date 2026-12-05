---
'moji-toolkit': patch
---

`urlDecode`・`base64Decode` を速くした。16 進・Base64 の文字の値を表で引き、`urlDecode` は 2 桁とも 16 進の文字のときは `Number.parseInt` を呼ばない（約 1MB で `urlDecode` は約 4.7 倍、`base64Decode` は約 2.9 倍）。不正なエスケープの読み方を含め、出力は変わらない
