/**
 * Synastry: two birth charts compared, each planet of the first person's against each planet
 * of the second's, with the same orbs as a solar return read against the birth chart (tighter than
 * within one chart, since every pair is compared). Each aspect is given a theme so a page can
 * group them.
 */
import type { AspectType, BirthData, Planet, SynastryAspect, SynastryReading, SynastryTheme } from "./types.js";
import { computeNatalChart, findNatalAspect } from "./chart.js";
import { HEAVY } from "./aspect-weight.js";
import { comparisonOrb } from "./orbs.js";

/** Every theme. */
export const SYNASTRY_THEMES: readonly SynastryTheme[] = ["attraction", "communication", "support", "friction"];

const HARD: AspectType[] = ["square", "opposition"];
const EASY: AspectType[] = ["trine", "sextile"];

/** The planet `planet` is paired with in an aspect between `a` and `b`, if it is in it. */
const partner = (a: Planet, b: Planet, planet: Planet) => (a === planet ? b : b === planet ? a : null);

/**
 * The theme an aspect between two people's planets is usually read under, as a rough guide:
 * - communication: Mercury, the planet of talking and thinking, is involved;
 * - attraction: Venus with Mars, the Sun, the Moon or Venus; the Sun with the Moon; and Mars with the
 *   Sun or Moon when the aspect is a meeting or an easy one (a hard Mars contact reads as friction);
 * - otherwise by the aspect: squares and oppositions are friction, trines and sextiles support, and a
 *   conjunction is support unless Mars, Saturn, Uranus or Pluto is in it.
 */
export function synastryTheme(a: Planet, b: Planet, type: AspectType): SynastryTheme {
  if (a === "Mercury" || b === "Mercury") return "communication";
  const venus = partner(a, b, "Venus");
  const mars = partner(a, b, "Mars");
  if (
    (venus && (["Mars", "Sun", "Moon", "Venus"] as Planet[]).includes(venus)) ||
    partner(a, b, "Sun") === "Moon" ||
    (mars && (mars === "Sun" || mars === "Moon") && !HARD.includes(type))
  ) {
    return "attraction";
  }
  if (HARD.includes(type)) return "friction";
  if (EASY.includes(type)) return "support";
  return HEAVY.includes(a) || HEAVY.includes(b) ? "friction" : "support";
}

/** Aspects from each of the first person's planets to each of the second's, tightest first. */
export function findSynastryAspects(
  planetsA: { planet: Planet; longitude: number }[],
  planetsB: { planet: Planet; longitude: number }[]
): SynastryAspect[] {
  const aspects: SynastryAspect[] = [];
  for (const a of planetsA) {
    for (const b of planetsB) {
      const aspect = findNatalAspect(a, b, comparisonOrb);
      if (!aspect) continue;
      aspects.push({
        id: `a-${a.planet}-${aspect.type}-b-${b.planet}`,
        planetA: a.planet,
        planetB: b.planet,
        aspect,
        theme: synastryTheme(a.planet, b.planet, aspect.type),
      });
    }
  }
  return aspects.sort((x, y) => x.aspect.orb - y.aspect.orb);
}

/** Both birth charts and the aspects between them. */
export function computeSynastry(a: BirthData, b: BirthData): SynastryReading {
  const chartA = computeNatalChart(a);
  const chartB = computeNatalChart(b);
  return { a: chartA, b: chartB, aspects: findSynastryAspects(chartA.planets, chartB.planets) };
}
