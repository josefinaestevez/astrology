import { describe, expect, it } from "vitest";
import { formatDegree, toZodiacDegree } from "../src/format.js";

describe("toZodiacDegree", () => {
  it("splits a longitude into sign, degrees and minutes", () => {
    expect(toZodiacDegree(101.6464)).toEqual({ sign: "Cancer", degrees: 11, minutes: 38 });
    expect(toZodiacDegree(0)).toEqual({ sign: "Aries", degrees: 0, minutes: 0 });
  });

  it("stays in the sign the longitude is in, up to its last second", () => {
    expect(toZodiacDegree(59.999)).toEqual({ sign: "Taurus", degrees: 29, minutes: 59 });
    expect(toZodiacDegree(359.999)).toEqual({ sign: "Pisces", degrees: 29, minutes: 59 });
    expect(toZodiacDegree(30 - 1e-12)).toEqual({ sign: "Aries", degrees: 29, minutes: 59 });
    expect(toZodiacDegree(360)).toEqual({ sign: "Aries", degrees: 0, minutes: 0 });
    expect(toZodiacDegree(-0.5)).toEqual({ sign: "Pisces", degrees: 29, minutes: 30 });
  });

  it("gives back every whole arcminute it is given", () => {
    for (let total = 0; total < 21_600; total++) {
      const { degrees, minutes } = toZodiacDegree(total / 60);
      expect(degrees * 60 + minutes).toBe(total % 1_800);
    }
  });
});

describe("formatDegree", () => {
  it("pads the minutes", () => {
    expect(formatDegree({ sign: "Leo", degrees: 4, minutes: 5 })).toBe("4°05′");
  });
});
