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
- Every PR that changes the package needs a changeset (`npm run changeset`).
- Commits and PR titles are conventional commits (`feat:`, `fix:`, `chore:`, ...). PRs are squash-merged, so the PR title becomes the commit title.
- Prettier: double quotes, semicolons, trailing commas (es5), 2 spaces, 120 columns.

## Workflow

When the user reports bugs or change requests, don't start fixing them right away. File each one as a GitHub issue first. Once they're collected, decide together with the user how to tackle them.

Claude Code commands live in `.claude/commands/` (the template's, unchanged), except `/code-review`, which is built into Claude Code:

- `/qa-feature <description>` and `/qa-app`: run before releases.
- `/codebase-audit [path]`: periodic review of code quality, security and scalability.
- `/readme [focus]`: check the README against the code and rewrite it.
- `/seo-audit [pages]`: not used here (there is no site); kept so the commands match the template.
- `/code-review high <PR>`: run after opening a PR, and fix what it finds before calling the PR ready.

Findings we keep from the other commands become issues labelled `P0` (exploitable now or breaks the package), `P1` or `P2`; fixes close them (`Closes #N`). Reports are saved in `docs/codebase-audit.md` and `docs/qa/`.

When you start work on an issue, assign it to the person who asked, before the first commit (`gh api -X POST repos/{owner}/{repo}/issues/{n}/assignees -f 'assignees[]=<login>'`), and put `Closes #N` in the PR body. `.github/workflows/project-status.yml` then moves the issue on the project board.

## Differences from project-template

This repo follows `project-template` (`core/`) and its npm package pattern, not a stack:

- `ci.yml` (job `ci`) and `release.yml` are the ones from `@josefinaestevez/auth`. The bot-opened Version Packages PR gets no CI, so the repo's settings are applied with `apply-repo-settings.sh josefinaestevez/astrology --checks none --allow-actions-prs`.
- `dependabot.yml` also covers `fixtures/next-app`; `.gitignore` and `.prettierignore` add build output.
- `engines.node` is a minimum (`>=22`) for the apps that install it, not the template's `26.x`. The `node-minimum` job in `ci.yml` runs the tests on it; change both together.
