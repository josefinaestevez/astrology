import type { TransitTiming } from "./types.js";

/**
 * Of these transits, the one that turns exact soonest from `now`: applying, with its exact pass still ahead. Undefined when none is on its way.
 */
export function nextToTurnExact<T extends { timing?: TransitTiming }>(
  transits: readonly T[],
  now: Date
): T | undefined {
  let next: T | undefined;
  let nextTime = Infinity;
  for (const transit of transits) {
    const exact = transit.timing?.motion === "applying" ? transit.timing.exact : undefined;
    const time = exact ? Date.parse(exact) : NaN;
    if (time >= now.getTime() && time < nextTime) {
      next = transit;
      nextTime = time;
    }
  }
  return next;
}
