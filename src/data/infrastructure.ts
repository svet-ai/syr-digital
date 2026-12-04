import type { InfrastructureStats, Poi, ZoneId } from "@/lib/types";
import { round } from "@/lib/random";

/** Simulated infrastructure condition per demo zone. */
export const INFRASTRUCTURE: Record<ZoneId, InfrastructureStats> = {
  center: { zoneId: "center", conditionIndex: 74, schools: 9, clinics: 6, parksHa: 38, trendPct: 1.5 },
  north: { zoneId: "north", conditionIndex: 66, schools: 12, clinics: 4, parksHa: 21, trendPct: 0.8 },
  northeast: { zoneId: "northeast", conditionIndex: 79, schools: 6, clinics: 2, parksHa: 14, trendPct: 3.6 },
  east: { zoneId: "east", conditionIndex: 54, schools: 3, clinics: 2, parksHa: 6, trendPct: -0.6 },
  west: { zoneId: "west", conditionIndex: 58, schools: 7, clinics: 3, parksHa: 11, trendPct: 0.4 },
  riverside: { zoneId: "riverside", conditionIndex: 71, schools: 5, clinics: 3, parksHa: 46, trendPct: 2.2 },
  leftbank: { zoneId: "leftbank", conditionIndex: 83, schools: 3, clinics: 1, parksHa: 18, trendPct: 5.1 },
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

/** Demonstration points of interest. Positions are illustrative, not real facility locations. */
export const POIS: Poi[] = [
  // Transport
  { id: "t1", kind: "traffic", layer: "transport", name: "Орталық қиылыс №1", zoneId: "center", position: [65.503, 44.847], status: "high", detail: "Кешкі шыңда кідіріс ~9 мин (симуляция)" },
  { id: "t2", kind: "traffic", layer: "transport", name: "Солтүстік қиылыс", zoneId: "north", position: [65.503, 44.874], status: "medium", detail: "Таңғы шыңда кідіріс ~6 мин (симуляция)" },
  { id: "t3", kind: "traffic", layer: "transport", name: "Көпір алды учаскесі", zoneId: "riverside", position: [65.502, 44.822], status: "medium", detail: "Тар өткел, кідіріс ~6 мин (симуляция)" },
  { id: "t4", kind: "bus", layer: "transport", name: "Автобус хабы (демо)", zoneId: "center", position: [65.49, 44.852], status: "normal", detail: "14 маршрут тоғысады (демо)" },
  { id: "t5", kind: "bus", layer: "transport", name: "Солтүстік аялдама торабы", zoneId: "north", position: [65.488, 44.868], status: "normal", detail: "9 маршрут (демо)" },
  { id: "t6", kind: "traffic", layer: "transport", name: "Жүк көлігі бағыты", zoneId: "east", position: [65.555, 44.843], status: "medium", detail: "Ауыр көлік үлесі жоғары (симуляция)" },
  // Water
  { id: "w1", kind: "water", layer: "water", name: "Сорғы станциясы А (демо)", zoneId: "north", position: [65.515, 44.879], status: "normal", detail: "Жүктеме 68% (симуляция)" },
  { id: "w2", kind: "water", layer: "water", name: "Су қоймасы (демо)", zoneId: "west", position: [65.44, 44.864], status: "medium", detail: "Қысым ауытқуы байқалады (симуляция)" },
  { id: "w3", kind: "water", layer: "water", name: "Магистральдық құбыр торабы", zoneId: "east", position: [65.566, 44.836], status: "high", detail: "Ықтимал шығын 21% (симуляция)" },
  { id: "w4", kind: "water", layer: "water", name: "Тазарту нысаны (демо)", zoneId: "riverside", position: [65.53, 44.818], status: "normal", detail: "Қалыпты режим (симуляция)" },
  // Energy
  { id: "e1", kind: "energy", layer: "energy", name: "Қосалқы станция №1 (демо)", zoneId: "center", position: [65.518, 44.84], status: "high", detail: "Шыңдық жүктеме 84% (симуляция)" },
  { id: "e2", kind: "energy", layer: "energy", name: "Қосалқы станция №2 (демо)", zoneId: "east", position: [65.545, 44.85], status: "high", detail: "Шыңдық жүктеме 88% (симуляция)" },
  { id: "e3", kind: "energy", layer: "energy", name: "Қосалқы станция №3 (демо)", zoneId: "north", position: [65.485, 44.88], status: "medium", detail: "Шыңдық жүктеме 73% (симуляция)" },
  { id: "e4", kind: "energy", layer: "energy", name: "Күн панельдері алаңы (жоспар, демо)", zoneId: "leftbank", position: [65.525, 44.792], status: "normal", detail: "Перспективалық нысан (иллюстрация)" },
  // Infrastructure
  { id: "i1", kind: "admin", layer: "infrastructure", name: "Әкімшілік орталық (шартты)", zoneId: "center", position: [65.497, 44.843], status: "normal", detail: "Қала басқару нысандары (иллюстрация)" },
  { id: "i2", kind: "school", layer: "infrastructure", name: "Мектеп (демо)", zoneId: "north", position: [65.5, 44.88], status: "medium", detail: "Толымдылығы 112% (симуляция)" },
  { id: "i3", kind: "clinic", layer: "infrastructure", name: "Емхана (демо)", zoneId: "west", position: [65.458, 44.85], status: "normal", detail: "Қызмет көрсету радиусы 1,5 км (демо)" },
  { id: "i4", kind: "school", layer: "infrastructure", name: "Жаңа мектеп (демо)", zoneId: "northeast", position: [65.56, 44.872], status: "normal", detail: "Толымдылығы 84% (симуляция)" },
  { id: "i5", kind: "clinic", layer: "infrastructure", name: "Аурухана (демо)", zoneId: "riverside", position: [65.475, 44.828], status: "normal", detail: "Қызмет көрсету радиусы 2 км (демо)" },
  { id: "i6", kind: "school", layer: "infrastructure", name: "Жоспарланған мектеп (демо)", zoneId: "leftbank", position: [65.49, 44.8], status: "normal", detail: "Жоба кезеңі (иллюстрация)" },
];
