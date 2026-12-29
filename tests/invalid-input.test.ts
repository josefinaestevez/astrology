import { describe, expect, it } from "vitest";
import {
  castChart,
  computeAnglesAndHouses,
  computeNatalChart,
  computeSolarReturn,
  computeSynastry,
  currentSolarReturnYear,
  getTransits,
  isRetrograde,
  longitudeToPosition,
  meanNode,
  planetLongitude,
  solarReturnMoment,
  toZodiacDegree,
  trueNode,
  type BirthData,
} from "../src/index.js";

const birth: BirthData = {
  birthDate: "1990-03-25",
  birthTime: "03:30",
  timezone: "Europe/Berlin",
  lat: 52.52,
  lon: 13.405,
};
const never = new Date(NaN);

describe("invalid input throws a RangeError", () => {
  it.each<[string, () => unknown]>([
    ["castChart", () => castChart(never, null, true)],
    ["computeAnglesAndHouses", () => computeAnglesAndHouses(never, 1, 1)],
    ["getTransits", () => getTransits(birth, never)],
    ["isRetrograde", () => isRetrograde("Mars", never)],
    ["meanNode", () => meanNode(never)],
    ["trueNode", () => trueNode(never)],
    ["planetLongitude", () => planetLongitude("Sun", never)],
    ["solarReturnMoment", () => solarReturnMoment(never, 2026)],
    ["currentSolarReturnYear, birth", () => currentSolarReturnYear(never)],
    ["currentSolarReturnYear, now", () => currentSolarReturnYear(new Date(0), never)],
  ])("for an invalid date: %s", (_name, call) => {
    expect(call).toThrow(RangeError);
    expect(call).toThrow(/not a valid date/);
  });

  it.each([NaN, Infinity, 2026.7])("for the solar return year %s", (year) => {
    expect(() => computeSolarReturn(birth, year, null)).toThrow(RangeError);
  });

  it.each<[string, Partial<BirthData>]>([
    ["off Earth", { lat: 999 }],
    ["NaN", { lon: NaN }],
    ["a latitude alone", { lon: undefined }],
    ["a longitude alone", { lat: undefined }],
  ])("for birth coordinates: %s, with or without a birth time", (_name, place) => {
    for (const birthTime of ["03:30", undefined]) {
      const data = { ...birth, birthTime, ...place };
      expect(() => computeNatalChart(data)).toThrow(RangeError);
      expect(() => getTransits(data)).toThrow(RangeError);
      expect(() => computeSolarReturn(data, 2026, null)).toThrow(RangeError);
      expect(() => computeSynastry(birth, data)).toThrow(RangeError);
    }
  });

  it("for years so far away that Pluto would take seconds", () => {
    expect(() => computeNatalChart({ birthDate: "9999-06-01" })).toThrow(/between the years/);
    expect(() => getTransits(birth, new Date("-000500-01-01T00:00:00Z"))).toThrow(RangeError);
    expect(() => computeSolarReturn(birth, 9999, null)).toThrow(RangeError);
    expect(computeNatalChart({ birthDate: "0001-01-01", timezone: "Asia/Tokyo" }).planets).toHaveLength(10);
    expect(computeNatalChart({ birthDate: "4000-12-01" }).planets).toHaveLength(10);
  });

  it("for a longitude that isn't a number", () => {
    expect(() => longitudeToPosition("Sun", NaN)).toThrow(RangeError);
    expect(() => toZodiacDegree(Infinity)).toThrow(RangeError);
  });
});

describe("longitudeToPosition", () => {
  it("brings any longitude into 0–360", () => {
    expect(longitudeToPosition("Sun", 360)).toEqual({ planet: "Sun", longitude: 0, sign: "Aries", degreeInSign: 0 });
    expect(longitudeToPosition("Sun", -10)).toMatchObject({ longitude: 350, sign: "Pisces", degreeInSign: 20 });
  });
});
