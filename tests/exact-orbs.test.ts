import { describe, expect, it } from "vitest";
import { findAngleContacts } from "../src/angle-contacts.js";
import { findNatalAspects } from "../src/aspects.js";
import { findNodeContacts } from "../src/chart.js";
import { formatOrb } from "../src/format.js";
import { findTransitAspect } from "../src/transits.js";

describe("orbs", () => {
  it("keep their exact value, and are rounded only by formatOrb", () => {
    expect(findTransitAspect(0, 91.234)?.orb).toBeCloseTo(1.234, 9);
    expect(findNodeContacts([{ planet: "Sun", longitude: 11.234 }], 10)[0].orb).toBeCloseTo(1.234, 9);
    const angles = { ascendant: 10, midheaven: 280 };
    const [contact] = findAngleContacts([{ planet: "Sun", longitude: 11.234 }], angles, () => 6);
    expect(contact.aspect.orb).toBeCloseTo(1.234, 9);
    expect(formatOrb(1.234, "en")).toBe("1.2");
  });

  it("sort aspects that would round to the same tenth", () => {
    const aspects = findNatalAspects([
      { planet: "Mars", longitude: 0 },
      { planet: "Jupiter", longitude: 90.04 },
      { planet: "Saturn", longitude: 180.01 },
    ]);
    expect(aspects.map(({ id }) => id)).toEqual([
      "Mars-opposition-Saturn",
      "Jupiter-square-Saturn",
      "Mars-square-Jupiter",
    ]);
  });

  it("are the same for a longitude a whole turn further", () => {
    const moon = { planet: "Moon", longitude: 5 } as const;
    expect(findNatalAspects([{ planet: "Sun", longitude: 725 }, moon])).toEqual(
      findNatalAspects([{ planet: "Sun", longitude: 5 }, moon])
    );
  });
});
