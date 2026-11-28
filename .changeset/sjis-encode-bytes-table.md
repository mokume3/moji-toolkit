---
'moji-toolkit': patch
---

`encodeSjis` と `utf8ToSjis` を速くした。逆引き表に SJIS の 2 バイトを直接持たせ、1 文字ごとの計算をなくした（約 1MB で `encodeSjis` は約 2.2 倍、`utf8ToSjis` は約 1.9 倍）。表を作る初回のコストも少し減った。出力は変わらない
