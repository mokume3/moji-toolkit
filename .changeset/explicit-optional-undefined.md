---
'moji-toolkit': patch
---

オプションの型（`EncodeOptions`・`Utf16EncodeOptions`・`JisCharsetOptions`）の省略可能なプロパティに `| undefined` を明示。TypeScript の `exactOptionalPropertyTypes` を有効にしていても、`{ fallback: value }` のように undefined になりうる値をそのまま渡せる
