import type { SVGProps } from "react";
import type { AspectType, ZodiacSign } from "../types.js";
import { SIGN_SYMBOLS } from "../symbols.js";
import { ZODIAC_SIGNS } from "../zodiac.js";

export const SIZE = 400;
export const PADDING = 16; // room for the AC/MC labels outside the outer ring
export const C = SIZE / 2;
export const R_OUTER = 192;
export const R_SIGNS = 162; // inner edge of the zodiac ring

const TEXT = "var(--astrology-text, currentColor)";

/**
 * A default colour for text. No single colour reads well on both light and dark pages, so a fifth of the
 * page's own text colour is mixed in, which darkens it on one and lightens it on the other: at least 4.5:1
 * on white and near-black. A browser without `color-mix()` inherits the svg's fill, the text colour.
 */
const forText = (variable: string, colour: string) => `var(${variable}, color-mix(in srgb, ${colour} 80%, ${TEXT}))`;

/**
 * Colours, each a CSS variable with a fallback. They are set as SVG attributes rather than `style`, so
 * a strict Content-Security-Policy doesn't block them.
 */
export const PAINT = {
  text: TEXT,
  muted: forText("--astrology-muted", "#7f7f7f"),
  /** Lines and tints. */
  accent: "var(--astrology-accent, #6b8790)",
  /** The same colour as text: the outer chart's glyphs. */
  accentText: forText("--astrology-accent", "#6b8790"),
  surface: "var(--astrology-surface, Canvas)",
} as const;

export const ASPECT_PAINT: Record<AspectType, string> = {
  conjunction: "var(--astrology-conjunction, #6b8790)",
  sextile: "var(--astrology-sextile, #5c8f4e)",
  square: "var(--astrology-square, #c0702f)",
  trine: "var(--astrology-trine, #5a80cf)",
  opposition: "var(--astrology-opposition, #a066b0)",
};

/** Fire, earth, air, water. */
export const ELEMENT_PAINT = [
  forText("--astrology-fire", "#c9622f"),
  forText("--astrology-earth", "#788c3c"),
  forText("--astrology-air", "#7488a0"),
  forText("--astrology-water", "#4a82ba"),
];

/** What every wheel takes: a text alternative and anything else an `<svg>` does. */
export interface WheelProps extends Omit<SVGProps<SVGSVGElement>, "viewBox" | "role" | "aria-label" | "children"> {
  /** The text alternative. The wheel is one image, so also give its values as text (a table or list). */
  label: string;
}

/**
 * Coordinates are rounded: Math.cos and Math.sin can differ in the last digit between the server and a
 * browser, which React would report as a hydration mismatch.
 */
const round = (value: number) => Math.round(value * 1000) / 1000;

type Projection = ReturnType<typeof wheelProjection>;

/** Screen positions for ecliptic longitudes, with `left` (the Ascendant, or 0° Aries) at 9 o'clock. */
export function wheelProjection(left: number) {
  // Counter-clockwise from 9 o'clock.
  const point = (longitude: number, radius: number) => {
    const theta = ((180 + longitude - left) * Math.PI) / 180;
    return { x: round(C + radius * Math.cos(theta)), y: round(C - radius * Math.sin(theta)) };
  };
  const line = (longitude: number, r1: number, r2: number) => {
    const a = point(longitude, r1);
    const b = point(longitude, r2);
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
  };
  return { point, line };
}

/** The outer zodiac ring: sign boundaries, glyphs and degree ticks, on a filled disc. */
export function ZodiacRing({ point, line }: Projection) {
  return (
    <>
      <circle
        cx={C}
        cy={C}
        r={R_OUTER}
        fill={PAINT.accent}
        fillOpacity={0.03}
        stroke={PAINT.accent}
        strokeOpacity={0.3}
      />
      <circle cx={C} cy={C} r={R_SIGNS} fill={PAINT.surface} stroke={PAINT.accent} strokeOpacity={0.3} />
      {ZODIAC_SIGNS.map((sign: ZodiacSign, i) => {
        const glyph = point(i * 30 + 15, (R_OUTER + R_SIGNS) / 2);
        return (
          <g key={sign}>
            <line {...line(i * 30, R_SIGNS, R_OUTER)} stroke={PAINT.accent} strokeOpacity={0.25} />
            <text
              x={glyph.x}
              y={glyph.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={15}
              fill={ELEMENT_PAINT[i % 4]}
            >
              {SIGN_SYMBOLS[sign]}
            </text>
          </g>
        );
      })}
      {/* Degree ticks every 10° */}
      {Array.from({ length: 36 }, (_, i) => (
        <line key={i} {...line(i * 10, R_SIGNS, R_SIGNS + 4)} stroke={PAINT.accent} strokeOpacity={0.25} />
      ))}
    </>
  );
}

export function AxisLabel({ at, text }: { at: { x: number; y: number }; text: string }) {
  // Nudge the label outward so it sits just beyond the outer ring.
  const dx = at.x - C;
  const dy = at.y - C;
  const length = Math.hypot(dx, dy) || 1;
  return (
    <text
      x={round(C + (dx / length) * (length + 8))}
      y={round(C + (dy / length) * (length + 8))}
      textAnchor="middle"
      dominantBaseline="central"
      fontWeight={500}
    >
      {text}
    </text>
  );
}
