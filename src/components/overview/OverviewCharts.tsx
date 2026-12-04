"use client";

import { AreaSeries, BarSeries, ChartCard } from "@/components/charts/Charts";
import { ZONES } from "@/data/zones";
import { WATER } from "@/data/water";
import { ENERGY, energySeries } from "@/data/energy";
import type { SeriesPoint } from "@/lib/types";

function cityEnergyProfile(): SeriesPoint[] {
  const per = ZONES.map((z) => energySeries(z.id, "daily"));
  return per[0].map((p, i) => ({ label: p.label, value: Math.round(per.reduce((s, arr) => s + arr[i].value, 0)) }));
}

export function WaterByZone() {
  const data = ZONES.map((z) => ({ key: z.id, label: z.shortName, value: WATER[z.id].dailyM3 }));
  return (
    <ChartCard title="Су тұтыну аймақтар бойынша" subtitle="м³/тәул. · демо деректер" height={220} table={{ columns: [{ key: "label", label: "Аймақ" }, { key: "value", label: "м³/тәул." }], rows: data }}>
      <BarSeries data={data} unit="м³/тәул." />
    </ChartCard>
  );
}

export function EnergyProfile() {
  const data = cityEnergyProfile();
  const peak = data.reduce((m, p) => (p.value > m.value ? p : m), data[0]);
  const total = Object.values(ENERGY).reduce((s, e) => s + e.dailyMWh, 0);
  return (
    <ChartCard title="Энергия жүктемесінің тәуліктік профилі" subtitle={`МВт · шың ${peak.label} (${peak.value} МВт) · тәулігіне ${total} МВт·сағ · демо`} height={220} table={{ columns: [{ key: "label", label: "Уақыт" }, { key: "value", label: "МВт" }], rows: data }}>
      <AreaSeries data={data} unit="МВт" color="#d28e05" />
    </ChartCard>
  );
}
