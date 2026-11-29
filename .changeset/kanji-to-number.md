---
'moji-toolkit': minor
---

分類 `number` を足し、漢数字を数値に変える `kanjiToNumber` を加えた。「千二百三十四」「二〇二四」「1万2千」「壱萬弐阡」を読め、読めない書き方と `Number.MAX_SAFE_INTEGER` を超える値は `NaN` を返す
