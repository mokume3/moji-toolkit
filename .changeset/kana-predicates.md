---
'moji-toolkit': minor
---

かなの種類を判定する `isHiragana`・`isKatakana`・`isHankana` を足した。文字列のすべての文字がひらがな・全角カタカナ・半角カタカナなら `true` を返す。空白や中黒など、ほかに許したい文字は `allow` で足せる（`isKatakana('ヤマダ　タロウ', { allow: '　' })`）
