---
"@josefinaestevez/astrology": minor
---

The wheels' default text colours (degrees, house numbers, signs and the outer chart) have at least 4.5:1 contrast on light and dark pages. They use `light-dark()`, so a dark page must set `color-scheme: dark` (or `light dark`), or the `--astrology-*` variables. Browsers from before mid-2024 show them in black.
