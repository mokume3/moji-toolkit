---
'moji-toolkit': minor
---

分類 `kana` に、かなとローマ字を変換する `kanaToRomaji` と `romajiToKana` を加えた。`kanaToRomaji` はひらがなとカタカナをヘボン式（既定）か訓令式（`{ system: 'kunrei' }`）のローマ字にする（`kanaToRomaji('しんぶん')` は `'shinbun'`、`kanaToRomaji('ふじさん', { system: 'kunrei' })` は `'huzisan'`）。`romajiToKana` はヘボン式・訓令式・IME の書き方を読み、ひらがなにする（`romajiToKana('konnichiha')` は `'こんにちは'`）。
