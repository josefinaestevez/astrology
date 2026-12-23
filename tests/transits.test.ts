import { describe, expect, it } from "vitest";
import { computeNatalChart } from "../src/chart.js";
import { findTransitAspect, getTransits } from "../src/transits.js";

describe("findTransitAspect", () => {
  it("detects a conjunction across the 0° Aries boundary", () => {
    expect(findTransitAspect(359, 1)).toEqual({ type: "conjunction", orb: 2 });
  });

  it("detects aspects within orb and reports the orb", () => {
    expect(findTransitAspect(0, 93)).toEqual({ type: "square", orb: 3 });
    expect(findTransitAspect(10, 247)).toEqual({ type: "trine", orb: 3 });
    expect(findTransitAspect(0, 182.5)).toEqual({ type: "opposition", orb: 2.5 });
  });

  it("leaves out aspects wider than 3°", () => {
    expect(findTransitAspect(0, 94)).toBeNull();
    expect(findTransitAspect(10, 245)).toBeNull();
  });

  it("uses the tighter sextile orb", () => {
    expect(findTransitAspect(0, 62)).toEqual({ type: "sextile", orb: 2 });
    expect(findTransitAspect(0, 63)).toBeNull();
  });

  it("gives Uranus, Neptune and Pluto 2° at most", () => {
    expect(findTransitAspect(0, 92, "Neptune")).toEqual({ type: "square", orb: 2 });
    expect(findTransitAspect(0, 92.5, "Neptune")).toBeNull();
    expect(findTransitAspect(0, 92.5, "Saturn")).toEqual({ type: "square", orb: 2.5 });
  });

  it("returns null when no aspect is in orb", () => {
    expect(findTransitAspect(0, 40)).toBeNull();
  });
});

describe("getTransits: the birth houses", () => {
  const today = new Date("2026-12-14T12:00:00Z");
  const timed = {
    birthDate: "1990-06-15",
    birthTime: "14:30",
    lat: -34.6,
    lon: -58.38,
    timezone: "America/Argentina/Buenos_Aires",
  };

  it("sends the birth chart's houses in every system with a birth time and place", () => {
    const result = getTransits(timed, today);
    const chart = computeNatalChart(timed);
    expect(result.natalHouses).toEqual(chart.houses);
    expect(Object.keys(result.natalHouses ?? {})).toHaveLength(6);
  });

  it("sends none without a birth time or without a place", () => {
    expect(getTransits({ ...timed, birthTime: undefined }, today).natalHouses).toBeUndefined();
    expect(getTransits({ ...timed, lat: undefined, lon: undefined }, today).natalHouses).toBeUndefined();
  });

  it("sends the birth angles with the houses, for the transit wheel", () => {
    const result = getTransits(timed, today);
    expect(result.natalAngles).toEqual(computeNatalChart(timed).angles);
    expect(getTransits({ ...timed, birthTime: undefined }, today).natalAngles).toBeUndefined();
  });
});

describe("getTransits: retrograde planets, for the transit wheel", () => {
  it("marks each natal and current planet retrograde as the birth chart does", () => {
    const birth = { birthDate: "1990-06-15", birthTime: "14:30", timezone: "UTC" };
    // Mercury was retrograde on 2024-04-10 and direct on 2024-05-10 (chart.test.ts).
    const during = getTransits(birth, new Date("2024-04-10T00:00:00Z"));
    const after = getTransits(birth, new Date("2024-05-10T00:00:00Z"));
    const mercury = (positions: typeof during.currentPositions) => positions.find((p) => p.planet === "Mercury");
    expect(mercury(during.currentPositions)?.retrograde).toBe(true);
    expect(mercury(after.currentPositions)?.retrograde).toBe(false);
    expect(during.currentPositions.find((p) => p.planet === "Sun")?.retrograde).toBe(false);

    const chart = computeNatalChart(birth);
    for (const natal of during.natalPositions) {
      expect(natal.retrograde).toBe(chart.planets.find((p) => p.planet === natal.planet)?.retrograde);
    }
  });
});
