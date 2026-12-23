# CLAUDE.md

`@josefinaestevez/astrology`: astrology calculations and React SVG chart wheels, extracted from Marea Astrology. See `README.md`.

## Commands

```sh
npm install
npm run build          # tsup, unbundled ESM and types
npm test               # vitest run
npm run test:coverage  # fails below the thresholds in vitest.config.mts
npm run typecheck
npm run lint
npm run format:check   # npm run format fixes
npm run check:package  # pack, publint, attw, then build fixtures/next-app against the tarball (needs network)
```

After changing `fixtures/next-app/package.json`, run `npm install --package-lock-only --ignore-scripts` there.

## Structure

- `src/index.ts`: the "." entry, calculations and data only. `src/react.ts`: the "./react" entry (`src/react/`).
- `src/ephemeris.ts`, `houses.ts` and `nodes.ts` are the only modules that import `astronomy-engine`. Modules a browser uses to show a finished chart (`view`, `overview`, `balance`, `aspect-patterns`, `composite`, the wheels) must not import them; `check:package` fails if the ephemeris reaches the fixture's browser bundle.
- `tests/reference-charts.test.ts`: Swiss Ephemeris output copied by hand. Never regenerate expected values from this package.

## Conventions

- No interpretation text, in any language: that belongs to the apps.
- Relative imports use `.js` extensions (ESM).
- The wheels set colours as SVG attributes with CSS variables, never `style` (a strict CSP blocks it), and round coordinates (server and browser must render the same).
- Input that can't be right throws a `RangeError`; it never falls back silently.
- Conventional Commits. Every PR that changes the package needs a changeset (`npm run changeset`).
- Findings from the commands in `.claude/commands/` become issues labelled `P0`, `P1` or `P2`; fixes close them (`Closes #N`).
