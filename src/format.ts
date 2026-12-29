import type { ZodiacSign } from "./types.js";
import { normalizeDegrees } from "./angles.js";
import { signOf } from "./zodiac.js";

export interface ZodiacDegree {
  sign: ZodiacSign;
  degrees: number;
  minutes: number;
}

/** Keeps float noise from showing 14°05′ as 14°04′. */
const FLOAT_NOISE_MINUTES = 1e-9;

/**
 * Splits a longitude into sign, whole degrees and arcminutes. The minutes are cut, not rounded, so a planet
 * at 29°59.7′ shows as 29°59′ of the sign it is in, not as 0°00′ of the next.
 */
export function toZodiacDegree(longitude: number): ZodiacDegree {
  const minutesInSign = (normalizeDegrees(longitude) % 30) * 60;
  const inSign = Math.min(Math.floor(minutesInSign + FLOAT_NOISE_MINUTES), 1_799);
  return { sign: signOf(longitude), degrees: Math.floor(inSign / 60), minutes: inSign % 60 };
}

/** "14°05′" — degrees and arcminutes within the sign. */
export function formatDegree({ degrees, minutes }: ZodiacDegree): string {
  return `${degrees}°${String(minutes).padStart(2, "0")}′`;
}

/** An orb with one decimal throughout ("1.0", "0.4"; "1,0" in Spanish), so orbs line up and read alike. */
export function formatOrb(orb: number, locale: string): string {
  return orb.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
