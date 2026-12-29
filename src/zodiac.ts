import type { ZodiacSign } from "./types.js";
import { normalizeDegrees } from "./angles.js";

/** The twelve signs in zodiacal order, each spanning 30° from 0° Aries. Client-safe. */
export const ZODIAC_SIGNS: readonly ZodiacSign[] = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
];

/** The sign a longitude is in. Never rounded: 29°59′59″ Pisces is still Pisces. */
export function signOf(longitude: number): ZodiacSign {
  if (!Number.isFinite(longitude)) throw new RangeError(`Not a longitude: ${longitude}`);
  return ZODIAC_SIGNS[Math.floor(normalizeDegrees(longitude) / 30)];
}
