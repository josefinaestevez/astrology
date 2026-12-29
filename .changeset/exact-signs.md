---
"@josefinaestevez/astrology": patch
---

Signs come from the exact longitude: `bigThree`, `chartRuler`, `stelliums`, `chartBalance` and `aspectPatterns` no longer put a planet in the last half arcminute of a sign in the next one. `toZodiacDegree` cuts the minutes instead of rounding them, so about half of the positions it shows go down by one minute.
