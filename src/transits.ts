/** Transits: aspects between the planets now and those of a birth chart. */
import type { AspectType, BirthData, Planet, PlanetPosition, Transit, TransitResult } from "./types.js";
import {
  NATAL_PLANETS,
  PLANET_TO_BODY,
  TRANSIT_PLANETS,
  buildBirthDate,
  getEclipticLongitude,
  isRetrograde,
  longitudeToPosition,
} from "./ephemeris.js";
import { assertDate } from "./checks.js";
import { computeAnglesAndHouses } from "./houses.js";
import { NATAL_ASPECT_ANGLES } from "./orbs.js";
import { rankTransits, transitIntensity, transitOrb } from "./transit-rank.js";
import { transitTiming } from "./transit-timing.js";

/** The angle between two longitudes, 0–180. */
function separation(lon1: number, lon2: number): number {
  let diff = Math.abs(lon1 - lon2);
  if (diff > 180) diff = 360 - diff;
  return diff;
}

/**
 * The transit's aspect, if any, within the orbs of `planet`, the transiting planet (the Sun's by default).
 * They are much tighter than a birth chart's (transitOrb): a transit is felt around the days it's exact.
 */
export function findTransitAspect(lon1: number, lon2: number, planet: Planet = "Sun") {
  const diff = separation(lon1, lon2);
  for (const [type, angle] of Object.entries(NATAL_ASPECT_ANGLES) as [AspectType, number][]) {
    const orb = Math.abs(diff - angle);
    if (orb <= transitOrb(planet, type)) {
      return { type, orb: Math.round(orb * 10) / 10 };
    }
  }
  return null;
}

/**
 * The aspects the sky at `now` makes to a birth chart's planets, Sun to Saturn, each with its strength
 * and timing, most important first.
 */
export function getTransits(birthData: BirthData, now: Date = new Date()): TransitResult {
  assertDate(now, "now");
  const birthDate = buildBirthDate(birthData);

  // Natal and current (transiting) positions, each marked retrograde or not
  const positionsAt = (planets: Planet[], date: Date): PlanetPosition[] =>
    planets.map((planet) => ({
      ...longitudeToPosition(planet, getEclipticLongitude(PLANET_TO_BODY[planet], date)),
      retrograde: isRetrograde(planet, date),
    }));
  const natalPositions = positionsAt(NATAL_PLANETS, birthDate);
  const currentPositions = positionsAt(TRANSIT_PLANETS, now);

  // Find all active aspects between transiting and natal planets
  const transits: Transit[] = [];

  for (const current of currentPositions) {
    for (const natal of natalPositions) {
      const aspect = findTransitAspect(current.longitude, natal.longitude, current.planet);
      if (!aspect) continue;

      const id = `${current.planet}-${aspect.type}-${natal.planet}`;
      transits.push({
        id,
        transitPlanet: current.planet,
        natalPlanet: natal.planet,
        aspect,
        intensity: transitIntensity(
          { transitPlanet: current.planet, natalPlanet: natal.planet, aspect },
          Boolean(birthData.birthTime)
        ),
        transitPosition: current,
        natalPosition: natal,
        timing: transitTiming(
          current.planet,
          natal.longitude,
          aspect.type,
          transitOrb(current.planet, aspect.type),
          now,
          (date) => getEclipticLongitude(PLANET_TO_BODY[current.planet], date)
        ),
      });
    }
  }

  // The houses need the birth time and the place, as in the birth chart (computeNatalChart).
  const { birthTime, timezone, lat, lon } = birthData;
  const housesKnown = Boolean(birthTime) && timezone != null && lat != null && lon != null;

  const frame = housesKnown ? computeAnglesAndHouses(birthDate, lat, lon) : null;

  return {
    transits: rankTransits(transits, Boolean(birthTime)),
    natalPositions,
    currentPositions,
    calculatedFor: now.toISOString(),
    ...(frame && {
      natalHouses: frame.houses,
      natalAngles: { ascendant: frame.ascendant, midheaven: frame.midheaven },
    }),
  };
}
