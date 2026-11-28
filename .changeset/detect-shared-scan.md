---
'moji-toolkit': patch
---

`detect` を速くした。UTF32・UTF16・BINARY の判定の全体の走査を 1 回にまとめ、UTF8 の判定は長い入力で組み込みの `TextDecoder` を使う（約 1MB で UTF-8 の入力は約 2.3 倍、SJIS の入力は約 1.4 倍）。結果は変わらない
