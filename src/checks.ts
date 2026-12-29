/** Checks on what callers pass in. Each throws a RangeError. Dependency-free. */

/** An invalid Date; astronomy-engine would throw a bare string for it, which isn't an Error. */
export function assertDate(date: Date, name: string): void {
  if (Number.isNaN(date.getTime())) throw new RangeError(`${name} is not a valid date`);
}

/** Coordinates that aren't on Earth, NaN included. */
export function assertPlace(latitude: number, longitude: number): void {
  if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) {
    throw new RangeError(`Not a place on Earth: latitude ${latitude}, longitude ${longitude}`);
  }
}
