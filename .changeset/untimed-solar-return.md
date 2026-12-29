---
"@josefinaestevez/astrology": patch
---

`computeSolarReturn` leaves out the angles and houses when the birth time is unknown, even with a place. The return moment is then up to half a day off, so they were arbitrary.
