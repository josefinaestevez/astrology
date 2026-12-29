# @josefinaestevez/astrology

## 0.2.0

### Minor Changes

- 9dd8e38: **Breaking:** orbs are exact instead of rounded to 0.1°, so aspects are really sorted tightest first and scores use the real orb. Show them with `formatOrb`, which rounds. An aspect just over 8° no longer counts toward a pattern.
- 9dd8e38: **Breaking:** the scoring weights and thresholds are no longer exported, so they can be tuned without breaking apps: `ANGLE_WEIGHT`, `ASPECT_WEIGHTS`, `MAX_ASPECT_WEIGHT`, `PLANET_WEIGHTS`, `INTENSITY_SCORES`, `HEMISPHERE_EMPHASIS`, `PATTERN_ORB`, `STELLIUM_SIZE` and `natalAspectScore`. Neither are `CHART_ANGLES` and `findTransitAspect`. The exported lists are `readonly`.

### Patch Changes

- 176a107: Signs come from the exact longitude: `bigThree`, `chartRuler`, `stelliums`, `chartBalance` and `aspectPatterns` no longer put a planet in the last half arcminute of a sign in the next one. `toZodiacDegree` cuts the minutes instead of rounding them, so about half of the positions it shows go down by one minute.
- 176a107: `currentSolarReturnYear` gives the latest return that has happened for birthdays around New Year too, where the return can fall just outside its year.
- deb13ad: Input that can't be right always throws a `RangeError`: invalid dates (which threw a bare string), a solar return year that isn't a whole number, dates after the year 4000 (which took seconds to calculate), coordinates that aren't on Earth when there is no birth time, and a latitude without a longitude. `longitudeToPosition` brings any longitude into 0–360 instead of returning no sign.
- 11a6367: The wheels' default text colours (degrees, house numbers, signs and the outer chart) mix in the page's text colour, so they have at least 4.5:1 contrast on white and on near-black. Colours you set with `--astrology-*` are used as they are.
- 9171aeb: `findNatalAspect` and `findNatalAspects` accept longitudes over 360°, as the rest of the package does.
- 176a107: `computeSolarReturn` leaves out the angles and houses when the birth time is unknown, even with a place. The return moment is then up to half a day off, so they were arbitrary.

## 0.1.0

### Minor Changes

- c510b04: First release: birth charts (planets, lunar nodes, six house systems, aspects, patterns, dignities, balance), transits with timing, solar returns, synastry and composite charts, and `ChartWheel` and `BiWheel` React components in `./react`.
