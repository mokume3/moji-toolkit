---
'moji-toolkit': patch
---

`encodeEucjp`・`encodeJis`・`utf8ToEucjp`・`utf8ToJis` を少し速くした。逆引き表に JIS の 2 バイトを直接持たせ、1 文字ごとの区点の計算をなくした（約 1MB で `encodeEucjp` は約 10%、`encodeJis` は約 6%）。JIS X 0212 を含むデコードで表を作る初回のコストも減った。出力は変わらない
