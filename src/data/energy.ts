import type { EnergyStats, SeriesPoint, ZoneId } from "@/lib/types";
import { hashString, mulberry32, round } from "@/lib/random";

/** Model-estimated electricity indicators per neighbourhood (MWh). Not grid operator data. */
export const ENERGY: Record<ZoneId, EnergyStats> = {
  center: { zoneId: "center", dailyMWh: 236, peakLoadPct: 86, ledSharePct: 64, trendPct: 3.0 },
  titov: { zoneId: "titov", dailyMWh: 71, peakLoadPct: 69, ledSharePct: 26, trendPct: 1.3 },
  akmeshit: { zoneId: "akmeshit", dailyMWh: 132, peakLoadPct: 78, ledSharePct: 39, trendPct: 2.4 },
  levyibereg: { zoneId: "levyibereg", dailyMWh: 104, peakLoadPct: 72, ledSharePct: 44, trendPct: 2.0 },
  shugyla: { zoneId: "shugyla", dailyMWh: 109, peakLoadPct: 81, ledSharePct: 52, trendPct: 2.6 },
  saulet: { zoneId: "saulet", dailyMWh: 76, peakLoadPct: 63, ledSharePct: 71, trendPct: 4.9 },
  solzhagalau: { zoneId: "solzhagalau", dailyMWh: 118, peakLoadPct: 58, ledSharePct: 88, trendPct: 9.1 },
  tasboget: { zoneId: "tasboget", dailyMWh: 79, peakLoadPct: 74, ledSharePct: 22, trendPct: 1.5 },
};

export type EnergyPeriod = "daily" | "monthly";

const HOURLY_SHAPE = [0.55, 0.5, 0.47, 0.46, 0.48, 0.56, 0.7, 0.84, 0.92, 0.95, 0.96, 0.97, 0.95, 0.94, 0.95, 0.96, 0.97, 1, 0.99, 0.95, 0.88, 0.78, 0.68, 0.6];
const MONTHS = ["Қаң", "Ақп", "Нау", "Сәу", "Мам", "Мау", "Шіл", "Там", "Қыр", "Қаз", "Қар", "Жел"];
/** Demo profile: winter heating/lighting and summer cooling peaks. */
const MONTH_SHAPE = [1.18, 1.12, 1.0, 0.9, 0.88, 1.02, 1.14, 1.1, 0.92, 0.94, 1.06, 1.2];

/** Daily: hourly load in MW for a typical day. Monthly: MWh per month. */
export function energySeries(zoneId: ZoneId, period: EnergyPeriod): SeriesPoint[] {
  const s = ENERGY[zoneId];
  const rnd = mulberry32(hashString(`energy-${zoneId}-${period}`));
  if (period === "daily") {
    const avgMw = s.dailyMWh / 24;
    const norm = HOURLY_SHAPE.reduce((a, b) => a + b, 0) / 24;
    return HOURLY_SHAPE.map((k, h) => ({
      label: `${String(h).padStart(2, "0")}:00`,
      value: round((avgMw * k * (0.96 + rnd() * 0.08)) / norm, 1),
    }));
  }
  return MONTHS.map((m, i) => ({ label: m, value: Math.round(s.dailyMWh * 30.4 * MONTH_SHAPE[i] * (0.97 + rnd() * 0.06)) }));
}

export function energyLoadLevel(peakLoadPct: number): "normal" | "medium" | "high" {
  if (peakLoadPct >= 80) return "high";
  if (peakLoadPct >= 65) return "medium";
  return "normal";
}

export interface SavingOpportunity {
  id: string;
  title: string;
  description: string;
  /** Estimated saving, MWh per year (illustrative calculation). */
  savingMWhYear: number;
  zoneId: ZoneId;
}

/**
 * Template-based saving estimates. Formulas are deliberately simple and
 * transparent: share of consumption × typical saving coefficient.
 */
export function savingOpportunities(): SavingOpportunity[] {
  const out: SavingOpportunity[] = [];
  for (const s of Object.values(ENERGY)) {
    if (s.ledSharePct < 60) {
      // Street lighting ≈ 4% of zone consumption, LED saves ≈ 50% of that share.
      const saving = s.dailyMWh * 365 * 0.04 * 0.5 * ((100 - s.ledSharePct) / 100);
      out.push({
        id: `led-${s.zoneId}`,
        zoneId: s.zoneId,
        title: "Көше жарығын LED-ке ауыстыру",
        description: `LED үлесі ${s.ledSharePct}%. Қалған шамдарды ауыстыру және түнгі жарықты реттеу.`,
        savingMWhYear: Math.round(saving),
      });
    }
    if (s.peakLoadPct >= 75) {
      const saving = s.dailyMWh * 365 * 0.03;
      out.push({
        id: `peak-${s.zoneId}`,
        zoneId: s.zoneId,
        title: "Шыңдық жүктемені басқару",
        description: `Шыңдық жүктеме ${s.peakLoadPct}%. Ірі тұтынушылармен жүктемені ауыстыру және ақылды есептеу.`,
        savingMWhYear: Math.round(saving),
      });
    }
  }
  return out.sort((a, b) => b.savingMWhYear - a.savingMWhYear);
}

export function cityEnergySummary() {
  const list = Object.values(ENERGY);
  const totalDaily = list.reduce((s, e) => s + e.dailyMWh, 0);
  const avgPeak = round(list.reduce((s, e) => s + e.peakLoadPct * e.dailyMWh, 0) / totalDaily, 0);
  const trend = round(list.reduce((s, e) => s + e.trendPct * e.dailyMWh, 0) / totalDaily, 1);
  return { totalDaily, avgPeak, trend };
}
