---
'moji-toolkit': patch
---

かな変換（`toHankakuCase`・`toZenkakuCase`・`toHiraganaCase`・`toKatakanaCase`・`toHankanaCase`・`toZenkanaCase`）を速くした。孤立サロゲートを含まない長い入力では、結果を組み込みの `TextDecoder` で文字列にする（約 1MB で 1.3〜1.7 倍）。出力は変わらない
