---
'moji-toolkit': patch
---

`toKatakanaCase` を速くした。`toHiraganaCase` と同じく、漢字・かな・英字が混ざる文で予測の外れやすい分岐を減らした（約 54 万字の文で約 1.7 倍）。出力は変わらない
