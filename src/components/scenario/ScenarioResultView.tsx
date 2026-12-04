"use client";

import { AlertTriangle, ArrowRight, Bot, Building2, Car, CheckCircle2, Cpu, Droplets, ListChecks, ShieldAlert, Zap } from "lucide-react";
import { ChartCard, GroupedBars } from "@/components/charts/Charts";
import { formatNumber, formatPct } from "@/lib/format";
import type { ImpactMetric, ScenarioResponse } from "@/lib/scenario/schema";

const DIRECTION = {
  positive: { label: "Оң әсер", color: "#0aac23" },
  mixed: { label: "Аралас әсер", color: "#fbb315" },
  negative: { label: "Теріс әсер", color: "#dc3c3d" },
} as const;

/** Whether a decrease of this metric is an improvement. */
const LOWER_IS_BETTER = { traffic: true, water: true, energy: true, infrastructure: false } as const;

function ImpactCard({ m, icon: Icon, kind, color }: { m: ImpactMetric; icon: typeof Car; kind: keyof typeof LOWER_IS_BETTER; color: string }) {
  const improves = LOWER_IS_BETTER[kind] ? m.changePct < 0 : m.changePct > 0;
  const neutral = Math.abs(m.changePct) < 0.5;
  const tone = neutral ? "text-muted" : improves ? "text-[#3ccf55]" : "text-[#f2a14e]";
  const digits = m.unit.includes("МВт") ? 1 : 0;
  return (
    <div className="rounded-xl border border-line bg-ink-900/60 p-3.5">
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold">
        <Icon className="h-4 w-4" style={{ color }} aria-hidden="true" /> {m.metric}
      </div>
      <div className="flex items-baseline gap-2 font-mono">
        <span className="text-sm text-muted line-through decoration-faint/60">{formatNumber(m.before, digits)}</span>
        <ArrowRight className="h-3.5 w-3.5 self-center text-faint" aria-label="кейін" />
        <span className="text-xl font-semibold text-text">{formatNumber(m.after, digits)}</span>
        <span className="text-[11px] text-muted">{m.unit}</span>
      </div>
      <div className={`mt-1 text-xs font-semibold ${tone}`}>
        {formatPct(m.changePct)} {neutral ? "· айтарлықтай өзгеріс жоқ" : improves ? "· жақсару" : "· жүктеме артады"}
      </div>
      <p className="mt-2 text-[11.5px] leading-relaxed text-muted">{m.comment}</p>
    </div>
  );
}

