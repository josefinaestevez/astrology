import { describe, expect, it } from "vitest";
import { ELEMENT_PAINT, PAINT } from "../src/react/shared.js";

type Rgb = number[];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a: Rgb, b: Rgb, shareOfA: number): Rgb => a.map((v, i) => v * shareOfA + b[i] * (1 - shareOfA));
const luminance = (colour: Rgb) => {
  const [r, g, b] = colour.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Rgb, b: Rgb) => {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
};

describe("default text colours", () => {
  it.each([PAINT.muted, PAINT.accentText, ...ELEMENT_PAINT])("%s reads on light and dark pages", (paint) => {
    const [, hex, share] = paint.match(/color-mix\(in srgb, (#\w{6}) (\d+)%, var\(--astrology-text, currentColor\)\)/)!;
    for (const [text, page] of [
      ["#000000", "#ffffff"],
      ["#222222", "#ffffff"],
      ["#ffffff", "#121212"],
      ["#dddddd", "#121212"],
    ]) {
      expect(contrast(mix(rgb(hex), rgb(text), Number(share) / 100), rgb(page))).toBeGreaterThanOrEqual(4.5);
    }
  });
});
