import { describe, expect, it } from "vitest";
import { ELEMENT_PAINT, PAINT } from "../src/react/shared.js";

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
};

describe("default text colours", () => {
  it.each([PAINT.muted, PAINT.accentText, ...ELEMENT_PAINT])("%s reads on white and on near-black", (paint) => {
    const [, light, dark] = paint.match(/light-dark\((#\w{6}), (#\w{6})\)/)!;
    expect(contrast(light, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(dark, "#121212")).toBeGreaterThanOrEqual(4.5);
  });
});
