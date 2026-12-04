import type { SeriesPoint, WaterStats, ZoneId } from "@/lib/types";
import { hashString, mulberry32, round } from "@/lib/random";

/** Simulated water indicators per demo zone (m³). Not utility meter readings. */
export const WATER: Record<ZoneId, WaterStats> = {
  center: { zoneId: "center", dailyM3: 15800, lossPct: 17, networkKm: 92, wornPipesPct: 46, trendPct: 1.8 },
  north: { zoneId: "north", dailyM3: 17600, lossPct: 14, networkKm: 104, wornPipesPct: 38, trendPct: 2.4 },
  northeast: { zoneId: "northeast", dailyM3: 9100, lossPct: 9, networkKm: 61, wornPipesPct: 18, trendPct: 5.9 },
  east: { zoneId: "east", dailyM3: 13200, lossPct: 21, networkKm: 70, wornPipesPct: 52, trendPct: 0.6 },
  west: { zoneId: "west", dailyM3: 11400, lossPct: 19, networkKm: 88, wornPipesPct: 49, trendPct: 1.1 },
  riverside: { zoneId: "riverside", dailyM3: 9800, lossPct: 12, networkKm: 57, wornPipesPct: 31, trendPct: 2.9 },
  leftbank: { zoneId: "leftbank", dailyM3: 5200, lossPct: 7, networkKm: 39, wornPipesPct: 9, trendPct: 11.2 },
};

export type WaterPeriod = "daily" | "monthly";

const MONTHS = ["Қаң", "Ақп", "Нау", "Сәу", "Мам", "Мау", "Шіл", "Там", "Қыр", "Қаз", "Қар", "Жел"];
/** Kyzylorda has a hot, dry summer, so the demo profile peaks in June–August. */
const MONTH_SHAPE = [0.82, 0.8, 0.86, 0.95, 1.08, 1.24, 1.32, 1.28, 1.1, 0.93, 0.84, 0.82];

/** Daily series: last 30 days in m³/day. Monthly: thousand m³ per month. */
export function waterSeries(zoneId: ZoneId, period: WaterPeriod): SeriesPoint[] {
  const s = WATER[zoneId];
  const rnd = mulberry32(hashString(`water-${zoneId}-${period}`));
  if (period === "daily") {
    return Array.from({ length: 30 }, (_, i) => ({
      label: `${i + 1}`,
      value: Math.round(s.dailyM3 * (i % 7 >= 5 ? 1.06 : 1) * (0.93 + rnd() * 0.14)),
    }));
  }
  return MONTHS.map((m, i) => ({
    label: m,
    value: round((s.dailyM3 * 30.4 * MONTH_SHAPE[i] * (0.96 + rnd() * 0.08)) / 1000, 1),
  }));
}

export function waterLossM3(zoneId: ZoneId): number {
  const s = WATER[zoneId];
  return Math.round((s.dailyM3 * s.lossPct) / 100);
}

export function waterRisk(zoneId: ZoneId): "normal" | "medium" | "high" {
  const s = WATER[zoneId];
  const score = s.lossPct * 2 + s.wornPipesPct * 0.6;
  if (score >= 60) return "high";
  if (score >= 40) return "medium";
  return "normal";
}

export function cityWaterSummary() {
  const list = Object.values(WATER);
  const totalDaily = list.reduce((s, w) => s + w.dailyM3, 0);
  const avgLoss = round(list.reduce((s, w) => s + w.lossPct * w.dailyM3, 0) / totalDaily, 1);
  const lossM3 = list.reduce((s, w) => s + (w.dailyM3 * w.lossPct) / 100, 0);
  const trend = round(list.reduce((s, w) => s + w.trendPct * w.dailyM3, 0) / totalDaily, 1);
  return { totalDaily, avgLoss, lossM3: Math.round(lossM3), trend };
}

export const WATER_INTEGRATION_STEPS = [
  {
    title: "Деректер көзін анықтау",
    text: "Су арнасы операторының есептеу жүйесі, сорғы станцияларының SCADA жүйесі және ақылды есептегіштер деректерінің құрамы мен жиілігін келісу.",
  },
  {
    title: "Қауіпсіз байланыс арнасы",
    text: "Деректерді ресми API немесе тұрақты экспорт (CSV/JSON) арқылы шифрланған арнамен алу, қолжетімділікті рөлдер бойынша шектеу.",
  },
  {
    title: "Аймақтарға байлау",
    text: "Әр есептеу торабын бірыңғай zoneId идентификаторына сәйкестендіру — платформаның қалған модульдері өзгеріссіз жұмыс істейді.",
  },
  {
    title: "Валидация және сапа бақылауы",
    text: "Бос мәндерді, аномалияларды және уақыт белгілерін тексеру; демо деректер мен расталған деректерді бөлек сақтау.",
  },
];
