"use client";

import { useMemo, useState } from "react";
import { AlertOctagon, Clock, Gauge, Route } from "lucide-react";
import { AreaSeries, BarSeries, ChartCard, MultiLine } from "@/components/charts/Charts";
import { Segmented, ZoneChips, ZoneSelect } from "@/components/ui/Controls";
import { MiniStat } from "@/components/ui/KpiCard";
import { StatusBadge, StatusLegend } from "@/components/ui/StatusBadge";
import { ROADS, TRANSPORT, TRANSPORT_HOTSPOTS, loadLevel, periodUnit, trafficSeries, type TransportPeriod } from "@/data/transport";
import { ZONES, getZone } from "@/data/zones";
import { LEVEL_COLOR, formatNumber } from "@/lib/format";
import type { SeriesPoint, ZoneId } from "@/lib/types";

const PERIODS: { value: TransportPeriod; label: string }[] = [
  { value: "day", label: "Тәулік" },
  { value: "week", label: "Апта" },
  { value: "month", label: "Ай" },
];

function sumSeries(list: SeriesPoint[][]): SeriesPoint[] {
  return list[0].map((p, i) => ({ label: p.label, value: list.reduce((s, arr) => s + arr[i].value, 0) }));
}

export function TransportDashboard() {
  const [zone, setZone] = useState<ZoneId | "all">("all");
  const [period, setPeriod] = useState<TransportPeriod>("day");
  const [compare, setCompare] = useState<ZoneId[]>(["center", "akmeshit", "shugyla"]);

  const series = useMemo(() => (zone === "all" ? sumSeries(ZONES.map((z) => trafficSeries(z.id, period))) : trafficSeries(zone, period)), [zone, period]);
  const stats = zone === "all" ? null : TRANSPORT[zone];
  const all = Object.values(TRANSPORT);
  const congestion = stats ? stats.congestionIndex : Math.round(all.reduce((s, t) => s + t.congestionIndex, 0) / all.length);
  const speed = stats ? stats.avgSpeedKmh : Math.round(all.reduce((s, t) => s + t.avgSpeedKmh, 0) / all.length);
  const peak = series.reduce((m, p) => (p.value > m.value ? p : m), series[0]);
  const roads = zone === "all" ? ROADS : ROADS.filter((r) => r.zoneIds.includes(zone));
  const hotspots = zone === "all" ? TRANSPORT_HOTSPOTS : TRANSPORT_HOTSPOTS.filter((h) => h.zoneId === zone);

  const compareData = useMemo(() => {
    const per = compare.map((id) => trafficSeries(id, period));
    if (per.length === 0) return [];
    return per[0].map((p, i) => Object.fromEntries([["label", p.label], ...compare.map((id, k) => [id, per[k][i].value])]));
  }, [compare, period]);

  const congestionData = ZONES.map((z) => ({ key: z.id, label: z.shortName, value: TRANSPORT[z.id].congestionIndex }));
  const toggle = (id: ZoneId) => setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const unit = periodUnit(period);

  return (
    <div className="flex flex-col gap-4">
      <div className="card flex flex-wrap items-center gap-3 p-3">
        <ZoneSelect id="transport-zone" value={zone} onChange={setZone} allowAll />
        <Segmented label="Кезең" value={period} onChange={setPeriod} options={PERIODS} />
        <div className="ml-auto">
          <StatusLegend />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat label="Кептеліс индексі" value={String(congestion)} unit="/ 100" sub={<StatusBadge level={loadLevel(congestion)} size="xs" />} />
        <MiniStat label="Орташа жылдамдық" value={String(speed)} unit="км/сағ" />
        <MiniStat label={period === "day" ? "Шыңдық сағат" : "Ең жүктелген күн"} value={peak.label} sub={<span className="text-[11px] text-muted">{formatNumber(peak.value)} {unit}</span>} />
        <MiniStat label="Жол желісі" value={formatNumber(stats ? stats.roadKm : all.reduce((s, t) => s + t.roadKm, 0))} unit="км (бағалау)" sub={<span className="text-[11px] text-muted">{stats ? stats.busRoutes : all.reduce((s, t) => s + t.busRoutes, 0)} автобус маршруты</span>} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <ChartCard
          title={`Қозғалыс қарқындылығы — ${zone === "all" ? "бүкіл қала" : getZone(zone).name}`}
          subtitle={`${unit} · ${period === "day" ? "типтік жұмыс күні" : period === "week" ? "соңғы апта" : "соңғы 30 күн"} · бағалау`}
          table={{ columns: [{ key: "label", label: "Кезең" }, { key: "value", label: unit }], rows: series }}
        >
          <AreaSeries data={series} unit={unit} color="#338ced" />
        </ChartCard>
        <ChartCard title="Кептеліс индексі аймақтар бойынша" subtitle="0–100 · бағанды басып аймақты таңдаңыз" table={{ columns: [{ key: "label", label: "Аймақ" }, { key: "value", label: "Индекс" }], rows: congestionData }}>
          <BarSeries data={congestionData} unit="/100" colorFor={(d) => LEVEL_COLOR[loadLevel(d.value)]} reference={{ y: 65, label: "жоғары жүктеме шегі" }} onSelect={(k) => setZone(k as ZoneId)} />
        </ChartCard>
      </div>

      <ChartCard
        title="Аймақтарды салыстыру"
        subtitle={`${unit} · 4 аймаққа дейін таңдаңыз`}
        height={280}
        actions={null}
        table={{ columns: [{ key: "label", label: "Кезең" }, ...compare.map((id) => ({ key: id, label: getZone(id).shortName }))], rows: compareData }}
      >
        {compare.length ? (
          <MultiLine data={compareData} series={compare.map((id) => ({ key: id, name: getZone(id).shortName }))} unit={unit} />
        ) : (
          <div className="grid h-full place-items-center text-sm text-muted">Салыстыру үшін кемінде бір аймақты таңдаңыз.</div>
        )}
      </ChartCard>
      <div className="-mt-2 px-1">
        <ZoneChips selected={compare} onToggle={toggle} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card card-pad">
          <h2 className="card-title mb-3 flex items-center gap-2"><Route className="h-4 w-4 text-electric" /> Жол дәліздерінің күйі</h2>
          {roads.length === 0 ? (
            <p className="text-sm text-muted">Бұл ауданда негізгі көшелер тізімде жоқ.</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {roads.map((r) => {
                const l = loadLevel(r.load);
                return (
                  <li key={r.id} className="rounded-lg border border-line bg-ink-900/60 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm">{r.name}</span>
                      <StatusBadge level={l} size="xs" />
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-700">
                        <div className="h-full rounded-full" style={{ width: `${r.load}%`, background: LEVEL_COLOR[l] }} />
                      </div>
                      <span className="font-mono text-xs text-muted">{r.load}/100 · {formatNumber(r.lengthKm, 1)} км</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <section className="card card-pad">
          <h2 className="card-title mb-3 flex items-center gap-2"><AlertOctagon className="h-4 w-4 text-bad" /> Проблемалық учаскелер</h2>
          {hotspots.length === 0 ? (
            <p className="text-sm text-muted">Таңдалған аймақта жоғары жүктемелі учаскелер анықталмады.</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {hotspots.map((h) => (
                <li key={h.id} className="rounded-lg border border-line bg-ink-900/60 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{h.name}</span>
                    <StatusBadge level={loadLevel(h.load)} size="xs" />
                  </div>
                  <p className="mt-1 text-xs text-muted">{h.issue}</p>
                  <div className="mt-1.5 flex gap-4 text-[11px] text-faint">
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> Кідіріс ~{h.delayMin} мин</span>
                    <span className="flex items-center gap-1"><Gauge className="h-3 w-3" /> Жүктеме {h.load}/100</span>
                    <span>{getZone(h.zoneId).shortName}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
