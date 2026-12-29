---
"@josefinaestevez/astrology": patch
---

Input that can't be right always throws a `RangeError`: invalid dates (which threw a bare string), a solar return year that isn't a whole number, dates after the year 4000 (which took seconds to calculate), coordinates that aren't on Earth when there is no birth time, and a latitude without a longitude. `longitudeToPosition` brings any longitude into 0–360 instead of returning no sign.
