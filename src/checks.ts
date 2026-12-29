/** Checks on what callers pass in. Each throws a RangeError. Dependency-free. */

/**
 * The years astronomy-engine has a Pluto table for. Outside them it integrates Pluto's orbit step by step
 * from the nearest end, which takes seconds for a date thousands of years away.
 */
const FIRST_YEAR = 0;
const LAST_YEAR = 4000;

/**
 * An invalid Date (astronomy-engine would throw a bare string for it, which isn't an Error) or one outside
 * the years covered.
 */
export function assertDate(date: Date, name: string): void {
  if (Number.isNaN(date.getTime())) throw new RangeError(`${name} is not a valid date`);
  const year = date.getUTCFullYear();
  if (year < FIRST_YEAR || year > LAST_YEAR) {
    throw new RangeError(`${name} must be between the years ${FIRST_YEAR} and ${LAST_YEAR}: ${date.toISOString()}`);
  }
}

/** Coordinates that aren't on Earth, NaN included. */
export function assertPlace(latitude: number, longitude: number): void {
  if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) {
    throw new RangeError(`Not a place on Earth: latitude ${latitude}, longitude ${longitude}`);
  }
}
