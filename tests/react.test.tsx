// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { computeNatalChart } from "../src/chart.js";
import { computeSynastry } from "../src/synastry.js";
import { BiWheel, ChartWheel, type BiWheelAspect } from "../src/react.js";
import type { BirthData } from "../src/types.js";
import { chartView, DEFAULT_SETTINGS } from "../src/view.js";

afterEach(cleanup);

const berlin: BirthData = {
  birthDate: "1990-03-25",
  birthTime: "03:30",
  timezone: "Europe/Berlin",
  lat: 52.52,
  lon: 13.405,
};
const timed = chartView(computeNatalChart(berlin), DEFAULT_SETTINGS);
const untimed = chartView(computeNatalChart({ ...berlin, birthTime: undefined }), DEFAULT_SETTINGS);

const texts = (container: HTMLElement) => [...container.querySelectorAll("text")].map((node) => node.textContent);

describe("ChartWheel", () => {
  it("is one image with the given text alternative", () => {
    render(<ChartWheel chart={timed} label="Ana's birth chart" />);
    expect(screen.getByRole("img", { name: "Ana's birth chart" })).toBeDefined();
  });

  it("draws the twelve houses and the angles with a birth time, and neither without", () => {
    const known = texts(render(<ChartWheel chart={timed} label="Timed" />).container);
    expect(known).toEqual(expect.arrayContaining(["AC", "MC", "1", "12"]));
    cleanup();
    const unknown = texts(render(<ChartWheel chart={untimed} label="Untimed" />).container);
    expect(unknown).not.toContain("AC");
    expect(unknown).not.toContain("12");
  });

  it("draws the nodes unless asked not to", () => {
    const count = (nodes?: boolean) => {
      const { container } = render(<ChartWheel chart={timed} label="Chart" nodes={nodes} />);
      const drawn = texts(container).filter((text) => text?.startsWith("☊") || text?.startsWith("☋")).length;
      cleanup();
      return drawn;
    };
    expect(count()).toBe(2);
    expect(count(false)).toBe(0);
  });

  it("puts the Ascendant on the left", () => {
    const { container } = render(<ChartWheel chart={timed} label="Chart" />);
    const label = [...container.querySelectorAll("text")].find((node) => node.textContent === "AC")!;
    expect(Number(label.getAttribute("x"))).toBeLessThan(10);
    expect(Number(label.getAttribute("y"))).toBeCloseTo(200, 3);
  });

  it("passes className and other attributes to the svg, and uses no inline styles, which a strict CSP blocks", () => {
    const { container } = render(<ChartWheel chart={timed} label="Chart" className="wheel" data-testid="svg" />);
    expect(screen.getByTestId("svg").getAttribute("class")).toBe("wheel");
    expect(container.querySelector("[style]")).toBeNull();
  });

  it("skips an aspect to a planet the chart doesn't have instead of drawing NaN", () => {
    const partial = { ...timed, planets: timed.planets.filter(({ planet }) => planet !== "Moon") };
    expect(renderToStaticMarkup(<ChartWheel chart={partial} label="Chart" />)).not.toContain("NaN");
  });
});

describe("BiWheel", () => {
  const other: BirthData = { ...berlin, birthDate: "1985-07-09", birthTime: "15:20" };
  const reading = computeSynastry(berlin, other);
  const outer = chartView(reading.b, DEFAULT_SETTINGS);
  const aspects: BiWheelAspect[] = reading.aspects.map(({ id, planetA, planetB, aspect }) => ({
    id,
    inner: planetA,
    outer: planetB,
    aspect,
  }));

  it("draws both charts' planets, one image", () => {
    const { container } = render(<BiWheel inner={timed} outer={outer} aspects={aspects} label="Ana and Leo" />);
    expect(screen.getAllByRole("img", { name: "Ana and Leo" })).toHaveLength(1);
    expect(texts(container).filter((text) => text?.startsWith("☉"))).toHaveLength(2);
    expect(texts(container).filter((text) => text === "AC")).toHaveLength(2);
  });

  it("draws charts without a birth time, and skips aspects to planets that aren't there", () => {
    const html = renderToStaticMarkup(
      <BiWheel inner={{ planets: [] }} outer={{ planets: untimed.planets }} aspects={aspects} label="Partial" />
    );
    expect(html).not.toContain("NaN");
    expect(html).not.toContain(">AC<");
  });
});
