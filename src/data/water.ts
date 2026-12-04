import type { SeriesPoint, WaterStats, ZoneId } from "@/lib/types";
import { hashString, mulberry32, round } from "@/lib/random";

/** Model-estimated water indicators per neighbourhood (m³). Not utility meter readings. */
export const WATER: Record<ZoneId, WaterStats> = {
  center: { zoneId: "center", dailyM3: 19800, lossPct: 18, networkKm: 96, wornPipesPct: 48, trendPct: 1.6 },
  titov: { zoneId: "titov", dailyM3: 7400, lossPct: 21, networkKm: 58, wornPipesPct: 55, trendPct: 0.9 },
  akmeshit: { zoneId: "akmeshit", dailyM3: 13100, lossPct: 15, networkKm: 49, wornPipesPct: 37, trendPct: 2.1 },
  levyibereg: { zoneId: "levyibereg", dailyM3: 9300, lossPct: 16, networkKm: 44, wornPipesPct: 41, trendPct: 1.8 },
  shugyla: { zoneId: "shugyla", dailyM3: 10900, lossPct: 13, networkKm: 31, wornPipesPct: 29, trendPct: 2.4 },
  saulet: { zoneId: "saulet", dailyM3: 6600, lossPct: 9, networkKm: 26, wornPipesPct: 14, trendPct: 5.2 },
  solzhagalau: { zoneId: "solzhagalau", dailyM3: 8400, lossPct: 7, networkKm: 52, wornPipesPct: 8, trendPct: 10.4 },
  tasboget: { zoneId: "tasboget", dailyM3: 8100, lossPct: 22, networkKm: 63, wornPipesPct: 57, trendPct: 1.2 },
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
    text: "Бос мәндерді, аномалияларды және уақыт белгілерін тексеру; бағалау деректері мен расталған деректерді бөлек сақтау.",
  },
];
