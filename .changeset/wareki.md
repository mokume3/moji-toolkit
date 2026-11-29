---
'moji-toolkit': minor
---

分類 `date` を足し、和暦と西暦の年月日を変換する `parseWareki` と `toWareki` を加えた。`parseWareki` は「令和6年11月29日」「R6.11.29」「平成元年」「令和六年十一月」を `{ year, month, day }` にし、元号が始まる前の日付や読めない書き方は `null` を返す。`toWareki` は西暦の年月日を和暦で書く（`toWareki({ year: 2024, month: 11, day: 29 })` は `'令和6年11月29日'`）。
