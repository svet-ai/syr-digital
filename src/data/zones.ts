import type { LngLat, Zone, ZoneId } from "@/lib/types";
import { hashString, mulberry32 } from "@/lib/random";

/**
 * Real Kyzylorda neighbourhoods (microdistricts and settlements within the
 * city administration). Anchor points are taken from 2GIS address listings
 * (see `locationSource`). The polygons are APPROXIMATE areas drawn around
 * those anchors: official boundaries are not published as open data.
 */

const KM_PER_DEG_LAT = 111.2;
const KM_PER_DEG_LNG = 78.9; // at ~44.8° N

/** Irregular, deterministic ring of radius ≈ r km around an anchor. */
function areaRing(id: string, [lng, lat]: LngLat, rKm: number): LngLat[] {
  const rnd = mulberry32(hashString(`zone-${id}`));
  const n = 14;
  const ring: LngLat[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = rKm * (0.82 + rnd() * 0.3);
    ring.push([Number((lng + (Math.cos(a) * r) / KM_PER_DEG_LNG).toFixed(5)), Number((lat + (Math.sin(a) * r) / KM_PER_DEG_LAT).toFixed(5))]);
  }
  ring.push(ring[0]);
  return ring;
}

type ZoneInput = Omit<Zone, "polygon"> & { radiusKm: number };

function zone(z: ZoneInput): Zone {
  const { radiusKm, ...rest } = z;
  return { ...rest, polygon: areaRing(z.id, z.center, radiusKm) };
}

const SRC_2GIS = "2ГИС мекенжай тізімі";

export const ZONES: Zone[] = [
  zone({
    id: "center",
    name: "Қала орталығы",
    shortName: "Орталық",
    description: "Тарихи орталық: теміржол вокзалы, Қорқыт Ата университеті, Әйтеке би және Абай даңғылы маңы.",
    center: [65.502, 44.847],
    radiusKm: 1.3,
    locationSource: `${SRC_2GIS}: теміржол вокзалы (Жаңәділов к., 18а), Қорқыт Ата университеті (Әйтеке би к., 29а)`,
    populationK: 64,
    areaKm2: 5.3,
    profile: "business",
  }),
  zone({
    id: "titov",
    name: "Титов кенті",
    shortName: "Титов",
    description: "Қаланың солтүстік-батысындағы жеке тұрғын үйлер басым кент.",
    center: [65.459, 44.877],
    radiusKm: 1.0,
    locationSource: `${SRC_2GIS}: посёлок Титова, Қоғалы к., 1`,
    populationK: 27,
    areaKm2: 3.1,
    profile: "residential",
  }),
  zone({
    id: "akmeshit",
    name: "Ақмешіт – Мерей",
    shortName: "Ақмешіт–Мерей",
    description: "Қаланың батыс бөлігіндегі Ақмешіт және Мерей шағын аудандары: көпқабатты тұрғын үйлер мен емханалар.",
    center: [65.4705, 44.8505],
    radiusKm: 1.0,
    locationSource: `${SRC_2GIS}: Ақмешіт ы.а., 9 («Сенім» емханасы); Мерей ы.а., 1`,
    populationK: 46,
    areaKm2: 3.2,
    profile: "residential",
  }),
  zone({
    id: "levyibereg",
    name: "Левый Берег ы.а.",
    shortName: "Левый Берег",
    description: "Қаланың оңтүстік-батысындағы шағын аудан: автовокзал, тұрғын кварталдар.",
    center: [65.476, 44.8275],
    radiusKm: 0.95,
    locationSource: `${SRC_2GIS}: Левый Берег ы.а., 10 және 188 (автовокзал)`,
    populationK: 33,
    areaKm2: 2.8,
    profile: "mixed",
  }),
  zone({
    id: "shugyla",
    name: "Шұғыла ы.а.",
    shortName: "Шұғыла",
    description: "Қаланың шығыс бөлігіндегі тығыз қоныстанған шағын аудан.",
    center: [65.5305, 44.8365],
    radiusKm: 0.8,
    locationSource: `${SRC_2GIS}: Шұғыла ы.а., 7`,
    populationK: 38,
    areaKm2: 2.0,
    profile: "residential",
  }),
  zone({
    id: "saulet",
    name: "Саулет ы.а.",
    shortName: "Саулет",
    description: "Шығыстағы жаңа тұрғын шағын аудан, облыстық көпбейінді аурухана маңы.",
    center: [65.5265, 44.8205],
    radiusKm: 0.75,
    locationSource: `${SRC_2GIS}: Саулет ы.а., 8`,
    populationK: 24,
    areaKm2: 1.8,
    profile: "mixed",
  }),
  zone({
    id: "solzhagalau",
    name: "Сол жағалау – Арай",
    shortName: "Сол жағалау",
    description: "Сырдарияның сол жағалауындағы жаңа әкімшілік орталық: облыс әкімдігі, Арай тұрғын ауданы, жаңа әлеуметтік нысандар.",
    center: [65.515, 44.7935],
    radiusKm: 1.25,
    locationSource: `${SRC_2GIS}: облыс әкімі аппараты (Сұлтан Бейбарыс к., 1); Арай тұрғын ауданы`,
    populationK: 29,
    areaKm2: 4.9,
    profile: "development",
  }),
  zone({
    id: "tasboget",
    name: "Тасбөгет кенті",
    shortName: "Тасбөгет",
    description: "Қала әкімшілігіне қарасты оңтүстік-шығыстағы кент: жеке тұрғын үйлер мен халыққа қызмет көрсету орталығы.",
    center: [65.558, 44.768],
    radiusKm: 1.1,
    locationSource: `${SRC_2GIS}: пос. Тасбогет, А. Жанкин к., 4`,
    populationK: 31,
    areaKm2: 3.8,
    profile: "residential",
  }),
];

export const ZONE_IDS = ZONES.map((z) => z.id) as ZoneId[];

const ZONE_MAP = new Map(ZONES.map((z) => [z.id, z]));

export function getZone(id: ZoneId): Zone {
  const z = ZONE_MAP.get(id);
  if (!z) throw new Error(`Unknown zone: ${id}`);
  return z;
}

export function isZoneId(value: unknown): value is ZoneId {
  return typeof value === "string" && ZONE_MAP.has(value as ZoneId);
}

/** Sum of the estimated populations of the modelled neighbourhoods (not the whole city). */
export const TOTAL_POPULATION_K = ZONES.reduce((s, z) => s + z.populationK, 0);
