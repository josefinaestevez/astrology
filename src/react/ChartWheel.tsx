import type { ChartView } from "../types.js";
import { NODE_SYMBOLS, PLANET_SYMBOLS } from "../symbols.js";
import { spreadLongitudes } from "../wheel-layout.js";
import { forwardArc } from "../angles.js";
import { toZodiacDegree } from "../format.js";
import { QUADRANT_SYSTEMS } from "../composite.js";
import {
  ASPECT_PAINT,
  AxisLabel,
  C,
  PADDING,
  PAINT,
  R_OUTER,
  R_SIGNS,
  SIZE,
  ZodiacRing,
  wheelProjection,
  type WheelProps,
} from "./shared.js";

const R_PLANETS = 138;
const R_DEGREES = 120; // each glyph's degree in its sign, just inside it
const R_HOUSE_NUMBERS = 102;
const R_INNER = 92; // aspect lines live inside this circle
const GLYPH_SEPARATION = 9; // degrees between planet glyphs

/**
 * A birth chart as an SVG wheel. No state or effects, so it renders on the server.
 *
 * The Ascendant is on the left and the zodiac runs counter-clockwise, as usual. Without a birth time
 * there is no Ascendant, so 0° Aries is on the left instead.
 */
export function ChartWheel({
  chart,
  label,
  nodes = true,
  ...svg
}: WheelProps & {
  chart: ChartView;
  /** Whether to draw the lunar nodes: the composite chart leaves them out, as its lists do. */
  nodes?: boolean;
}) {
  const left = chart.angles?.ascendant ?? 0;

  const { point, line } = wheelProjection(left);

  // Planets and the two lunar nodes share the glyph ring, so they are spread together.
  const bodies = [
    ...chart.planets.map((p) => ({
      key: p.planet,
      longitude: p.longitude,
      symbol: `${PLANET_SYMBOLS[p.planet]}\uFE0E`,
      retrograde: p.retrograde,
      node: false,
    })),
    ...(nodes ? [chart.nodes.north, chart.nodes.south] : []).map((n) => ({
      key: n.node,
      longitude: n.longitude,
      symbol: NODE_SYMBOLS[n.node],
      retrograde: false,
      node: true,
    })),
  ];
  const glyphLongitudes = spreadLongitudes(
    bodies.map((b) => b.longitude),
    GLYPH_SEPARATION
  );
  const cusps = chart.houses?.cusps ?? [];
  const quadrant = chart.houses != null && QUADRANT_SYSTEMS.includes(chart.houses.system);
  const byPlanet = new Map(chart.planets.map((p) => [p.planet, p.longitude]));

  return (
    <svg
      viewBox={`${-PADDING} ${-PADDING} ${SIZE + 2 * PADDING} ${SIZE + 2 * PADDING}`}
      role="img"
      aria-label={label}
      fill={PAINT.text}
      {...svg}
    >
      <ZodiacRing point={point} line={line} />
      <circle cx={C} cy={C} r={R_INNER} fill="none" stroke={PAINT.accent} strokeOpacity={0.15} />

      {/* House cusps and numbers */}
      {cusps.map((cusp, i) => {
        const next = cusps[(i + 1) % 12];
        const middle = cusp + forwardArc(cusp, next) / 2;
        const number = point(middle, R_HOUSE_NUMBERS);
        // In Whole Sign and Equal houses cusps 1/4/7/10 are not (all) the angles.
        const angular = i % 3 === 0 && quadrant;
        return (
          <g key={i}>
            <line
              {...line(cusp, R_INNER, R_SIGNS)}
              stroke={angular ? PAINT.text : PAINT.accent}
              strokeOpacity={angular ? 0.4 : 0.2}
            />
            <text
              x={number.x}
              y={number.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={10}
              fill={PAINT.muted}
            >
              {i + 1}
            </text>
          </g>
        );
      })}

      {/* Ascendant and Midheaven axes */}
      {chart.angles && (
        <g fill={PAINT.text} fillOpacity={0.8} fontSize={10}>
          <line {...line(chart.angles.ascendant, R_INNER, R_OUTER)} stroke={PAINT.text} strokeOpacity={0.7} />
          <line {...line(chart.angles.midheaven, R_INNER, R_OUTER)} stroke={PAINT.text} strokeOpacity={0.7} />
          <AxisLabel at={point(chart.angles.ascendant, R_OUTER + 2)} text="AC" />
          <AxisLabel at={point(chart.angles.midheaven, R_OUTER + 2)} text="MC" />
        </g>
      )}

      {/* Aspect lines between the true planet positions */}
      {chart.aspects.map(({ id, planetA, planetB, aspect }) => {
        const from = byPlanet.get(planetA);
        const to = byPlanet.get(planetB);
        if (from === undefined || to === undefined) return null;
        const a = point(from, R_INNER);
        const b = point(to, R_INNER);
        return (
          <line
            key={id}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            strokeWidth={aspect.orb <= 2 ? 1.4 : 0.8}
            stroke={ASPECT_PAINT[aspect.type]}
            strokeOpacity={0.6}
          />
        );
      })}

      {/* Planets and nodes: a tick at the exact degree, the glyph spread out if crowded */}
      {bodies.map((body, i) => {
        const glyph = point(glyphLongitudes[i], R_PLANETS);
        const degree = point(glyphLongitudes[i], R_DEGREES);
        const leader = { ...point(body.longitude, R_SIGNS - 6), to: point(glyphLongitudes[i], R_PLANETS + 11) };
        return (
          <g key={body.key}>
            <line {...line(body.longitude, R_SIGNS - 6, R_SIGNS)} stroke={PAINT.text} strokeOpacity={0.8} />
            <line
              x1={leader.x}
              y1={leader.y}
              x2={leader.to.x}
              y2={leader.to.y}
              stroke={PAINT.accent}
              strokeOpacity={0.2}
            />
            {/* Backdrop so cusp and axis lines don't run through the glyph */}
            <circle cx={glyph.x} cy={glyph.y} r={10} fill={PAINT.surface} />
            <text
              x={glyph.x}
              y={glyph.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={body.node ? 15 : 17}
              fill={body.node ? PAINT.muted : PAINT.text}
            >
              {body.symbol}
            </text>
            {/* The whole degree in its sign, as toZodiacDegree gives it, and ℞ when retrograde, just inside the glyph. A
                halo in the surface colour keeps cusp and axis lines from running through it. */}
            <text
              x={degree.x}
              y={degree.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={9}
              strokeWidth={3}
              paintOrder="stroke"
              fill={PAINT.muted}
              stroke={PAINT.surface}
            >
              {toZodiacDegree(body.longitude).degrees}°{body.retrograde && "℞"}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
