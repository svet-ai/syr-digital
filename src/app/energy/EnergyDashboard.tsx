"use client";

import { useMemo, useState } from "react";
import { Flame, Leaf } from "lucide-react";
import { AreaSeries, BarSeries, ChartCard } from "@/components/charts/Charts";
import { Segmented, ZoneSelect } from "@/components/ui/Controls";
import { MiniStat } from "@/components/ui/KpiCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ENERGY, energyLoadLevel, energySeries, savingOpportunities, type EnergyPeriod } from "@/data/energy";
import { ZONES, getZone } from "@/data/zones";
import { LEVEL_COLOR, formatNumber } from "@/lib/format";
import type { SeriesPoint, ZoneId } from "@/lib/types";

const PERIODS: { value: EnergyPeriod; label: string }[] = [
  { value: "daily", label: "Тәуліктік профиль" },
  { value: "monthly", label: "Айлық (12 ай)" },
];

function sumSeries(list: SeriesPoint[][]): SeriesPoint[] {
  return list[0].map((p, i) => ({ label: p.label, value: Math.round(list.reduce((s, arr) => s + arr[i].value, 0) * 10) / 10 }));
}

export function EnergyDashboard() {
  const [zone, setZone] = useState<ZoneId | "all">("all");
  const [period, setPeriod] = useState<EnergyPeriod>("daily");
  const series = useMemo(() => (zone === "all" ? sumSeries(ZONES.map((z) => energySeries(z.id, period))) : energySeries(zone, period)), [zone, period]);
  const unit = period === "daily" ? "МВт" : "МВт·сағ/ай";
  const list = zone === "all" ? Object.values(ENERGY) : [ENERGY[zone]];
  const daily = list.reduce((s, e) => s + e.dailyMWh, 0);
  const peakPct = Math.round(list.reduce((s, e) => s + e.peakLoadPct * e.dailyMWh, 0) / daily);
  const led = Math.round(list.reduce((s, e) => s + e.ledSharePct * e.dailyMWh, 0) / daily);
  const peak = series.reduce((m, p) => (p.value > m.value ? p : m), series[0]);

  const byZone = ZONES.map((z) => ({ key: z.id, label: z.shortName, value: ENERGY[z.id].dailyMWh }));
  const loadData = ZONES.map((z) => ({ key: z.id, label: z.shortName, value: ENERGY[z.id].peakLoadPct }));
  const savings = savingOpportunities().filter((s) => zone === "all" || s.zoneId === zone);
  const totalSaving = savings.reduce((s, x) => s + x.savingMWhYear, 0);
  const high = ZONES.filter((z) => energyLoadLevel(ENERGY[z.id].peakLoadPct) === "high");

  return (
    <div className="flex flex-col gap-4">
      <div className="card flex flex-wrap items-center gap-3 p-3">
        <ZoneSelect id="energy-zone" value={zone} onChange={setZone} allowAll />
        <Segmented label="Кезең" value={period} onChange={setPeriod} options={PERIODS} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat label="Тәуліктік тұтыну" value={formatNumber(daily)} unit="МВт·сағ" />
        <MiniStat label="Айлық тұтыну (бағалау)" value={formatNumber(daily * 30.4)} unit="МВт·сағ" />
        <MiniStat label="Шыңдық жүктеме" value={String(peakPct)} unit="%" sub={<StatusBadge level={energyLoadLevel(peakPct)} size="xs" />} />
        <MiniStat label="LED жарық үлесі" value={String(led)} unit="%" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <ChartCard
          title={`${period === "daily" ? "Тәуліктік жүктеме профилі" : "Айлық тұтыну"} — ${zone === "all" ? "бүкіл қала" : getZone(zone).name}`}
          subtitle={`${unit} · ${period === "daily" ? `шың ${peak.label}` : `ең жоғары ай — ${peak.label}`} · бағалау`}
          table={{ columns: [{ key: "label", label: "Кезең" }, { key: "value", label: unit, digits: period === "daily" ? 1 : 0 }], rows: series }}
        >
          <AreaSeries data={series} unit={unit} digits={period === "daily" ? 1 : 0} color="#d28e05" />
        </ChartCard>
        <ChartCard title="Қосалқы станциялардың шыңдық жүктемесі" subtitle="% қолжетімді қуаттан · 80% — жоғары жүктеме шегі" table={{ columns: [{ key: "label", label: "Аймақ" }, { key: "value", label: "%" }], rows: loadData }}>
          <BarSeries data={loadData} unit="%" colorFor={(d) => LEVEL_COLOR[energyLoadLevel(d.value)]} reference={{ y: 80, label: "80%" }} onSelect={(k) => setZone(k as ZoneId)} />
        </ChartCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <ChartCard title="Аймақтар бойынша тұтыну" subtitle="МВт·сағ/тәул. · бағалау" table={{ columns: [{ key: "label", label: "Аймақ" }, { key: "value", label: "МВт·сағ/тәул." }], rows: byZone }}>
          <BarSeries data={byZone} unit="МВт·сағ/тәул." layout="vertical" colorFor={(d) => (zone !== "all" && d.key === zone ? "#22d3ee" : "#338ced")} onSelect={(k) => setZone(k as ZoneId)} />
        </ChartCard>
        <section className="card card-pad">
          <h2 className="card-title mb-3 flex items-center gap-2"><Flame className="h-4 w-4 text-bad" /> Жоғары тұтыну аймақтары</h2>
          <ul className="flex flex-col gap-2.5">
            {high.map((z) => (
              <li key={z.id} className="rounded-lg border border-line bg-ink-900/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{z.name}</span>
                  <StatusBadge level="high" size="xs" />
                </div>
                <p className="mt-1 text-xs text-muted">{ENERGY[z.id].dailyMWh} МВт·сағ/тәул. · шыңдық жүктеме {ENERGY[z.id].peakLoadPct}%</p>
              </li>
            ))}
          </ul>
        </section>
        <section className="card card-pad">
          <h2 className="card-title mb-1 flex items-center gap-2"><Leaf className="h-4 w-4 text-good" /> Үнемдеу мүмкіндіктері</h2>
          <p className="mb-3 text-xs text-muted">Шамамен есеп: жылына ~<b className="font-mono text-text">{formatNumber(totalSaving)}</b> МВт·сағ</p>
          {savings.length === 0 ? (
            <p className="text-sm text-muted">Бұл аймақ үшін шаблон бойынша ұсыныс табылмады.</p>
          ) : (
            <ul className="flex max-h-[260px] flex-col gap-2 overflow-y-auto pr-1">
              {savings.map((s) => (
                <li key={s.id} className="rounded-lg border border-line bg-ink-900/60 p-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span>{s.title}</span>
                    <span className="font-mono text-good">−{formatNumber(s.savingMWhYear)} МВт·сағ/жыл</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted">{getZone(s.zoneId).shortName}: {s.description}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
