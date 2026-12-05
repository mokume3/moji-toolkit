---
'moji-toolkit': patch
---

`toHankakuSpace` を速くした。全角スペースを含まない入力では、文字列をそのまま返す（約 54 万字の文で約 4.5 倍）。出力は変わらない
