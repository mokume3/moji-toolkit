---
'moji-toolkit': minor
---

JIS の漢字の水準を判定する `isJisLevel1`・`isJisLevel2` を足した。文字列のすべての文字が第 1 水準（16〜47 区）・第 2 水準までの漢字なら `true` を返す。`isJisLevel2` は既定で第 1 水準の漢字も含め、`{ only: true }` で第 2 水準の漢字だけにする。かなや空白など、ほかに許したい文字は `allow` で足せる（`isJisLevel2('山田　凜', { allow: '　' })`）
