import type { AspectType, LunarNode, Planet, ZodiacSign } from "./types.js";

/** The usual glyphs. */

// U+FE0E asks for the text (not emoji) form, so the glyphs take the text colour.
const TEXT = "︎";

export const PLANET_SYMBOLS: Record<Planet, string> = {
  Sun: "☉",
  Moon: "☽",
  Mercury: "☿",
  Venus: "♀",
  Mars: "♂",
  Jupiter: "♃",
  Saturn: "♄",
  Uranus: "♅",
  Neptune: "♆",
  Pluto: "♇",
};

export const SIGN_SYMBOLS: Record<ZodiacSign, string> = {
  Aries: `♈${TEXT}`,
  Taurus: `♉${TEXT}`,
  Gemini: `♊${TEXT}`,
  Cancer: `♋${TEXT}`,
  Leo: `♌${TEXT}`,
  Virgo: `♍${TEXT}`,
  Libra: `♎${TEXT}`,
  Scorpio: `♏${TEXT}`,
  Sagittarius: `♐${TEXT}`,
  Capricorn: `♑${TEXT}`,
  Aquarius: `♒${TEXT}`,
  Pisces: `♓${TEXT}`,
};

export const ASPECT_SYMBOLS: Record<AspectType, string> = {
  conjunction: "☌",
  sextile: "✶",
  square: "□",
  trine: "△",
  opposition: "☍",
};

export const NODE_SYMBOLS: Record<LunarNode, string> = {
  "North Node": `☊${TEXT}`,
  "South Node": `☋${TEXT}`,
};
