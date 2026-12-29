/**
 * Planet positions from astronomy-engine, and the birth moment as a UTC date.
 *
 * Without a birth time, local noon at the birthplace is assumed: the true time is within ±12h, so
 * the Moon (12–15° a day) may be off by up to about 7.5°. The other planets barely move in that time.
 */
import * as Astronomy from "astronomy-engine";
import type { BirthData, Planet, PlanetPosition } from "./types.js";
import { normalizeDegrees } from "./angles.js";
import { assertDate, assertPlace } from "./checks.js";
import { zonedTimeToUtc } from "./timezone.js";
import { signOf } from "./zodiac.js";

// Map from our Planet type to astronomy-engine Body enum
export const PLANET_TO_BODY: Record<Planet, Astronomy.Body> = {
  Sun: Astronomy.Body.Sun,
  Moon: Astronomy.Body.Moon,
  Mercury: Astronomy.Body.Mercury,
  Venus: Astronomy.Body.Venus,
  Mars: Astronomy.Body.Mars,
  Jupiter: Astronomy.Body.Jupiter,
  Saturn: Astronomy.Body.Saturn,
  Uranus: Astronomy.Body.Uranus,
  Neptune: Astronomy.Body.Neptune,
  Pluto: Astronomy.Body.Pluto,
};

// Planets to calculate natal positions for (traditional + modern personal planets)
export const NATAL_PLANETS: readonly Planet[] = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"];

// All planets to use as transiting (includes outer/generational planets)
export const TRANSIT_PLANETS: readonly Planet[] = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
];

/** Apparent geocentric ecliptic longitude, relative to the true equinox of date. */
export function getEclipticLongitude(body: Astronomy.Body, date: Date): number {
  assertDate(date, "date");
  const vector = Astronomy.GeoVector(body, date, true);
  return Astronomy.Ecliptic(vector).elon;
}

/** A planet's apparent geocentric longitude on the ecliptic of date, 0–360. */
export const planetLongitude = (planet: Planet, date: Date): number =>
  getEclipticLongitude(PLANET_TO_BODY[planet], date);

/** A longitude (any number of degrees, brought into 0–360) as a sign and the degree within it. */
export function longitudeToPosition(planet: Planet, longitude: number): PlanetPosition {
  const sign = signOf(longitude);
  const normalized = normalizeDegrees(longitude);
  return { planet, longitude: normalized, sign, degreeInSign: normalized % 30 };
}

const RETROGRADE_STEP_MS = 6 * 3_600_000;

/**
 * True when the planet's longitude is decreasing at `date`, i.e. it appears
 * to move backwards through the zodiac. The Sun and Moon never do.
 */
export function isRetrograde(planet: Planet, date: Date): boolean {
  if (planet === "Sun" || planet === "Moon") return false;
  const body = PLANET_TO_BODY[planet];
  const before = getEclipticLongitude(body, new Date(date.getTime() - RETROGRADE_STEP_MS));
  const after = getEclipticLongitude(body, new Date(date.getTime() + RETROGRADE_STEP_MS));
  let motion = after - before;
  if (motion > 180) motion -= 360;
  if (motion < -180) motion += 360;
  return motion < 0;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Whether "YYYY-MM-DD" names a day that exists (not 30 February). */
function isCalendarDate(date: string): boolean {
  if (!DATE.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date);
}

/**
 * The birth moment as a UTC date.
 * - With a time: converts the local birth time to UTC using the birthplace's zone.
 * - Without one: local noon at the birthplace (noon UTC without a zone).
 *
 * Throws a RangeError for a date or time that doesn't exist or an unknown zone, and for a birth time
 * without a zone: reading it as UTC would give a chart that looks right and is hours off. Every
 * calculation from birth data starts here, so it checks the coordinates too, also when they won't be used.
 */
export function buildBirthDate({ birthDate, birthTime, timezone, lat, lon }: BirthData): Date {
  if (!isCalendarDate(birthDate)) throw new RangeError(`birthDate must be a real "YYYY-MM-DD" date: ${birthDate}`);
  if (birthTime && !TIME.test(birthTime)) throw new RangeError(`birthTime must be "HH:MM", 24 hours: ${birthTime}`);
  if (birthTime && !timezone) throw new RangeError('birthTime needs a timezone, e.g. "Europe/Madrid" (or "UTC")');
  if ((lat == null) !== (lon == null)) throw new RangeError("lat and lon go together: give both or neither");
  if (lat != null && lon != null) assertPlace(lat, lon);
  return zonedTimeToUtc(birthDate, birthTime || "12:00", timezone || "UTC");
}
