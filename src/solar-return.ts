/**
 * Solar return (revolución solar): the chart for the exact moment each year when the Sun comes
 * back to its natal longitude, cast for the place the person is on that day. Pure calculation.
 *
 * The return moment is found by Newton's method on the Sun's longitude, which moves about one
 * degree a day, so a few steps settle it to well under a second.
 */
import type { BirthData, CrossAspect, NatalChart, Planet, SolarReturnComparison } from "./types.js";
import { PLANET_TO_BODY, buildBirthDate, getEclipticLongitude } from "./ephemeris.js";
import { findNatalAspect } from "./aspects.js";
import { assertDate, assertPlace } from "./checks.js";
import { castChart, computeNatalChart } from "./chart.js";
import { comparisonOrb } from "./orbs.js";

const DAY_MS = 86_400_000;
/** The Sun's mean motion, in degrees a day, which is all Newton's method needs to converge. */
const SUN_DEGREES_PER_DAY = 0.9856;
const TOLERANCE_DEGREES = 1e-6;
const MAX_STEPS = 12;

const sunLongitude = (moment: Date) => getEclipticLongitude(PLANET_TO_BODY.Sun, moment);

/** The shortest signed distance from `from` to `to` along the ecliptic, in (-180, 180]. */
function signedDifference(to: number, from: number): number {
  const diff = ((((to - from) % 360) + 540) % 360) - 180;
  return diff === -180 ? 180 : diff;
}

/**
 * The moment the Sun is back at its natal longitude, nearest the birthday in `year`. It can be a day either
 * side of the birthday, so for one around New Year it may fall just outside `year`. Throws if it doesn't settle.
 */
export function solarReturnMoment(birthMoment: Date, year: number): Date {
  assertDate(birthMoment, "birthMoment");
  if (!Number.isInteger(year)) throw new RangeError(`year must be a whole number: ${year}`);
  const target = sunLongitude(birthMoment);
  const guess = new Date(birthMoment);
  guess.setUTCFullYear(year);
  let time = guess.getTime();
  for (let step = 0; step < MAX_STEPS; step++) {
    const diff = signedDifference(target, sunLongitude(new Date(time)));
    if (Math.abs(diff) < TOLERANCE_DEGREES) return new Date(time);
    time += (diff / SUN_DEGREES_PER_DAY) * DAY_MS;
  }
  throw new Error(`Solar return for ${year} did not converge`);
}

/**
 * The year (as solarReturnMoment takes it) of the latest solar return that has happened: usually this
 * year's if the birthday has passed, otherwise last year's. The years either side count too: the
 * return of a birthday on 1 January can come on 31 December, and the other way round.
 */
export function currentSolarReturnYear(birthMoment: Date, now: Date = new Date()): number {
  assertDate(now, "now");
  const year = now.getUTCFullYear();
  return [year + 1, year, year - 1].find((candidate) => solarReturnMoment(birthMoment, candidate) <= now) ?? year - 2;
}

export interface SolarReturn {
  year: number;
  /** The exact return moment, as a UTC ISO timestamp. */
  moment: string;
  /** The chart cast for the return moment and place. */
  chart: NatalChart;
  /** True when the birth time is unknown, so the natal Sun, and the moment, are only close. */
  approximate: boolean;
}

/**
 * The solar return for `year`, cast for `place` (where the person is on their birthday; usually
 * the birthplace or where they live). Without a place, or without a birth time, the chart has planets but no
 * angles or houses: the moment is then up to half a day off, and the Ascendant goes all the way round in a day.
 */
export function computeSolarReturn(
  birthData: BirthData,
  year: number,
  place: { lat: number; lon: number } | null
): SolarReturn {
  // Checked here too, since a place isn't used without a birth time.
  if (place) assertPlace(place.lat, place.lon);
  const moment = solarReturnMoment(buildBirthDate(birthData), year);
  return {
    year,
    moment: moment.toISOString(),
    chart: castChart(moment, birthData.birthTime ? place : null, Boolean(birthData.birthTime)),
    approximate: !birthData.birthTime,
  };
}

/**
 * Aspects from each return planet to each birth planet, with the comparison orbs, tightest first.
 * The return Sun always sits exactly on the birth Sun, by definition, so that pair is left out.
 */
export function findCrossAspects(
  returnPlanets: { planet: Planet; longitude: number }[],
  natalPlanets: { planet: Planet; longitude: number }[]
): CrossAspect[] {
  const aspects: CrossAspect[] = [];
  for (const r of returnPlanets) {
    for (const n of natalPlanets) {
      if (r.planet === "Sun" && n.planet === "Sun") continue;
      const aspect = findNatalAspect(r, n, comparisonOrb);
      if (!aspect) continue;
      aspects.push({
        id: `return-${r.planet}-${aspect.type}-natal-${n.planet}`,
        returnPlanet: r.planet,
        natalPlanet: n.planet,
        aspect,
      });
    }
  }
  return aspects.sort((x, y) => x.aspect.orb - y.aspect.orb);
}

/** The birth chart for `birthData` and the aspects `returnChart` makes to it. */
export function compareWithBirthChart(birthData: BirthData, returnChart: NatalChart): SolarReturnComparison {
  const natal = computeNatalChart(birthData);
  return { natal, aspects: findCrossAspects(returnChart.planets, natal.planets) };
}
