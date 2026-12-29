# @josefinaestevez/astrology

Birth charts, transits, solar returns, synastry and composite charts in TypeScript, with chart wheels for React. For anyone building an astrology app who wants the calculations and the drawing, and their own words.

![A birth chart wheel on a light and a dark page](docs/wheels.png)

- **MIT all the way down.** Positions come from [astronomy-engine](https://github.com/cosinekitty/astronomy) (MIT), not Swiss Ephemeris, which is AGPL or paid. No data files, API keys or network calls.
- **Checked against Swiss Ephemeris.** In the [reference charts](tests/reference-charts.test.ts), planets are within 0.01° and the Ascendant, Midheaven and house cusps within 0.002°.
- **Runs anywhere**: Node, the browser, edge runtimes. A page that only draws a finished chart doesn't load the ephemeris.
- **No text.** It returns data, not interpretations, so you write those in your own voice and language.

It is the engine of [Marea Astrology](https://mareaastrology.com/), taken out so others can use it.

## Stack

- TypeScript (strict), built with tsup to ES modules and type declarations
- astronomy-engine for planet positions, the only dependency
- React 19 and plain SVG for the wheels, optional
- Vitest for tests, Changesets for versions, GitHub Actions to publish to npm

## Install

```bash
npm install @josefinaestevez/astrology
```

It is ESM only. React 19 is needed only for `@josefinaestevez/astrology/react`.

## A birth chart

```ts
import { bigThree, chartView, computeNatalChart, DEFAULT_SETTINGS } from "@josefinaestevez/astrology";

const chart = computeNatalChart({
  birthDate: "1990-03-25",
  birthTime: "03:30", // the clock on the wall there
  timezone: "Europe/Berlin", // IANA zone; historical and summer time are handled
  lat: 52.52,
  lon: 13.405,
});

// `chart` has all six house systems and both lunar nodes. A view picks one of each and puts planets in houses.
const view = chartView(chart, DEFAULT_SETTINGS); // { houseSystem: "placidus", nodeType: "true" }

bigThree(view); // { sun: "Aries", moon: "Pisces", ascendant: "Capricorn" }
view.planets[0]; // { planet: "Sun", sign: "Aries", degreeInSign: 4.14…, longitude, retrograde: false, house: 2 }
view.aspects; // [{ planetA, planetB, aspect: { type, orb } }, …], tightest first
```

`NatalChart` is plain JSON: calculate on the server, send it to the browser, and call `chartView` there to switch house systems at once.

**Without a birth time** the chart is cast for local noon and has no houses or angles. The Moon can then be up to about 7.5° off; `dependsOnBirthTime("Moon")` tells you which results to mark as approximate.

**You find the time zone.** This package doesn't turn a place into coordinates or a zone. [geo-tz](https://github.com/evansiroky/node-geo-tz) does the second on a server. A birth time without a zone throws, because reading it as UTC would give a chart that looks right and is hours off. Dates that don't exist, coordinates that aren't on Earth and a latitude without a longitude throw too, always a `RangeError`, and so do years after 4000. With neither a time nor a zone, the chart is cast for noon UTC.

## The wheels

```tsx
import { ChartWheel } from "@josefinaestevez/astrology/react";

<ChartWheel chart={view} label="Ana's birth chart: Sun in Aries, Moon in Pisces, Capricorn rising" />;
```

`BiWheel` draws two charts on one wheel (`inner`, `outer` and the `aspects` between them), for transits, solar returns and synastry. Both render on the server, take any `<svg>` attribute (`className`, `width`…), and need a `label`. To a screen reader the wheel is one image, so give the positions as text too.

They fit light and dark pages: the default text colours mix in your page's own, so they have at least 4.5:1 contrast on white and on near-black. Set CSS variables to change the colours:

| Variable                                                                  | Default        | Used for                                                                                    |
| ------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------- |
| `--astrology-text`                                                        | `currentColor` | Planets and angles                                                                          |
| `--astrology-surface`                                                     | `Canvas`       | The background behind the glyphs; set it if your page isn't the browser's own white or dark |
| `--astrology-accent`                                                      | `#6b8790`      | Rings, house lines, the outer chart                                                         |
| `--astrology-muted`                                                       | `#7f7f7f`      | House numbers and degrees                                                                   |
| `--astrology-conjunction`, `-sextile`, `-square`, `-trine`, `-opposition` | one hue each   | Aspect lines                                                                                |
| `--astrology-fire`, `-earth`, `-air`, `-water`                            | one hue each   | Sign glyphs                                                                                 |

The signs and planets are text characters, so they use the page's font. Not every device has a font with all of them; if yours must look the same everywhere, load one that does, such as Noto Sans Symbols.

## What else it does

| You want                                                                    | Use                                                                                                                           |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Today's transits, strongest first, with when each starts, is exact and ends | `getTransits(birth, now)`                                                                                                     |
| The chart of someone's year                                                 | `computeSolarReturn(birth, year, place)`, `compareWithBirthChart`                                                             |
| Two people compared                                                         | `computeSynastry(a, b)`, `findAngleContacts`                                                                                  |
| Two people as one chart                                                     | `compositeChart(viewA, viewB)`                                                                                                |
| What stands out                                                             | `keyAspects`, `aspectPatterns` (T-square, grand trine, grand cross), `stelliums`, `hemispheres`, `chartRuler`, `chartBalance` |
| A planet's dignities in a sign                                              | `dignities(planet, sign)`                                                                                                     |
| A chart for any moment and place                                            | `castChart(date, place, timeKnown)`                                                                                           |
| Glyphs and degrees as text                                                  | `PLANET_SYMBOLS`, `SIGN_SYMBOLS`, `toZodiacDegree`, `formatDegree`, `formatOrb`                                               |

House systems: Placidus, Koch, Whole Sign, Equal, Porphyry and Regiomontanus. Placidus and Koch don't exist near the poles; there the chart uses Whole Sign and says so (`houses.fallback`).

## Choices it makes

Astrologers disagree on these, so check that they suit you:

- Tropical zodiac, geocentric positions, Sun to Pluto and the lunar nodes. No sidereal zodiac, Chiron, asteroids or minor aspects.
- Birth chart orbs are 10° with the Sun or Moon and 8° without (7° and 6° for sextiles). Between two charts they are 6° and 5° (4° and 3°), and for transits 3° (2° for sextiles and for Uranus, Neptune and Pluto).
- Rankings (`keyAspects`, transit order and `intensity`) and the synastry themes are Marea's own weighting, not a standard.

If you need more bodies, more house systems or Vedic methods, look at [caelus](https://www.npmjs.com/package/caelus), also MIT.

## Technical decisions

- **astronomy-engine instead of Swiss Ephemeris.** Swiss Ephemeris is the standard, but it is AGPL or paid, and that would pass on to every app using this package. The cost is some precision: planets differ by up to 11″ in the reference charts, far below what a chart shows. House systems and lunar nodes are calculated here.
- **Expected values come from outside.** The reference tests hold Swiss Ephemeris output copied by hand and never regenerated from this code, so a mistake in the calculations can't also be in the expected values. Adding a chart is slower that way.
- **One chart, many views.** `computeNatalChart` works out every house system and both nodes at once, and `chartView` picks from them. The chart is a bigger object, but a page can switch house systems with no request and without loading the ephemeris.
- **Errors instead of guesses.** Dates, times, zones and coordinates that can't be right throw a `RangeError`, because a wrong chart looks as good as a right one. Apps have to handle the error. The exception is clock changes: a time the clocks skipped moves forward by the gap, and a repeated one is read as the earlier of the two.
- **Colours as SVG attributes.** The wheels take CSS variables through `fill` and `stroke`, never inline `style`, so they work under a strict Content Security Policy.

## Development

You need the Node version in `.nvmrc` to work on it. Apps can use Node 22 or later.

```bash
npm install
npm test               # vitest; npm run test:coverage also checks the minimum coverage
npm run lint
npm run format:check   # npm run format fixes
npm run typecheck
npm run build          # dist/
npm run check:package  # packs it and builds a Next.js app with the result (needs network)
```

CI runs all of these on every pull request, and the tests again on Node 22. Every change to the package needs a changeset (`npm run changeset`); merging the "Version Packages" pull request publishes it.

```
src/                The calculations; src/index.ts is the main entry
src/react/          The wheels; src/react.ts is their entry
tests/              Vitest tests, with the Swiss Ephemeris reference charts
fixtures/next-app/  The Next.js app that check:package builds
scripts/            check-package.sh
docs/               Wheel image and the codebase audit
```

## License

[MIT](LICENSE)
