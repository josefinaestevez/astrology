import { Body } from "astronomy-engine";
import { describe, expect, it } from "vitest";
import { buildBirthDate, getEclipticLongitude } from "../src/ephemeris.js";

describe("buildBirthDate", () => {
  const base = { birthDate: "1990-06-15" };

  it("defaults to local noon at the birthplace without a birth time", () => {
    const date = buildBirthDate({ ...base, timezone: "America/New_York" });
    expect(date.toISOString()).toBe("1990-06-15T16:00:00.000Z");
  });

  it("defaults to noon UTC without a birth time or timezone", () => {
    expect(buildBirthDate(base).toISOString()).toBe("1990-06-15T12:00:00.000Z");
  });

  it("converts the birth time using the birthplace timezone", () => {
    const date = buildBirthDate({ ...base, birthTime: "14:30", timezone: "Asia/Kolkata" });
    expect(date.toISOString()).toBe("1990-06-15T09:00:00.000Z");
  });

  it("applies the daylight saving offset in effect at birth", () => {
    const date = buildBirthDate({ ...base, birthTime: "08:00", timezone: "America/St_Johns" });
    expect(date.toISOString()).toBe("1990-06-15T10:30:00.000Z");
  });
});

describe("getEclipticLongitude", () => {
  it("places the Sun at 0° at the March 2024 equinox", () => {
    const longitude = getEclipticLongitude(Body.Sun, new Date("2024-03-20T03:06:00Z"));
    const distanceFromZero = Math.min(longitude, 360 - longitude);
    expect(distanceFromZero).toBeLessThan(0.1);
  });

  it("places the Sun at 90° at the June 2024 solstice", () => {
    const longitude = getEclipticLongitude(Body.Sun, new Date("2024-06-20T20:51:00Z"));
    expect(longitude).toBeCloseTo(90, 1);
  });
});

describe("buildBirthDate: input that can't be right", () => {
  it.each(["1990-02-30", "1990-13-01", "15/06/1990", ""])("refuses the date %j", (birthDate) => {
    expect(() => buildBirthDate({ birthDate })).toThrow(RangeError);
  });

  it.each(["24:00", "8:15", "08:60", "noon"])("refuses the time %j", (birthTime) => {
    expect(() => buildBirthDate({ birthDate: "1990-06-15", birthTime, timezone: "UTC" })).toThrow(RangeError);
  });

  it("refuses a birth time without a zone, which would silently be read as UTC", () => {
    expect(() => buildBirthDate({ birthDate: "1990-06-15", birthTime: "08:15" })).toThrow(/timezone/);
  });

  it("refuses a zone the runtime doesn't know", () => {
    expect(() => buildBirthDate({ birthDate: "1990-06-15", birthTime: "08:15", timezone: "Mars/Base" })).toThrow(
      RangeError
    );
  });
});
