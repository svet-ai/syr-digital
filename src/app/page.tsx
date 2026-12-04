import Link from "next/link";
import { ArrowRight, Bot, Building2, Car, Droplets, Lightbulb, Zap } from "lucide-react";
import { KpiCard } from "@/components/ui/KpiCard";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { StatusBadge, StatusLegend } from "@/components/ui/StatusBadge";
import { OverviewMap } from "@/components/overview/OverviewMap";
import { EnergyProfile, WaterByZone } from "@/components/overview/OverviewCharts";
import { cityKpis, citySummary, allSnapshots } from "@/lib/city";
import { cityInsights } from "@/lib/insights";
import { formatNumber } from "@/lib/format";
import { CITY, CITY_STATS, DATA_SOURCES } from "@/data/meta";

const KPI_ICONS = [Car, Droplets, Zap, Building2];
const KPI_ACCENTS = ["#338ced", "#22d3ee", "#d28e05", "#9887ef"];
const DOMAIN_ICON = { transport: Car, water: Droplets, energy: Zap, infrastructure: Building2 } as const;

export default function OverviewPage() {
  const kpis = cityKpis();
  const summary = citySummary();
  const zones = allSnapshots().sort((a, b) => b.transport.congestionIndex - a.transport.congestionIndex);
  const insights = cityInsights(4);

  return (
    <div className="flex flex-col gap-5">
      <section className="card relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-cyan/10 blur-3xl" />
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="label text-cyan/80">Басты бет · Қаланың цифрлық егізі</div>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">{CITY.name}</h1>
            <p className="mt-1 text-sm text-cyan">«Қызылорданың цифрлық болашағы»</p>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
              SYR DIGITAL — қала географиясын, көлік, су және энергия жүйелерін бір платформада біріктіретін цифрлық модель. Платформа проблемалық аймақтарды анықтауға және даму сценарийлерін салыстыруға көмектеседі.
            </p>
          </div>
          <dl className="grid grid-cols-3 gap-3 text-center sm:min-w-[360px]">
            <div className="rounded-lg border border-line bg-ink-900/60 px-3 py-2.5">
              <dt className="text-[11px] text-muted">Қала халқы</dt>
              <dd className="font-mono text-xl font-semibold">{formatNumber(CITY_STATS.population)}</dd>
              <dd className="text-[10px] text-faint">ҰСБ, {CITY_STATS.populationDate}</dd>
            </div>
            <div className="rounded-lg border border-line bg-ink-900/60 px-3 py-2.5">
              <dt className="text-[11px] text-muted">2021 санақ</dt>
              <dd className="font-mono text-xl font-semibold">{formatNumber(CITY_STATS.census2021)}</dd>
              <dd className="text-[10px] text-faint">адам</dd>
            </div>
            <div className="rounded-lg border border-line bg-ink-900/60 px-3 py-2.5">
              <dt className="text-[11px] text-muted">Аудандар</dt>
              <dd className="font-mono text-xl font-semibold">{summary.zones}</dd>
              <dd className="text-[10px] text-faint">картада</dd>
            </div>
          </dl>
        </div>
      </section>

      <DemoNotice compact />

      <section aria-label="Негізгі көрсеткіштер" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k, i) => (
          <KpiCard key={k.label} icon={KPI_ICONS[i]} accent={KPI_ACCENTS[i]} {...k} />
        ))}
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <OverviewMap />
        <section className="card card-pad flex flex-col">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="card-title flex items-center gap-2"><Lightbulb className="h-4 w-4 text-cyan" /> Талдамалық тұжырымдар</h2>
              <p className="text-xs text-muted">Ереже негізіндегі автоматты талдау (шаблон, AI емес)</p>
            </div>
          </div>
          <ul className="flex flex-1 flex-col gap-2.5">
            {insights.map((ins) => {
              const Icon = DOMAIN_ICON[ins.domain];
              return (
                <li key={ins.id} className="rounded-lg border border-line bg-ink-900/60 p-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-xs font-semibold">
                      <Icon className="h-3.5 w-3.5 text-cyan" /> {ins.title}
                    </span>
                    <StatusBadge level={ins.level} size="xs" label={ins.level === "high" ? "Басым" : "Назарда"} />
                  </div>
                  <p className="text-[12px] leading-relaxed text-muted"><span className="text-text">{ins.zoneName}.</span> {ins.text}</p>
                </li>
              );
            })}
          </ul>
          <Link href="/scenarios" className="btn-primary mt-3">
            <Bot className="h-4 w-4" /> AI сценарий симуляторын ашу
          </Link>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card card-pad">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="card-title">Көлік жағдайы</h2>
            <Link href="/transport" className="text-xs text-cyan hover:underline">Толығырақ</Link>
          </div>
          <ul className="flex flex-col gap-2">
            {zones.map((z) => (
              <li key={z.id} className="flex items-center gap-3">
                <span className="w-28 shrink-0 truncate text-xs text-muted">{z.name.split(" ")[0]}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-700" role="img" aria-label={`${z.name}: кептеліс ${z.transport.congestionIndex} / 100`}>
                  <div className="h-full rounded-full" style={{ width: `${z.transport.congestionIndex}%`, background: z.transport.level === "high" ? "#dc3c3d" : z.transport.level === "medium" ? "#fbb315" : "#0aac23" }} />
                </div>
                <span className="w-8 text-right font-mono text-xs tabular-nums">{z.transport.congestionIndex}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 border-t border-line pt-3">
            <StatusLegend />
            <p className="mt-2 text-[11px] text-faint">Кептеліс индексі 0–100 · орташа жылдамдық {summary.transport.avgSpeed} км/сағ (бағалау)</p>
          </div>
        </section>
        <WaterByZone />
        <EnergyProfile />
      </div>

      <section className="card card-pad">
        <h2 className="card-title mb-2">Деректер көздері</h2>
        <ul className="grid gap-2 text-xs sm:grid-cols-2 xl:grid-cols-4">
          {DATA_SOURCES.map((d) => (
            <li key={d.name} className="rounded-lg border border-line bg-ink-900/60 p-2.5">
              <a href={d.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-cyan hover:underline">{d.name}</a>
              <p className="mt-0.5 text-muted">{d.what}</p>
            </li>
          ))}
          <li className="rounded-lg border border-amber/30 bg-amber/[0.06] p-2.5 sm:col-span-2 xl:col-span-4">
            <span className="font-semibold text-[#f2c14e]">Модельдік бағалау: </span>
            <span className="text-muted">аудандар бойынша көлік, су, энергия және инфрақұрылым көрсеткіштері ашық деректер болмағандықтан есептік модель арқылы алынған. Ресми дереккөз қосылғанда автоматты түрде ауыстырылады.</span>
          </li>
        </ul>
      </section>

      <section className="card card-pad flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-muted">
          Су шығыны бойынша ықтимал ысырап: <b className="font-mono text-text">{formatNumber(summary.water.lossM3)} м³/тәул.</b> · Энергия: <b className="font-mono text-text">{formatNumber(summary.energy.totalDaily)} МВт·сағ/тәул.</b>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/reports" className="btn-ghost text-xs">Есептерді ашу <ArrowRight className="h-3.5 w-3.5" /></Link>
          <Link href="/city-3d" className="btn-ghost text-xs">3D модель <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
      </section>
    </div>
  );
}
