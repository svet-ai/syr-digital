import type { LngLat, Zone, ZoneId } from "@/lib/types";

/**
 * Illustrative demonstration zones of Kyzylorda.
 * These are NOT official administrative districts or verified boundaries:
 * they are simple shapes placed around the approximate city centre
 * (44.85 N, 65.50 E) to demonstrate the digital-twin workflow.
 */

function chamferedRect(west: number, south: number, east: number, north: number, c = 0.004): LngLat[] {
  return [
    [west + c, south],
    [east - c, south],
    [east, south + c * 0.7],
    [east, north - c * 0.7],
    [east - c, north],
    [west + c, north],
    [west, north - c * 0.7],
    [west, south + c * 0.7],
    [west + c, south],
  ];
}

function centroid(ring: LngLat[]): LngLat {
  const pts = ring.slice(0, -1);
  const lng = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const lat = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return [Number(lng.toFixed(5)), Number(lat.toFixed(5))];
}

function zone(z: Omit<Zone, "center" | "polygon"> & { bbox: [number, number, number, number] }): Zone {
  const polygon = chamferedRect(...z.bbox);
  const { bbox: _bbox, ...rest } = z;
  void _bbox;
  return { ...rest, polygon, center: centroid(polygon) };
}

export const ZONES: Zone[] = [
  zone({
    id: "center",
    name: "Орталық аймақ",
    shortName: "Орталық",
    description: "Әкімшілік, сауда және қызмет көрсету нысандары шоғырланған іскерлік орталық.",
    bbox: [65.476, 44.836, 65.529, 44.859],
    populationK: 46,
    areaKm2: 9.8,
    profile: "business",
  }),
  zone({
    id: "north",
    name: "Солтүстік тұрғын аймақ",
    shortName: "Солтүстік",
    description: "Көпқабатты және жеке тұрғын үйлер басым тығыз қоныстанған аймақ.",
    bbox: [65.476, 44.861, 65.529, 44.886],
    populationK: 58,
    areaKm2: 11.2,
    profile: "residential",
  }),
  zone({
    id: "northeast",
    name: "Солтүстік-шығыс аймақ",
    shortName: "Солт.-шығыс",
    description: "Жаңа тұрғын кварталдар мен әлеуметтік нысандар салынып жатқан аралас аймақ.",
    bbox: [65.531, 44.857, 65.58, 44.882],
    populationK: 34,
    areaKm2: 10.4,
    profile: "mixed",
  }),
  zone({
    id: "east",
    name: "Шығыс өнеркәсіп аймағы",
    shortName: "Шығыс",
    description: "Өндірістік кәсіпорындар, қоймалар және логистикалық нысандар орналасқан аймақ.",
    bbox: [65.531, 44.83, 65.58, 44.855],
    populationK: 21,
    areaKm2: 12.6,
    profile: "industrial",
  }),
  zone({
    id: "west",
    name: "Батыс аймақ",
    shortName: "Батыс",
    description: "Жеке тұрғын үйлер мен шағын кәсіпкерлік нысандары басым аймақ.",
    bbox: [65.428, 44.836, 65.474, 44.876],
    populationK: 39,
    areaKm2: 13.1,
    profile: "residential",
  }),
  zone({
    id: "riverside",
    name: "Сыр жағалауы аймағы",
    shortName: "Жағалау",
    description: "Өзен жағалауындағы демалыс аймақтары мен тұрғын кварталдар.",
    bbox: [65.458, 44.814, 65.546, 44.834],
    populationK: 31,
    areaKm2: 10.9,
    profile: "mixed",
  }),
  zone({
    id: "leftbank",
    name: "Сол жағалау даму аймағы",
    shortName: "Сол жағалау",
    description: "Жаңа құрылыс пен инфрақұрылымды кеңейтуге арналған перспективалы аймақ.",
    bbox: [65.464, 44.786, 65.54, 44.811],
    populationK: 18,
    areaKm2: 14.3,
    profile: "development",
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

export const TOTAL_POPULATION_K = ZONES.reduce((s, z) => s + z.populationK, 0);
