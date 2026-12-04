import { ZONES, getZone, TOTAL_POPULATION_K } from "@/data/zones";
import { TRANSPORT, cityTransportSummary, loadLevel } from "@/data/transport";
import { WATER, cityWaterSummary, waterLossM3, waterRisk } from "@/data/water";
import { ENERGY, cityEnergySummary, energyLoadLevel } from "@/data/energy";
import { INFRASTRUCTURE, cityInfrastructureSummary, conditionLevel } from "@/data/infrastructure";
import type { KpiValue, LoadLevel, ZoneId } from "@/lib/types";
import { formatNumber } from "@/lib/format";

/** Everything the UI and the scenario engine need to know about one zone. */
export interface ZoneSnapshot {
  id: ZoneId;
  name: string;
  description: string;
  populationK: number;
  areaKm2: number;
  profile: string;
  transport: { peakIntensity: number; congestionIndex: number; avgSpeedKmh: number; busRoutes: number; level: LoadLevel };
  water: { dailyM3: number; lossPct: number; lossM3: number; wornPipesPct: number; level: LoadLevel };
  energy: { dailyMWh: number; peakLoadPct: number; ledSharePct: number; level: LoadLevel };
  infrastructure: { conditionIndex: number; schools: number; clinics: number; level: LoadLevel };
}

export function zoneSnapshot(id: ZoneId): ZoneSnapshot {
  const z = getZone(id);
  const t = TRANSPORT[id];
  const w = WATER[id];
  const e = ENERGY[id];
  const i = INFRASTRUCTURE[id];
  return {
    id,
    name: z.name,
    description: z.description,
    populationK: z.populationK,
    areaKm2: z.areaKm2,
    profile: z.profile,
    transport: { peakIntensity: t.peakIntensity, congestionIndex: t.congestionIndex, avgSpeedKmh: t.avgSpeedKmh, busRoutes: t.busRoutes, level: loadLevel(t.congestionIndex) },
    water: { dailyM3: w.dailyM3, lossPct: w.lossPct, lossM3: waterLossM3(id), wornPipesPct: w.wornPipesPct, level: waterRisk(id) },
    energy: { dailyMWh: e.dailyMWh, peakLoadPct: e.peakLoadPct, ledSharePct: e.ledSharePct, level: energyLoadLevel(e.peakLoadPct) },
    infrastructure: { conditionIndex: i.conditionIndex, schools: i.schools, clinics: i.clinics, level: conditionLevel(i.conditionIndex) },
  };
}

export function allSnapshots(): ZoneSnapshot[] {
  return ZONES.map((z) => zoneSnapshot(z.id));
}

export function cityKpis(): KpiValue[] {
  const t = cityTransportSummary();
  const w = cityWaterSummary();
  const e = cityEnergySummary();
  const i = cityInfrastructureSummary();
  return [
    {
      label: "Көлік қозғалысы",
      value: formatNumber(t.totalPeak),
      unit: "көлік/сағ",
      trendPct: t.trend,
      higherIsBetter: false,
      hint: `Шыңдағы жиынтық қарқындылық · орташа кептеліс ${t.avgCongestion}/100`,
    },
    {
      label: "Су тұтыну",
      value: formatNumber(w.totalDaily / 1000, 1),
      unit: "мың м³/тәул.",
      trendPct: w.trend,
      higherIsBetter: false,
      hint: `Ықтимал шығын ${formatNumber(w.avgLoss, 1)}% · ${formatNumber(w.lossM3)} м³/тәул.`,
    },
    {
      label: "Энергия тұтыну",
      value: formatNumber(e.totalDaily),
      unit: "МВт·сағ/тәул.",
      trendPct: e.trend,
      higherIsBetter: false,
      hint: `Орташа шыңдық жүктеме ${e.avgPeak}%`,
    },
    {
      label: "Қала инфрақұрылымы",
      value: String(i.avg),
      unit: "/ 100 индекс",
      trendPct: i.trend,
      higherIsBetter: true,
      hint: `${i.schools} мектеп · ${i.clinics} медициналық нысан (бағалау)`,
    },
  ];
}

export function citySummary() {
  return {
    populationK: TOTAL_POPULATION_K,
    zones: ZONES.length,
    areaKm2: Math.round(ZONES.reduce((s, z) => s + z.areaKm2, 0)),
    transport: cityTransportSummary(),
    water: cityWaterSummary(),
    energy: cityEnergySummary(),
    infrastructure: cityInfrastructureSummary(),
  };
}