export function SourceBadge({ source, model }: { source: ScenarioResponse["source"]; model?: string }) {
  return source === "gemini" ? (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan/50 bg-cyan/10 px-2.5 py-1 text-xs font-semibold text-cyan">
      <Bot className="h-3.5 w-3.5" /> Gemini AI{model ? ` · ${model}` : ""}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber/50 bg-amber/10 px-2.5 py-1 text-xs font-semibold text-[#f2c14e]">
      <Cpu className="h-3.5 w-3.5" /> Жергілікті симуляция режимі
    </span>
  );
}

export function ScenarioResultView({ data }: { data: ScenarioResponse }) {
  const r = data.result;
  const dir = DIRECTION[r.estimatedImpact.direction];
  const metrics = [
    { m: r.trafficImpact, icon: Car, kind: "traffic" as const, color: "#338ced", short: "Көлік" },
    { m: r.waterImpact, icon: Droplets, kind: "water" as const, color: "#22d3ee", short: "Су" },
    { m: r.energyImpact, icon: Zap, kind: "energy" as const, color: "#d28e05", short: "Энергия" },
    { m: r.infrastructureImpact, icon: Building2, kind: "infrastructure" as const, color: "#9887ef", short: "Инфрақұрылым" },
  ];
  // Different units → index every metric to a common base (before = 100) so one axis is honest.
  const chartData = metrics.map(({ m, short }) => ({ label: short, before: 100, after: Math.round((m.after / (m.before || 1)) * 1000) / 10 }));
  const scorePct = (r.estimatedImpact.score + 100) / 2;

  return (
    <div className="flex flex-col gap-4">
      {data.notice && (
        <div role="status" className="flex items-start gap-2.5 rounded-lg border border-amber/40 bg-amber/[0.08] px-4 py-3 text-[12.5px] text-muted">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#f2c14e]" />
          <p>{data.notice}</p>
        </div>
      )}

      <section className="card card-pad">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <SourceBadge source={data.source} model={data.model} />
              <span className="text-[11px] text-faint">{data.input.categoryTitle} · {data.input.zoneName}</span>
            </div>
            <h2 className="text-lg font-semibold text-text">{r.scenarioTitle}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{r.summary}</p>
          </div>
          <div className="w-full rounded-xl border border-line bg-ink-900/60 p-3 sm:w-60">
            <div className="label">Жалпы әсер бағасы</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-semibold" style={{ color: dir.color }}>
                {r.estimatedImpact.score > 0 ? "+" : ""}
                {r.estimatedImpact.score}
              </span>
              <span className="text-xs text-muted">/ ±100 · {dir.label}</span>
            </div>
            <div className="relative mt-2 h-1.5 rounded-full bg-gradient-to-r from-[#dc3c3d] via-[#fbb315] to-[#0aac23]" role="img" aria-label={`Баға ${r.estimatedImpact.score}`}>
              <span className="absolute -top-1 h-3.5 w-1 -translate-x-1/2 rounded bg-white shadow" style={{ left: `${scorePct}%` }} />
            </div>
            <div className="mt-2 text-[11px] text-muted">{r.estimatedImpact.timeframe}</div>
            <div className="text-[11px] text-muted">{r.estimatedImpact.costNote}</div>
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((x) => (
          <ImpactCard key={x.kind} {...x} />
        ))}
      </div>

      <ChartCard
        title="Дейін / кейін салыстыруы"
        subtitle="Индекстелген мәндер: қазіргі деңгей = 100 (әр көрсеткіштің бірлігі әртүрлі)"
        height={240}
        table={{
          columns: [{ key: "metric", label: "Көрсеткіш" }, { key: "before", label: "Дейін", digits: 1 }, { key: "after", label: "Кейін", digits: 1 }, { key: "unit", label: "Бірлік" }, { key: "change", label: "Өзгеріс" }],
          rows: metrics.map(({ m }) => ({ metric: m.metric, before: m.before, after: m.after, unit: m.unit, change: formatPct(m.changePct) })),
        }}
      >
        <GroupedBars data={chartData} series={[{ key: "before", name: "Қазіргі деңгей", color: "#338ced" }, { key: "after", name: "Сценарийден кейін", color: "#d28e05" }]} unit="(индекс)" digits={1} />
      </ChartCard>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card card-pad">
          <h3 className="card-title mb-2 flex items-center gap-2"><ListChecks className="h-4 w-4 text-good" /> Ұсыныстар</h3>
          <ul className="flex flex-col gap-2">
            {r.recommendations.map((x, i) => (
              <li key={i} className="flex gap-2 text-[12.5px] leading-relaxed text-text/90"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-good" />{x}</li>
            ))}
          </ul>
        </section>
        <section className="card card-pad">
          <h3 className="card-title mb-2">Болжамдар (assumptions)</h3>
          <ul className="list-disc space-y-1.5 pl-4 text-[12.5px] leading-relaxed text-muted">
            {r.assumptions.map((x, i) => <li key={i}>{x}</li>)}
          </ul>
        </section>
        <section className="card card-pad">
          <h3 className="card-title mb-2">Шектеулер</h3>
          <ul className="list-disc space-y-1.5 pl-4 text-[12.5px] leading-relaxed text-muted">
            {r.limitations.map((x, i) => <li key={i}>{x}</li>)}
          </ul>
        </section>
      </div>

      <div role="note" className="flex items-start gap-2.5 rounded-lg border border-line bg-ink-900/70 px-4 py-3 text-[12px] leading-relaxed text-muted">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-cyan" />
        <p>
          <b className="text-text">Ескерту:</b> {data.source === "gemini" ? "AI жасаған бағалаулар" : "Симуляция нәтижелері"} — шартты сценарийлік болжамдар, ғылыми тұрғыда расталған болжам емес. Нәтиже иллюстрациялық сипатта және енгізілген деректердің сапасына тәуелді. Бастапқы көрсеткіштер — модельдік бағалау.
        </p>
      </div>
    </div>
  );
}
