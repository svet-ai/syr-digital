import type { LoadLevel, RoadSegment, SeriesPoint, TransportStats, ZoneId } from "@/lib/types";
import { hashString, mulberry32, round } from "@/lib/random";

/** Simulated transport indicators per demo zone. Not live GPS or sensor data. */
export const TRANSPORT: Record<ZoneId, TransportStats> = {
  center: { zoneId: "center", peakIntensity: 3150, congestionIndex: 78, avgSpeedKmh: 21, roadKm: 64, busRoutes: 14, trendPct: 4.1 },
  north: { zoneId: "north", peakIntensity: 2480, congestionIndex: 63, avgSpeedKmh: 27, roadKm: 72, busRoutes: 9, trendPct: 2.6 },
  northeast: { zoneId: "northeast", peakIntensity: 1620, congestionIndex: 47, avgSpeedKmh: 33, roadKm: 48, busRoutes: 5, trendPct: 6.8 },
  east: { zoneId: "east", peakIntensity: 1940, congestionIndex: 58, avgSpeedKmh: 29, roadKm: 55, busRoutes: 4, trendPct: 1.2 },
  west: { zoneId: "west", peakIntensity: 1380, congestionIndex: 36, avgSpeedKmh: 38, roadKm: 61, busRoutes: 6, trendPct: -0.8 },
  riverside: { zoneId: "riverside", peakIntensity: 1710, congestionIndex: 52, avgSpeedKmh: 31, roadKm: 43, busRoutes: 6, trendPct: 3.3 },
  leftbank: { zoneId: "leftbank", peakIntensity: 960, congestionIndex: 29, avgSpeedKmh: 44, roadKm: 37, busRoutes: 3, trendPct: 9.5 },
};

export function loadLevel(index: number): LoadLevel {
  if (index >= 65) return "high";
  if (index >= 45) return "medium";
  return "normal";
}

/** Illustrative road corridors (schematic lines, not surveyed geometry). */
export const ROADS: RoadSegment[] = [
  { id: "r1", name: "Орталық магистраль (шартты)", zoneIds: ["west", "center", "east"], path: [[65.43, 44.848], [65.476, 44.848], [65.503, 44.847], [65.53, 44.844], [65.578, 44.842]], load: 82, lengthKm: 11.8 },
  { id: "r2", name: "Солтүстік-оңтүстік дәліз (шартты)", zoneIds: ["north", "center", "riverside"], path: [[65.503, 44.885], [65.503, 44.861], [65.504, 44.847], [65.502, 44.834], [65.5, 44.816]], load: 71, lengthKm: 7.6 },
  { id: "r3", name: "Солтүстік айналма жол (шартты)", zoneIds: ["west", "north", "northeast"], path: [[65.44, 44.872], [65.476, 44.876], [65.53, 44.874], [65.578, 44.872]], load: 49, lengthKm: 10.9 },
  { id: "r4", name: "Жағалау жолы (шартты)", zoneIds: ["riverside"], path: [[65.459, 44.826], [65.5, 44.824], [65.545, 44.822]], load: 55, lengthKm: 6.9 },
  { id: "r5", name: "Сол жағалауға өтетін көпір бағыты (шартты)", zoneIds: ["riverside", "leftbank"], path: [[65.502, 44.82], [65.502, 44.811], [65.501, 44.8], [65.5, 44.787]], load: 44, lengthKm: 3.8 },
  { id: "r6", name: "Өнеркәсіптік көше (шартты)", zoneIds: ["east", "northeast"], path: [[65.555, 44.831], [65.555, 44.855], [65.556, 44.881]], load: 58, lengthKm: 5.7 },
  { id: "r7", name: "Батыс көшесі (шартты)", zoneIds: ["west"], path: [[65.451, 44.837], [65.452, 44.856], [65.452, 44.875]], load: 32, lengthKm: 4.4 },
];

export interface Hotspot {
  id: string;
  zoneId: ZoneId;
  name: string;
  issue: string;
  delayMin: number;
  load: number;
}

export const TRANSPORT_HOTSPOTS: Hotspot[] = [
  { id: "h1", zoneId: "center", name: "Орталық қиылыс №1 (демо)", issue: "Кешкі шыңда ұзақ бағдаршам циклі", delayMin: 9, load: 88 },
  { id: "h2", zoneId: "center", name: "Базар маңы (демо)", issue: "Көшеде тұраққа қою салдарынан өткізу қабілеті төмен", delayMin: 7, load: 81 },
  { id: "h3", zoneId: "north", name: "Солтүстік қиылыс (демо)", issue: "Мектеп маңында таңғы жүктеме", delayMin: 6, load: 72 },
  { id: "h4", zoneId: "east", name: "Жүк көлігі бағыты (демо)", issue: "Ауыр жүк көлігінің қала ішімен өтуі", delayMin: 5, load: 64 },
  { id: "h5", zoneId: "riverside", name: "Көпір алды учаскесі (демо)", issue: "Бір бағыттағы тар өткел", delayMin: 6, load: 69 },
];

export type TransportPeriod = "day" | "week" | "month";

const HOURLY_SHAPE = [0.18, 0.12, 0.09, 0.08, 0.1, 0.2, 0.45, 0.82, 0.95, 0.78, 0.66, 0.64, 0.7, 0.68, 0.63, 0.67, 0.78, 0.94, 1, 0.86, 0.64, 0.47, 0.34, 0.24];
const WEEK_DAYS = ["Дс", "Сс", "Ср", "Бс", "Жм", "Сб", "Жс"];
const WEEK_SHAPE = [0.97, 0.95, 0.96, 0.98, 1, 0.78, 0.66];

/** Traffic intensity series (vehicles per hour or per day, simulated). */
export function trafficSeries(zoneId: ZoneId, period: TransportPeriod): SeriesPoint[] {
  const s = TRANSPORT[zoneId];
  const rnd = mulberry32(hashString(`traffic-${zoneId}-${period}`));
  if (period === "day") {
    return HOURLY_SHAPE.map((k, h) => ({
      label: `${String(h).padStart(2, "0")}:00`,
      value: Math.round(s.peakIntensity * k * (0.94 + rnd() * 0.12)),
    }));
  }
  const dailyTotal = s.peakIntensity * 11.5;
  if (period === "week") {
    return WEEK_DAYS.map((d, i) => ({ label: d, value: Math.round(dailyTotal * WEEK_SHAPE[i] * (0.95 + rnd() * 0.1)) }));
  }
  return Array.from({ length: 30 }, (_, i) => {
    const dow = i % 7;
    return { label: `${i + 1}`, value: Math.round(dailyTotal * WEEK_SHAPE[dow] * (0.93 + rnd() * 0.14)) };
  });
}

export function periodUnit(period: TransportPeriod): string {
  return period === "day" ? "көлік/сағ" : "көлік/тәул.";
}

export function cityTransportSummary() {
  const list = Object.values(TRANSPORT);
  const totalPeak = list.reduce((s, t) => s + t.peakIntensity, 0);
  const avgCongestion = round(list.reduce((s, t) => s + t.congestionIndex, 0) / list.length, 0);
  const avgSpeed = round(list.reduce((s, t) => s + t.avgSpeedKmh, 0) / list.length, 0);
  const trend = round(list.reduce((s, t) => s + t.trendPct * t.peakIntensity, 0) / totalPeak, 1);
  return { totalPeak, avgCongestion, avgSpeed, trend };
}
