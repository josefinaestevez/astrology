#!/usr/bin/env bash
# Checks the package the way apps install it: packs it with `npm pack`, lints the tarball with
# publint and attw, checks that drawing a chart doesn't load the ephemeris, then installs the tarball
# into a throwaway copy of fixtures/next-app and type-checks and builds that Next.js app.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

cd "$root"

echo "==> Packing (runs the build via prepack)"
npm pack --pack-destination "$work"
tarball="$(ls "$work"/*.tgz)"

echo "==> publint"
npx --no-install publint run "$tarball" --strict

echo "==> attw"
# ESM-only package: the esm-only profile skips the node10 and node16 (from CJS)
# resolutions, where `require()` of an ESM file is the expected result.
npx --no-install attw "$tarball" --profile esm-only

echo "==> Fixture app (fixtures/next-app)"
# Copied outside the repo so its install can't touch the root lockfile or resolve
# anything from the root node_modules. Its own lockfile pins every dependency but
# the package under test; scripts are off because nothing in it needs them and
# the Release workflow shouldn't run third-party install scripts.
app="$work/next-app"
cp -R "$root/fixtures/next-app" "$app"
rm -rf "$app/node_modules" "$app/.next" "$app/next-env.d.ts"
cd "$app"
npm ci --ignore-scripts --no-audit --no-fund
npm install --no-save --ignore-scripts --no-audit --no-fund "$tarball"
npm run typecheck
NEXT_TELEMETRY_DISABLED=1 npm run build

echo "==> Checking the browser bundle"
# The fixture's client component imports chartView from "." and the wheel from "./react". Its bundle must
# hold the wheel's code and none of astronomy-engine's.
if ! grep -rqF -- "--astrology-surface" .next/static; then
  echo "error: the wheel is missing from the browser bundle" >&2
  exit 1
fi
# An error message of its own, which minifying keeps (its function names don't survive).
if grep -rqF "Value is not a finite number" .next/static; then
  echo "error: astronomy-engine reached the browser bundle of a page that only draws a chart" >&2
  exit 1
fi

echo "Package check passed."
