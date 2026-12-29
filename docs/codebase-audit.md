# Codebase audit: @josefinaestevez/astrology 0.1.0

2026-12-29, commit `31ffc26`. Analysis only: nothing was changed. "Reproduced" means the problem was run against the built package.

## 1. Snapshot

TypeScript 6 (strict), one runtime dependency (`astronomy-engine`), optional React 19, tsup, Vitest, Changesets. About 3,100 lines of source and 2,600 of tests (242 tests, 99% line coverage). There is no site, server, database or sign-in: it is a calculation library with two SVG components.

The code is clean, small and well explained, and the astronomy is checked against Swiss Ephemeris. The problems are at the edges: a rule for rounding what is shown leaks into the astrology, one chart shows houses the package says it leaves out, and invalid input is handled three different ways. The package was published today and Marea hasn't switched to it, so behaviour can still change cheaply.

What an interviewer would notice first:

1. **Good:** the reference tests, copied by hand from an independent ephemeris, with stated tolerances.
2. **Good:** the split between calculating and drawing, checked on every build by looking in a real Next.js browser bundle.
3. **Bad:** `bigThree(chart).sun` and `chart.planets[0].sign` can name different signs for the same Sun (A1).

## 2. Findings

| ID  | Area        | Finding                                                                   | Location                                                                                      | Severity | Effort |
| --- | ----------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------- | ------ |
| A1  | Correctness | A planet in the last half arcminute of a sign is reported in the next     | `src/format.ts:11`, `src/overview.ts:12`, `src/balance.ts:21`, `src/aspect-patterns.ts`       | High     | S      |
| A2  | Correctness | A solar return without a birth time has an arbitrary Ascendant and houses | `src/solar-return.ts` (`computeSolarReturn`)                                                  | High     | S      |
| A3  | Correctness | `currentSolarReturnYear` is wrong around New Year birthdays               | `src/solar-return.ts` (`currentSolarReturnYear`)                                              | Med      | S      |
| A4  | Errors      | Invalid input throws a bare string, is ignored, or gives no sign          | `src/transits.ts`, `src/houses.ts`, `src/solar-return.ts`, `src/chart.ts`, `src/ephemeris.ts` | Med      | S      |
| A5  | API         | Orbs are rounded to 0.1° in the data, before sorting and scoring          | `src/aspects.ts`, `src/transits.ts`, `src/angle-contacts.ts`, `src/chart.ts`                  | Med      | M      |
| A6  | Access.     | Default text colours are under the contrast minimum on white              | `src/react/shared.tsx`                                                                        | Med      | S      |
| A7  | CI          | Node 22 is promised but only Node 26 is tested                            | `package.json` (`engines`), `.github/workflows/ci.yml`                                        | Med      | S      |
| A8  | API         | 100 runtime exports, including Marea's scoring weights                    | `src/index.ts`                                                                                | Low      | S      |
| A9  | Readability | Repeated angle helpers and comments left over from the app                | several, see below                                                                            | Low      | S      |

## 3. Details

### A1. The sign changes half an arcminute early

`toZodiacDegree` rounds to the arcminute, so 29°59′45″ Pisces becomes 0°00′ Aries. That is a choice about how to show a number, but `bigThree`, `chartRuler`, `stelliums`, `chartBalance` and `aspectPatterns` all take the sign from it, while `planet.sign` uses the real longitude.

Reproduced: for a birth on 1990-03-20 at 21:12 UTC the Sun is at 359.9958°. `planets[0].sign` is `"Pisces"` and `bigThree().sun` is `"Aries"`. For the Sun it lasts about 12 minutes at each sign change. Over 20,000 moments across 90 years, 35 (about 1 in 570) had at least one planet affected; the Ascendant adds more.

Why it matters: the Sun sign is the one result everybody checks, and astrology software truncates here. The two answers also contradict each other in one chart. Marea has the same code.

Fix: take signs from the longitude and truncate the displayed degree, so it never crosses into the next sign.

