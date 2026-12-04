/**
 * Shared domain types for SYR DIGITAL.
 *
 * Every dataset is keyed by the same `ZoneId`, so a real data source
 * (municipal API, IoT sensors, utility exports) can later replace any
 * single demo dataset without touching the others.
 */

export type ZoneId =
  | "center"
  | "titov"
  | "akmeshit"
  | "levyibereg"
  | "shugyla"
  | "saulet"
  | "solzhagalau"
  | "tasboget";

/** Where a dataset comes from. Only "demo" exists in this MVP. */
export type DataSource = "demo" | "verified";

export type LoadLevel = "normal" | "medium" | "high";

export type LngLat = [number, number];

export interface Zone {
  id: ZoneId;
  name: string;
  shortName: string;
  description: string;
  /** Polygon ring, [lng, lat], closed. Approximate area around the real neighbourhood, not an official boundary. */
  polygon: LngLat[];
  center: LngLat;
  /** Where the anchor location comes from. */
  locationSource: string;
  /** Estimated population, thousand people (model estimate; no official per-district figure published). */
  populationK: number;
  areaKm2: number;
  /** Dominant land use, for templates and the 3D scene. */
  profile: "business" | "residential" | "industrial" | "mixed" | "development";
}

export interface TransportStats {
  zoneId: ZoneId;
  /** Vehicles per hour at peak (simulated). */
  peakIntensity: number;
  /** Congestion index 0–100 (simulated). */
  congestionIndex: number;
  avgSpeedKmh: number;
  roadKm: number;
  busRoutes: number;
  /** Weekly trend, percent change vs previous week. */
  trendPct: number;
}

export interface WaterStats {
  zoneId: ZoneId;
  /** Average daily consumption, m³ per day (simulated). */
  dailyM3: number;
  /** Estimated network loss share, percent (simulated). */
  lossPct: number;
  networkKm: number;
  /** Network wear, percent of pipes older than service life (simulated). */
  wornPipesPct: number;
  trendPct: number;
}

export interface EnergyStats {
  zoneId: ZoneId;
  /** Average daily consumption, MWh per day (simulated). */
  dailyMWh: number;
  /** Peak load as a share of available substation capacity, percent (simulated). */
  peakLoadPct: number;
  /** Street lighting share of LED, percent (simulated). */
  ledSharePct: number;
  trendPct: number;
}

export interface InfrastructureStats {
  zoneId: ZoneId;
  /** Condition index 0–100 (simulated). */
  conditionIndex: number;
  schools: number;
  clinics: number;
  parksHa: number;
  trendPct: number;
}

export type PoiKind =
  | "traffic"
  | "bus"
  | "water"
  | "energy"
  | "school"
  | "clinic"
  | "admin";

export type MapLayerKey = "all" | "transport" | "water" | "energy" | "infrastructure";

export interface Poi {
  id: string;
  kind: PoiKind;
  layer: Exclude<MapLayerKey, "all">;
  name: string;
  zoneId: ZoneId;
  position: LngLat;
  status: LoadLevel;
  detail: string;
}

export interface RoadSegment {
  id: string;
  name: string;
  zoneIds: ZoneId[];
  /** Load 0–100 at evening peak (simulated). */
  load: number;
  lengthKm: number;
}

export interface SeriesPoint {
  label: string;
  value: number;
}

export interface KpiValue {
  label: string;
  value: string;
  unit: string;
  trendPct: number;
  /** When true, an increase is good (e.g. infrastructure index). */
  higherIsBetter: boolean;
  hint: string;
}
