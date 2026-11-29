---
'moji-toolkit': minor
---

分類 `number` を足し、漢数字と数値を変換する `kanjiToNumber` と `numberToKanji` を加えた。`kanjiToNumber` は「千二百三十四」「二〇二四」「1万2千」「壱萬弐阡」を数値にし、読めない書き方と `Number.MAX_SAFE_INTEGER` を超える値は `NaN` を返す。`numberToKanji` は 0 以上の整数を、単位を使う書き方・数字を並べる書き方・大字のいずれかで漢数字にする（`numberToKanji(12000, { style: 'daiji' })` は `'壱萬弐阡'`）