```ts
// before
const totalMinutes = ((Math.round(longitude * 60) % 21_600) + 21_600) % 21_600;
// after
const totalMinutes = Math.floor(normalizeDegrees(longitude) * 60 + 1e-9);
```

Displayed minutes go down by one for about half of all positions. The test that expects the rounding changes on purpose.

### A2. Houses for a moment nobody knows

Without a birth time the natal Sun is only known to about half a degree, so the return moment can be off by up to 12 hours. The Ascendant goes round the whole zodiac in 24. `computeSolarReturn` still passes the place to `castChart`, and returns angles and houses.

Reproduced: `birthTime: undefined` with a place gives an Ascendant, a Midheaven, houses and a "stellium in house 1", in a chart with `birthTimeKnown: false`. The README and the `NatalChart` type both say angles and houses are absent without a birth time. `bigThree` hides the Ascendant, but `ChartWheel`, `stelliums` and `hemispheres` use the houses.

Fix:

```ts
chart: castChart(moment, birthData.birthTime ? place : null, Boolean(birthData.birthTime)),
```

Marea currently shows these houses with an "approximate" note, so its page would lose them for people without a birth time.

### A3. The wrong solar year around New Year

`solarReturnMoment(birth, year)` starts from the birthday in `year`, and the Sun can come back a day either side. For someone born on 1 January the "1993" return is on 31 December 1992; for 31 December, the "1991" return is on 1 January 1992. `currentSolarReturnYear` only compares this year's with last year's.

Reproduced: born 1990-01-01 00:30 UTC, at 1992-12-31 18:51 UTC it returns 1992, though the next return happened an hour earlier. Born 1990-12-31 23:30 UTC, at 1992-01-01 04:15 it returns 1991, whose return is still an hour ahead.

Fix: check next year's, this year's and last year's, and take the latest that has happened. Say in the JSDoc that `year` is the birthday's year, and that the moment can fall just outside it.

### A4. Invalid input is handled three ways

The convention in `CLAUDE.md` is a `RangeError`, never a silent fallback. Reproduced:

| Input                                                        | What happens                                       |
| ------------------------------------------------------------ | -------------------------------------------------- |
| `getTransits(birth, new Date(NaN))`                          | throws a bare string from astronomy-engine         |
| `computeSolarReturn(birth, NaN, null)`                       | throws the same bare string                        |
| `computeAnglesAndHouses(new Date(NaN), …)`                   | throws the same bare string                        |
| `computeSolarReturn(birth, 2026.7, null)`                    | accepted, read as 2026                             |
| `computeNatalChart` with `lat: 999` and no birth time        | ignored                                            |
| `computeNatalChart` with a birth time and `lat` but no `lon` | a chart with no houses, and no error               |
| `longitudeToPosition("Sun", 360)` or a negative longitude    | `sign: undefined`, although the type says it's set |

A thrown string has no `message` or stack, and `error instanceof Error` is false, so an app's error handling misses it. The README also says impossible coordinates throw.

Fix: one `assertDate` and one `assertPlace` used by every public entry point, an integer check on `year`, and `normalizeDegrees` in `longitudeToPosition`. Also document that a birth with no time and no zone is read as noon UTC; the README only mentions local noon.

### A5. Orbs lose precision in the data

`Math.round(orb * 10) / 10` runs when an aspect is found. "Tightest first" is then a sort on rounded values, so 0.04° and 0.01° tie and keep their input order, and the scores and the 8° pattern limit use the rounded number. Someone using the package can't get the real orb back.

Fix: keep the exact orb in the data and round in `formatOrb`, which already does. It changes values that people read, so it is cheapest before Marea switches. Apps must then format orbs rather than print them, and Marea's saved readings would mix both.

### A6. Default colours are hard to read on white

Measured against white; small text needs 4.5:1.

| Default                                | Used for                             | On white    | On `#121212` |
| -------------------------------------- | ------------------------------------ | ----------- | ------------ |
| `#7f7f7f` muted                        | degrees and house numbers, 9 to 10px | 4.00        | 4.68         |
| `#6b8790` accent                       | the outer chart's glyphs             | 3.82        | 4.90         |
| Fire, earth, air, water at 85% opacity | sign glyphs, 15px                    | 2.88 – 3.18 | 3.66 – 4.03  |

