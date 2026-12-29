---
"@josefinaestevez/astrology": minor
---

**Breaking:** the scoring weights and thresholds are no longer exported, so they can be tuned without breaking apps: `ANGLE_WEIGHT`, `ASPECT_WEIGHTS`, `MAX_ASPECT_WEIGHT`, `PLANET_WEIGHTS`, `INTENSITY_SCORES`, `HEMISPHERE_EMPHASIS`, `PATTERN_ORB`, `STELLIUM_SIZE` and `natalAspectScore`. Neither are `CHART_ANGLES` and `findTransitAspect`. The exported lists are `readonly`.
