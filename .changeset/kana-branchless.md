---
'moji-toolkit': patch
---

`toHankanaCase`・`toHiraganaCase` を速くした。漢字・かな・英字が混ざる文で予測の外れやすい分岐を減らし、`toHankanaCase` は濁音・半濁音も 1 回の表引きで変える（約 54 万字の文で約 2.2〜2.3 倍）。`toHiraganaCase` は出力の確保を入力と同じ長さから始め、「ヷヸヹヺ」が出てきたときだけ広げる。出力は変わらない