The text alternative covers screen readers, not people with low vision. No single grey reaches 4.5 on both pages; `#757575` gives about 4.6 on white and 4.1 on `#121212`.

Fix: use `light-dark()` in the defaults, which follows the page's `color-scheme` as `Canvas` already does, and drop the opacity on sign glyphs. Check browser support in SVG attributes first; the fallback is slightly darker defaults.

### A7. Node 22 is promised, not tested

`engines.node` is `>=22` and CI only runs `.nvmrc` (26). All 242 tests pass on Node 22.24 today, so nothing is broken, but an API newer than 22 would get through: `@types/node` is 26 too.

Fix: run the tests on Node 22 and 26 in CI. In the same change, pin `ci.yml`'s two actions by commit, as `release.yml` does.

### A8. The public API is wider than it needs to be

Everything in `src/index.ts` is a promise. `HEAVY`, `ANGLE_WEIGHT`, `MAX_ASPECT_WEIGHT`, `PLANET_WEIGHTS`, `TRANSIT_PLANET_WEIGHTS` and `INTENSITY_SCORES` are Marea's tuning, and exporting them makes a small adjustment a breaking change. Several exported arrays (`NATAL_PLANETS`, `ZODIAC_SIGNS`, `HOUSE_SYSTEM_IDS`) can also be modified by whoever imports them.

Fix: list what Marea imports, keep that and what the README documents, stop exporting the rest, and make the arrays `readonly`.

### A9. Small leftovers

- The angle between two longitudes is written five times: `separation` in `aspects.ts`, `transits.ts` and `angle-contacts.ts`, `arc` in `transit-timing.ts`, and inline in `findNodeContacts`. Only some handle values over 360°. One `separation` in `angles.ts` is enough.
- `ASPECT_ANGLES` in `transit-timing.ts` repeats `NATAL_ASPECT_ANGLES`.
- `MAIN_THEMES` in `transit-rank.ts` isn't used.
- Comments still describe the app: "readings saved earlier", "a Moderate card", "without another request". Two point at `src/ephemeris.ts` for transit orbs that live in `transit-rank.ts`.

## 4. Quick wins

A2 (one line), A1, A3, A4, A7.

## 5. Security summary

- 🟢 Secrets and config: none in the code or in a search of the git history; `.env*` is ignored.
- 🟡 Dependencies: `npm audit` finds 0 vulnerabilities, and `release.yml` pins its actions and publishes with provenance. `ci.yml` uses version tags for two GitHub actions, with read-only permissions (A7).
- ➖ Authentication and authorization: no accounts, sessions or database.
- 🟡 Untrusted input: birth data is validated, with the gaps in A4. No HTML is injected, and React escapes labels.
- ➖ Browser hardening: no site. The wheels use no inline styles, so they work under a strict CSP.
- 🟢 Errors and data exposure: nothing is logged or sent anywhere. Rate limits don't apply.

## 6. Strengths

- Expected values come from Swiss Ephemeris, not from the package, with the observed differences written down.
- Hard time cases are handled and tested: clock changes, skipped and repeated hours, historical offsets with seconds.
- Polar latitudes fall back to Whole Sign and say so.
- The package is tested as people install it: packed, linted and built in a Next.js app.
- The wheels render on the server, round coordinates so the browser agrees, and require a text label.
- Scale isn't a concern: a birth chart takes about 1 ms and a day's transits 20 to 50 ms. Caching positions inside `getTransits` was measured and saves too little to add.

UI states, forms and navigation don't apply here.

## 7. Proposed plan

1. **Correct results** (A1, A2, A3): `fix:`, released as 0.1.1 or 0.2.0.
2. **Consistent errors** (A4): `fix:`.
3. **Settle the API before Marea switches** (A5, A8): `feat!:`, 0.2.0.
4. **Colours** (A6): `fix:`.
5. **CI and tidying** (A7, A9): `ci:` and `refactor:`.
