"use client";

import { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { AreaSeries, BarSeries, ChartCard, GroupedBars } from "@/components/charts/Charts";
import { Segmented, ZoneSelect } from "@/components/ui/Controls";
import { MiniStat } from "@/components/ui/KpiCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WATER, waterLossM3, waterRisk, waterSeries, type WaterPeriod } from "@/data/water";
import { ZONES, getZone } from "@/data/zones";
import { LEVEL_COLOR, RISK_LABEL, formatNumber } from "@/lib/format";
import type { SeriesPoint, ZoneId } from "@/lib/types";

const PERIODS: { value: WaterPeriod; label: string }[] = [
  { value: "daily", label: "Тәуліктік (30 күн)" },
  { value: "monthly", label: "Айлық (12 ай)" },
];

function sumSeries(list: SeriesPoint[][], digits = 0): SeriesPoint[] {
  const f = 10 ** digits;
  return list[0].map((p, i) => ({ label: p.label, value: Math.round(list.reduce((s, arr) => s + arr[i].value, 0) * f) / f }));
}

export function WaterDashboard() {
  const [zone, setZone] = useState<ZoneId | "all">("all");
  const [period, setPeriod] = useState<WaterPeriod>("daily");
  const series = useMemo(() => (zone === "all" ? sumSeries(ZONES.map((z) => waterSeries(z.id, period)), 1) : waterSeries(zone, period)), [zone, period]);
  const unit = period === "daily" ? "м³/тәул." : "мың м³/ай";
  const list = zone === "all" ? Object.values(WATER) : [WATER[zone]];
  const daily = list.reduce((s, w) => s + w.dailyM3, 0);
  const loss = list.reduce((s, w) => s + (w.dailyM3 * w.lossPct) / 100, 0);
  const lossPct = (loss / daily) * 100;
  const network = list.reduce((s, w) => s + w.networkKm, 0);

  const lossData = ZONES.map((z) => ({ key: z.id, label: z.shortName, value: WATER[z.id].lossPct }));
  const compareData = ZONES.map((z) => ({ label: z.shortName, consumption: WATER[z.id].dailyM3, loss: waterLossM3(z.id) }));
  const problems = ZONES.filter((z) => waterRisk(z.id) !== "normal").sort((a, b) => WATER[b.id].lossPct - WATER[a.id].lossPct);

  return (
    <div className="flex flex-col gap-4">
      <div className="card flex flex-wrap items-center gap-3 p-3">
        <ZoneSelect id="water-zone" value={zone} onChange={setZone} allowAll />
        <Segmented label="Кезең" value={period} onChange={setPeriod} options={PERIODS} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat label="Тәуліктік тұтыну" value={formatNumber(daily)} unit="м³/тәул." />
        <MiniStat label="Айлық тұтыну (бағалау)" value={formatNumber((daily * 30.4) / 1000, 1)} unit="мың м³" />
        <MiniStat label="Ықтимал шығын" value={formatNumber(lossPct, 1)} unit="%" sub={<span className="text-[11px] text-muted">~{formatNumber(loss)} м³/тәул.</span>} />
        <MiniStat label="Су желісі" value={formatNumber(network)} unit="км (бағалау)" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <ChartCard title={`Су тұтыну — ${zone === "all" ? "бүкіл қала" : getZone(zone).name}`} subtitle={`${unit} · бағалау`} table={{ columns: [{ key: "label", label: "Кезең" }, { key: "value", label: unit, digits: period === "daily" ? 0 : 1 }], rows: series }}>
          <AreaSeries data={series} unit={unit} digits={period === "daily" ? 0 : 1} color="#22d3ee" />
        </ChartCard>
        <ChartCard title="Ықтимал су шығыны, %" subtitle="Желідегі есептік шығын үлесі · 15% — назар аудару шегі" table={{ columns: [{ key: "label", label: "Аймақ" }, { key: "value", label: "%" }], rows: lossData }}>
          <BarSeries data={lossData} unit="%" colorFor={(d) => LEVEL_COLOR[waterRisk(d.key as ZoneId)]} reference={{ y: 15, label: "15%" }} onSelect={(k) => setZone(k as ZoneId)} />
        </ChartCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <ChartCard title="Аймақтарды салыстыру: тұтыну және шығын" subtitle="м³/тәул. · бағалау" height={280} table={{ columns: [{ key: "label", label: "Аймақ" }, { key: "consumption", label: "Тұтыну, м³" }, { key: "loss", label: "Шығын, м³" }], rows: compareData }}>
          <GroupedBars data={compareData} series={[{ key: "consumption", name: "Тұтыну", color: "#338ced" }, { key: "loss", name: "Ықтимал шығын", color: "#d28e05" }]} unit="м³/тәул." />
        </ChartCard>
        <section className="card card-pad">
          <h2 className="card-title mb-3 flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-warn" /> Ықтимал проблемалық аймақтар</h2>
          <ul className="flex flex-col gap-2.5">
            {problems.map((z) => {
              const w = WATER[z.id];
              const r = waterRisk(z.id);
              return (
                <li key={z.id} className="rounded-lg border border-line bg-ink-900/60 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{z.name}</span>
                    <StatusBadge level={r} label={RISK_LABEL[r]} size="xs" />
                  </div>
                  <p className="mt-1 text-xs text-muted">Шығын {w.lossPct}% · тозған құбырлар {w.wornPipesPct}% · ~{formatNumber(waterLossM3(z.id))} м³/тәул. ысырап</p>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

