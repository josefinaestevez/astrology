import { describe, expect, it } from "vitest";
import type { BirthData } from "../src/types.js";
import { PLANET_TO_BODY, buildBirthDate, getEclipticLongitude } from "../src/ephemeris.js";
import { computeSolarReturn, currentSolarReturnYear, solarReturnMoment } from "../src/solar-return.js";

const birth: BirthData = {
  birthDate: "1990-06-15",
  birthTime: "08:15",
  lat: -34.6037,
  lon: -58.3816,
  timezone: "America/Argentina/Buenos_Aires",
};
const sun = (moment: Date) => getEclipticLongitude(PLANET_TO_BODY.Sun, moment);
const DAY_MS = 86_400_000;

describe("solarReturnMoment", () => {
  it("puts the Sun back on its natal longitude, within a day of the birthday", () => {
    const born = buildBirthDate(birth);
    for (const year of [1991, 2000, 2024, 2026, 2031]) {
      const moment = solarReturnMoment(born, year);
      expect(Math.abs(sun(moment) - sun(born))).toBeLessThan(1e-4);
      const birthday = Date.UTC(year, 5, 15, 11, 15);
      expect(Math.abs(moment.getTime() - birthday)).toBeLessThan(1.5 * DAY_MS);
    }
  });

  it("handles a leap-day birthday and a Sun near 0° Aries", () => {
    for (const birthDate of ["1992-02-29", "1990-03-20"]) {
      const born = buildBirthDate({ ...birth, birthDate });
      const moment = solarReturnMoment(born, 2027);
      expect(moment.getUTCFullYear()).toBe(2027);
      const diff = Math.abs(sun(moment) - sun(born));
      expect(Math.min(diff, 360 - diff)).toBeLessThan(1e-4);
    }
  });
});

describe("currentSolarReturnYear", () => {
  const born = buildBirthDate(birth);
  it("is this year's once the birthday has passed, otherwise last year's", () => {
    expect(currentSolarReturnYear(born, new Date("2026-12-09T12:00:00Z"))).toBe(2026);
    expect(currentSolarReturnYear(born, new Date("2026-03-01T12:00:00Z"))).toBe(2025);
  });

  it("counts a return that comes just before New Year for a birthday on 1 January", () => {
    const newYear = buildBirthDate({ birthDate: "1990-01-01", birthTime: "00:30", timezone: "UTC" });
    expect(solarReturnMoment(newYear, 1993).toISOString()).toMatch(/^1992-12-31T17:51/);
    expect(currentSolarReturnYear(newYear, new Date("1992-12-31T17:00:00Z"))).toBe(1992);
    expect(currentSolarReturnYear(newYear, new Date("1992-12-31T18:51:00Z"))).toBe(1993);
  });

  it("is never a return that is still ahead, for a birthday on 31 December", () => {
    const newYearsEve = buildBirthDate({ birthDate: "1990-12-31", birthTime: "23:30", timezone: "UTC" });
    expect(solarReturnMoment(newYearsEve, 1991).toISOString()).toMatch(/^1992-01-01T05:15/);
    expect(currentSolarReturnYear(newYearsEve, new Date("1992-01-01T04:15:00Z"))).toBe(1990);
    expect(currentSolarReturnYear(newYearsEve, new Date("1992-01-01T06:00:00Z"))).toBe(1991);
  });
});

describe("computeSolarReturn", () => {
  it("casts the chart for the return moment at the given place", () => {
    const result = computeSolarReturn(birth, 2026, { lat: 40.4168, lon: -3.7038 });
    expect(result.approximate).toBe(false);
    expect(result.chart.calculatedFor).toBe(result.moment);
    const natalSun = sun(buildBirthDate(birth));
    expect(Math.abs(result.chart.planets[0].longitude - natalSun)).toBeLessThan(1e-4);
    expect(result.chart.angles).toBeDefined();
    expect(result.chart.houses?.placidus.cusps).toHaveLength(12);
  });

  it("changes the angles with the place but not the planets", () => {
    const a = computeSolarReturn(birth, 2026, { lat: -34.6, lon: -58.4 });
    const b = computeSolarReturn(birth, 2026, { lat: 40.4, lon: -3.7 });
    expect(a.chart.planets.map((p) => p.longitude)).toEqual(b.chart.planets.map((p) => p.longitude));
    expect(a.chart.angles?.ascendant).toBeTypeOf("number");
    expect(a.chart.angles?.ascendant).not.toBe(b.chart.angles?.ascendant);
  });

  it("omits angles and houses with no place", () => {
    const result = computeSolarReturn(birth, 2026, null);
    expect(result.chart.angles).toBeUndefined();
    expect(result.chart.houses).toBeUndefined();
  });

  it("rejects a place that isn't on Earth, with or without a birth time", () => {
    for (const birthTime of ["08:15", undefined]) {
      expect(() => computeSolarReturn({ ...birth, birthTime }, 2026, { lat: 999, lon: 0 })).toThrow(RangeError);
      expect(() => computeSolarReturn({ ...birth, birthTime }, 2026, { lat: NaN, lon: 0 })).toThrow(RangeError);
    }
  });

  it("flags a return from a birth with no time as approximate, with no angles or houses even with a place", () => {
    const result = computeSolarReturn({ ...birth, birthTime: undefined }, 2026, { lat: 40.4168, lon: -3.7038 });
    expect(result.approximate).toBe(true);
    expect(result.chart.birthTimeKnown).toBe(false);
    expect(result.chart.angles).toBeUndefined();
    expect(result.chart.houses).toBeUndefined();
  });
});
