/** The types shared by the whole package. All longitudes are ecliptic, in degrees from 0 (0° Aries) to 360. */

export type Planet =
  "Sun" | "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn" | "Uranus" | "Neptune" | "Pluto";

export type ZodiacSign =
  | "Aries"
  | "Taurus"
  | "Gemini"
  | "Cancer"
  | "Leo"
  | "Virgo"
  | "Libra"
  | "Scorpio"
  | "Sagittarius"
  | "Capricorn"
  | "Aquarius"
  | "Pisces";

export type AspectType = "conjunction" | "sextile" | "square" | "trine" | "opposition";

export type TransitIntensity = "mild" | "moderate" | "strong";

/** When and where someone was born, as the clock on the wall there showed it. */
export interface BirthData {
  /** "YYYY-MM-DD". */
  birthDate: string;
  /** "HH:MM", 24 hours. Without it the chart is cast for local noon and has no houses or angles. */
  birthTime?: string;
  /** IANA zone of the birthplace, e.g. "Europe/Madrid". Required with a birth time. */
  timezone?: string;
  /** Birthplace latitude in degrees, north positive. Houses and angles need both coordinates. */
  lat?: number;
  /** Birthplace longitude in degrees, east positive. */
  lon?: number;
}

/** Position of a planet in the zodiac. */
export interface PlanetPosition {
  planet: Planet;
  longitude: number; // ecliptic longitude 0–360
  sign: ZodiacSign;
  degreeInSign: number; // [0, 30)
  /** Whether it appears to move backward through the zodiac. */
  retrograde?: boolean;
}

// An aspect between two planetary positions
export interface Aspect {
  type: AspectType;
  /** Degrees from exact, not rounded: show it with formatOrb. */
  orb: number;
}

// A single transit: transiting planet aspecting a natal planet
export interface Transit {
  id: string;
  transitPlanet: Planet;
  natalPlanet: Planet;
  aspect: Aspect;
  intensity: TransitIntensity;
  transitPosition: PlanetPosition;
  natalPosition: PlanetPosition;
  /** When it peaks and how long it lasts. */
  timing: TransitTiming;
}

/** A transit's timing; times are ISO strings, in UTC. */
export interface TransitTiming {
  /** Applying: getting closer to exact. Separating: moving away from it. */
  motion: "applying" | "separating";
  /** The next exact pass within the transit's run, or the last one; absent when it never gets exact. */
  exact?: string;
  /** The closest approach, when the planet turns back before the aspect is exact. */
  closest?: string;
  /** When the aspect came into orb and leaves it; absent when beyond the search range. */
  start?: string;
  end?: string;
  /** Whether the transiting planet is moving backward in the sky now. */
  retrograde: boolean;
  /** Whether it is turning around within a few days, which makes the transit linger. */
  station?: "retrograde" | "direct";
}

/** What getTransits returns. */
export interface TransitResult {
  /** Most important first (see rankTransits). */
  transits: Transit[];
  natalPositions: PlanetPosition[];
  currentPositions: PlanetPosition[];
  /** The moment the sky was read for, as a UTC ISO timestamp. */
  calculatedFor: string;
  /** The birth chart's houses in every system. Only with a birth time and place. */
  natalHouses?: Record<HouseSystem, NatalHouses>;
  /** The birth chart's Ascendant and Midheaven. Only with a birth time and place. */
  natalAngles?: NatalAngles;
}

// ── Natal chart ──────────────────────────────────────────────────────────────

/** The supported house systems. */
export type HouseSystem = "placidus" | "koch" | "whole-sign" | "equal" | "porphyry" | "regiomontanus";

/** True (osculating, the default) or mean lunar node. */
export type NodeType = "true" | "mean";

export type LunarNode = "North Node" | "South Node";

export interface NatalPlanet extends PlanetPosition {
  retrograde: boolean;
  /** 1–12 in the selected house system; only when the houses are known. */
  house?: number;
}

export interface NatalAspect {
  id: string;
  planetA: Planet;
  planetB: Planet;
  aspect: Aspect;
}

/** A planet within the node orb of a node (conjunct the South Node = opposite the North Node). */
export interface NodeContact {
  id: string;
  planet: Planet;
  node: LunarNode;
  orb: number;
}

/** One node convention as computed on the server: longitudes and contacts. */
export interface NodeLongitudes {
  north: number;
  south: number;
  contacts: NodeContact[];
}

export interface NodePosition {
  node: LunarNode;
  longitude: number;
  house?: number;
}

export interface NatalAngles {
  ascendant: number; // ecliptic longitude 0–360
  midheaven: number;
}

export interface NatalHouses {
  /** The system asked for. */
  requested: HouseSystem;
  /** The system actually used: Whole Sign when the requested one is undefined here. */
  system: HouseSystem;
  fallback: boolean;
  /** Twelve cusp longitudes; cusps[0] is the 1st house. */
  cusps: number[];
}

/** A chart with every house system and both node conventions; chartView picks one of each. */
export interface NatalChart {
  planets: NatalPlanet[];
  aspects: NatalAspect[];
  nodes: Record<NodeType, NodeLongitudes>;
  /** Angles and houses need the birth time and place; absent otherwise. */
  angles?: NatalAngles;
  houses?: Record<HouseSystem, NatalHouses>;
  birthTimeKnown: boolean;
  /** The birth moment the chart was cast for, as a UTC ISO timestamp. */
  calculatedFor: string;
}

/** The chart as shown, for one house system and node type (see src/view.ts). */
export interface ChartSettings {
  houseSystem: HouseSystem;
  nodeType: NodeType;
}

export interface ChartView extends ChartSettings {
  planets: NatalPlanet[];
  aspects: NatalAspect[];
  nodes: { north: NodePosition; south: NodePosition; contacts: NodeContact[] };
  angles?: NatalAngles;
  houses?: NatalHouses;
  birthTimeKnown: boolean;
}

// ── Solar return against the birth chart ─────────────────────────────────────

/** An aspect from a solar return planet to a birth chart planet. */
export interface CrossAspect {
  id: string;
  returnPlanet: Planet;
  natalPlanet: Planet;
  aspect: Aspect;
}

/** What a solar return is compared with: the birth chart (every house system) and the cross-aspects. */
export interface SolarReturnComparison {
  natal: NatalChart;
  /** Return planets to natal planets, tightest first; the Sun to itself is left out (always exact). */
  aspects: CrossAspect[];
}

// ── Synastry: two birth charts compared ──────────────────────────────────────

/** The theme a synastry aspect is read under, see synastryTheme. */
export type SynastryTheme = "attraction" | "communication" | "support" | "friction";

/** An aspect from a planet of the first person's chart to a planet of the second's. */
export interface SynastryAspect {
  id: string;
  /** The first person's planet. */
  planetA: Planet;
  /** The second person's planet. */
  planetB: Planet;
  aspect: Aspect;
  theme: SynastryTheme;
}

/** What computeSynastry returns: both birth charts (every house system) and the aspects between them. */
export interface SynastryReading {
  a: NatalChart;
  b: NatalChart;
  /** Tightest first. */
  aspects: SynastryAspect[];
}
