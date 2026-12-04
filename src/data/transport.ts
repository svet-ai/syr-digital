import type { LoadLevel, RoadSegment, SeriesPoint, TransportStats, ZoneId } from "@/lib/types";
import { hashString, mulberry32, round } from "@/lib/random";

/** Model-estimated transport indicators per neighbourhood. Not live GPS or sensor data. */
export const TRANSPORT: Record<ZoneId, TransportStats> = {
  center: { zoneId: "center", peakIntensity: 3240, congestionIndex: 79, avgSpeedKmh: 21, roadKm: 58, busRoutes: 18, trendPct: 3.8 },
  titov: { zoneId: "titov", peakIntensity: 1180, congestionIndex: 38, avgSpeedKmh: 37, roadKm: 41, busRoutes: 4, trendPct: 1.1 },
  akmeshit: { zoneId: "akmeshit", peakIntensity: 2160, congestionIndex: 61, avgSpeedKmh: 28, roadKm: 36, busRoutes: 9, trendPct: 2.7 },
  levyibereg: { zoneId: "levyibereg", peakIntensity: 1890, congestionIndex: 57, avgSpeedKmh: 30, roadKm: 33, busRoutes: 11, trendPct: 2.2 },
  shugyla: { zoneId: "shugyla", peakIntensity: 1960, congestionIndex: 63, avgSpeedKmh: 27, roadKm: 24, busRoutes: 8, trendPct: 3.1 },
  saulet: { zoneId: "saulet", peakIntensity: 1420, congestionIndex: 49, avgSpeedKmh: 32, roadKm: 21, busRoutes: 6, trendPct: 5.4 },
  solzhagalau: { zoneId: "solzhagalau", peakIntensity: 1350, congestionIndex: 42, avgSpeedKmh: 39, roadKm: 46, busRoutes: 7, trendPct: 9.6 },
  tasboget: { zoneId: "tasboget", peakIntensity: 1020, congestionIndex: 35, avgSpeedKmh: 40, roadKm: 52, busRoutes: 5, trendPct: 1.9 },
};

export function loadLevel(index: number): LoadLevel {
  if (index >= 65) return "high";
  if (index >= 45) return "medium";
  return "normal";
}

/** Main streets of Kyzylorda (real names). Load values are model estimates. Geometry comes from OSM on the map. */
export const ROADS: RoadSegment[] = [
  { id: "r1", name: "Абай даңғылы", zoneIds: ["center", "saulet"], load: 81, lengthKm: 6.2 },
  { id: "r2", name: "Әйтеке би көшесі", zoneIds: ["center"], load: 74, lengthKm: 3.4 },
  { id: "r3", name: "Желтоқсан көшесі", zoneIds: ["center", "solzhagalau"], load: 68, lengthKm: 4.1 },
  { id: "r4", name: "Нұрсұлтан Назарбаев даңғылы", zoneIds: ["saulet", "solzhagalau"], load: 57, lengthKm: 5.8 },
  { id: "r5", name: "Жахаев көшесі", zoneIds: ["center", "shugyla"], load: 62, lengthKm: 3.9 },
  { id: "r6", name: "Әбілқайыр хан көшесі", zoneIds: ["akmeshit", "center"], load: 59, lengthKm: 4.6 },
  { id: "r7", name: "Абуов көшесі", zoneIds: ["akmeshit", "levyibereg"], load: 47, lengthKm: 2.9 },
  { id: "r8", name: "Сұлтан Бейбарыс көшесі", zoneIds: ["solzhagalau"], load: 38, lengthKm: 3.2 },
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
  { id: "h1", zoneId: "center", name: "Абай даңғылы – Әйтеке би көшесі маңы", issue: "Кешкі шыңда бағдаршам циклі ұзақ (бағалау)", delayMin: 9, load: 88 },
  { id: "h2", zoneId: "center", name: "Теміржол вокзалы алаңы", issue: "Пойыз келу уақытында такси мен жеке көлік шоғырланады", delayMin: 7, load: 80 },
  { id: "h3", zoneId: "shugyla", name: "Жахаев көшесі (Шұғыла тұсы)", issue: "Мектеп маңында таңғы жүктеме", delayMin: 6, load: 71 },
  { id: "h4", zoneId: "akmeshit", name: "Әбілқайыр хан көшесі (Ақмешіт тұсы)", issue: "Көше бойына тұраққа қою өткізу қабілетін азайтады", delayMin: 6, load: 68 },
  { id: "h5", zoneId: "solzhagalau", name: "Сол жағалауға өтетін көпір", issue: "Жұмыс басталар/аяқталар уақытта бір бағыттағы ағын", delayMin: 7, load: 74 },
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
