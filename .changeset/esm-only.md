---
'moji-toolkit': minor
---

CommonJS のビルド（`.cjs`・`.d.cts`）をやめ、ESM だけを提供する。CommonJS からは Node.js の require(esm) で `require('moji-toolkit')` のまま読み込める。対応する Node.js を 20.19 以上（22 系は 22.12 以上）に上げる
