import type { InfrastructureStats, Poi, ZoneId } from "@/lib/types";
import { round } from "@/lib/random";

/** Model-estimated infrastructure condition per neighbourhood. */
export const INFRASTRUCTURE: Record<ZoneId, InfrastructureStats> = {
  center: { zoneId: "center", conditionIndex: 73, schools: 11, clinics: 7, parksHa: 34, trendPct: 1.4 },
  titov: { zoneId: "titov", conditionIndex: 52, schools: 4, clinics: 1, parksHa: 3, trendPct: 0.3 },
  akmeshit: { zoneId: "akmeshit", conditionIndex: 66, schools: 7, clinics: 3, parksHa: 9, trendPct: 1.0 },
  levyibereg: { zoneId: "levyibereg", conditionIndex: 61, schools: 5, clinics: 2, parksHa: 6, trendPct: 0.8 },
  shugyla: { zoneId: "shugyla", conditionIndex: 68, schools: 6, clinics: 2, parksHa: 7, trendPct: 1.7 },
  saulet: { zoneId: "saulet", conditionIndex: 78, schools: 4, clinics: 2, parksHa: 8, trendPct: 3.2 },
  solzhagalau: { zoneId: "solzhagalau", conditionIndex: 86, schools: 5, clinics: 2, parksHa: 26, trendPct: 5.8 },
  tasboget: { zoneId: "tasboget", conditionIndex: 55, schools: 5, clinics: 1, parksHa: 4, trendPct: 0.6 },
};

export function conditionLevel(index: number): "normal" | "medium" | "high" {
  // "high" here means high concern (poor condition).
  if (index < 60) return "high";
  if (index < 72) return "medium";
  return "normal";
}

export function cityInfrastructureSummary() {
  const list = Object.values(INFRASTRUCTURE);
  const avg = round(list.reduce((s, i) => s + i.conditionIndex, 0) / list.length, 0);
  const trend = round(list.reduce((s, i) => s + i.trendPct, 0) / list.length, 1);
  const schools = list.reduce((s, i) => s + i.schools, 0);
  const clinics = list.reduce((s, i) => s + i.clinics, 0);
  return { avg, trend, schools, clinics };
}

/**
 * Real facilities of Kyzylorda. Names and coordinates are from 2GIS listings;
 * the status/detail text is a model estimate (no live telemetry).
 */
export const POIS: Poi[] = [
  // Transport
  { id: "t1", kind: "traffic", layer: "transport", name: "Қызылорда теміржол вокзалы", zoneId: "center", position: [65.495174, 44.85451], status: "high", detail: "Жаңәділов к., 18а · шыңдағы кідіріс ~7 мин (бағалау)" },
  { id: "t2", kind: "bus", layer: "transport", name: "Қызылорда автовокзалы", zoneId: "levyibereg", position: [65.467033, 44.827565], status: "medium", detail: "Левый Берег ы.а., 188 · қалааралық бағыттар" },
  // Water
  { id: "w1", kind: "water", layer: "water", name: "«Қызылорда су жүйесі» МКК", zoneId: "solzhagalau", position: [65.507033, 44.821432], status: "medium", detail: "Желтоқсан к., 156 · қалалық су операторы" },
  // Energy
  { id: "e1", kind: "energy", layer: "energy", name: "Қызылорда жылу электр орталығы", zoneId: "titov", position: [65.463377, 44.86462], status: "high", detail: "Марал Ишан к., 1 · шыңдық жүктеме жоғары (бағалау)" },
  // Infrastructure
  { id: "i1", kind: "admin", layer: "infrastructure", name: "Қызылорда облысы әкімінің аппараты", zoneId: "solzhagalau", position: [65.515278, 44.786821], status: "normal", detail: "Сұлтан Бейбарыс к., 1" },
  { id: "i2", kind: "school", layer: "infrastructure", name: "Қорқыт Ата атындағы Қызылорда университеті", zoneId: "center", position: [65.505009, 44.843633], status: "normal", detail: "Әйтеке би к., 29а · бас ғимарат" },
  { id: "i3", kind: "clinic", layer: "infrastructure", name: "Облыстық көпбейінді аурухана", zoneId: "saulet", position: [65.521969, 44.809432], status: "medium", detail: "Н. Назарбаев даңғылы, 65 · жүктеме жоғары (бағалау)" },
  { id: "i4", kind: "clinic", layer: "infrastructure", name: "Қалалық көпбейінді аурухана", zoneId: "akmeshit", position: [65.482114, 44.84227], status: "normal", detail: "Абуов к., 29" },
  { id: "i5", kind: "clinic", layer: "infrastructure", name: "«Сенім» емханасы", zoneId: "akmeshit", position: [65.470895, 44.853682], status: "normal", detail: "Ақмешіт ы.а., 9" },
  { id: "i6", kind: "admin", layer: "infrastructure", name: "Тасбөгет кенті", zoneId: "tasboget", position: [65.560403, 44.76777], status: "normal", detail: "А. Жанкин к., 4 маңы · қала әкімшілігіне қарасты кент" },
];
