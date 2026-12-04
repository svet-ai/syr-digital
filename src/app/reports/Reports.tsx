"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bot, Download, FileSpreadsheet, Printer, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { SourceBadge } from "@/components/scenario/ScenarioResultView";
import { DataTable, type TableColumn } from "@/components/charts/Charts";
import { allSnapshots, citySummary } from "@/lib/city";
import { CONDITION_LABEL, LEVEL_LABEL, RISK_LABEL, formatNumber, formatPct } from "@/lib/format";
import { toCsv, downloadText } from "@/lib/csv";
import { clearLastScenario, loadLastScenario } from "@/lib/scenario/storage";
import type { ScenarioResponse } from "@/lib/scenario/schema";
import { DATASET_META, CITY, CITY_STATS } from "@/data/meta";

type Row = Record<string, string | number>;
interface Section {
  id: string;
  title: string;
  description: string;
  columns: TableColumn[];
  rows: Row[];
}

function buildSections(): Section[] {
  const zones = allSnapshots();
  const c = citySummary();
  return [
    {
      id: "overview",
      title: "1. Қалаға жалпы шолу",
      description: `${CITY.name}: халқы ${formatNumber(CITY_STATS.population)} адам (${CITY_STATS.populationDate}, ${CITY_STATS.populationSource}); модельденген ${c.zones} аудан.`,
      columns: [
        { key: "indicator", label: "Көрсеткіш" },
        { key: "value", label: "Мән" },
        { key: "unit", label: "Бірлік" },
      ],
      rows: [
        { indicator: "Шыңдағы көлік қарқындылығы", value: c.transport.totalPeak, unit: "көлік/сағ" },
        { indicator: "Орташа кептеліс индексі", value: c.transport.avgCongestion, unit: "/100" },
        { indicator: "Су тұтыну", value: c.water.totalDaily, unit: "м³/тәул." },
        { indicator: "Ықтимал су шығыны", value: c.water.lossM3, unit: "м³/тәул." },
        { indicator: "Энергия тұтыну", value: c.energy.totalDaily, unit: "МВт·сағ/тәул." },
        { indicator: "Орташа шыңдық жүктеме", value: c.energy.avgPeak, unit: "%" },
        { indicator: "Инфрақұрылым индексі", value: c.infrastructure.avg, unit: "/100" },
      ],
    },
    {
      id: "transport",
      title: "2. Көлік жүйесі бойынша есеп",
      description: "Аймақтар бойынша шыңдық қарқындылық, кептеліс және жылдамдық (бағалау).",
      columns: [
        { key: "zone", label: "Аймақ" },
        { key: "peak", label: "Шың, көлік/сағ" },
        { key: "congestion", label: "Кептеліс /100" },
        { key: "speed", label: "Жылдамдық, км/сағ" },
        { key: "status", label: "Күйі" },
      ],
      rows: zones.map((z) => ({ zone: z.name, peak: z.transport.peakIntensity, congestion: z.transport.congestionIndex, speed: z.transport.avgSpeedKmh, status: LEVEL_LABEL[z.transport.level] })),
    },
    {
      id: "water",
      title: "3. Су жүйесі бойынша есеп",
      description: "Аймақтар бойынша тәуліктік тұтыну және ықтимал шығын (бағалау).",
      columns: [
        { key: "zone", label: "Аймақ" },
        { key: "daily", label: "Тұтыну, м³/тәул." },
        { key: "loss", label: "Шығын, %" },
        { key: "lossM3", label: "Шығын, м³/тәул." },
        { key: "risk", label: "Тәуекел" },
      ],
      rows: zones.map((z) => ({ zone: z.name, daily: z.water.dailyM3, loss: z.water.lossPct, lossM3: z.water.lossM3, risk: RISK_LABEL[z.water.level] })),
    },
    {
      id: "energy",
      title: "4. Энергия жүйесі бойынша есеп",
      description: "Аймақтар бойынша тұтыну, шыңдық жүктеме және LED үлесі (бағалау).",
      columns: [
        { key: "zone", label: "Аймақ" },
        { key: "daily", label: "МВт·сағ/тәул." },
        { key: "peak", label: "Шың, %" },
        { key: "led", label: "LED, %" },
        { key: "status", label: "Күйі" },
      ],
      rows: zones.map((z) => ({ zone: z.name, daily: z.energy.dailyMWh, peak: z.energy.peakLoadPct, led: z.energy.ledSharePct, status: LEVEL_LABEL[z.energy.level] })),
    },
    {
      id: "infrastructure",
      title: "5. Инфрақұрылым жағдайы",
      description: "Аймақтар бойынша жағдай индексі және әлеуметтік нысандар (бағалау).",
      columns: [
        { key: "zone", label: "Аймақ" },
        { key: "index", label: "Индекс /100" },
        { key: "schools", label: "Мектептер" },
        { key: "clinics", label: "Мед. нысандар" },
        { key: "status", label: "Бағасы" },
      ],
      rows: zones.map((z) => ({ zone: z.name, index: z.infrastructure.conditionIndex, schools: z.infrastructure.schools, clinics: z.infrastructure.clinics, status: CONDITION_LABEL[z.infrastructure.level] })),
    },
  ];
}

function sectionCsvRows(s: Section): (string | number)[][] {
  return [[s.title], [s.description], s.columns.map((c) => c.label), ...s.rows.map((r) => s.columns.map((c) => r[c.key] ?? ""))];
}

function scenarioCsvRows(sc: ScenarioResponse): (string | number)[][] {
  const r = sc.result;
  const m = [r.trafficImpact, r.waterImpact, r.energyImpact, r.infrastructureImpact];
  return [
    ["6. Таңдалған сценарий бойынша есеп"],
    ["Сценарий", r.scenarioTitle],
    ["Дереккөз", sc.source === "gemini" ? `Gemini AI (${sc.model ?? ""})` : "Жергілікті симуляция"],
    ["Сұрақ", sc.input.question],
    ["Аймақ", sc.input.zoneName],
    ["Санат", sc.input.categoryTitle],
    ["Қорытынды", r.summary],
    ["Әсер бағасы", r.estimatedImpact.score],
    [],
    ["Көрсеткіш", "Дейін", "Кейін", "Бірлік", "Өзгеріс, %"],
    ...m.map((x) => [x.metric, x.before, x.after, x.unit, x.changePct]),
    [],
    ["Ұсыныстар"],
    ...r.recommendations.map((x) => ["", x]),
    ["Болжамдар"],
    ...r.assumptions.map((x) => ["", x]),
    ["Шектеулер"],
    ...r.limitations.map((x) => ["", x]),
  ];
}

const stamp = () => new Date().toISOString().slice(0, 10);

export function Reports() {
  const sections = buildSections();
  const [scenario, setScenario] = useState<ScenarioResponse | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setScenario(loadLastScenario());
    setLoaded(true);
  }, []);

  const exportAll = () => {
    const rows: (string | number)[][] = [["SYR DIGITAL — Қызылорда қаласының цифрлық егізі"], [DATASET_META.notice], [`Құрылған күні: ${stamp()}`], []];
    for (const s of sections) rows.push(...sectionCsvRows(s), []);
    if (scenario) rows.push(...scenarioCsvRows(scenario));
    downloadText(`syr-digital-report-${stamp()}.csv`, toCsv(rows));
  };

  return (
    <>
      <PageHeader
        eyebrow="Есептілік"
        title="Есептер"
        subtitle="Қала, көлік, су, энергия және таңдалған сценарий бойынша жиынтық есеп. CSV форматында жүктеуге немесе PDF ретінде сақтауға болады."
        actions={
          <>
            <button type="button" className="btn-ghost" onClick={exportAll}>
              <FileSpreadsheet className="h-4 w-4" /> Толық есеп (CSV)
            </button>
            <button type="button" className="btn-primary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> PDF / басып шығару
            </button>
          </>
        }
      />
      <div className="mb-4">
        <DemoNotice compact />
      </div>
      <p className="no-print mb-4 text-[11px] text-faint">PDF: «PDF / басып шығару» батырмасын басып, басып шығару терезесінде «PDF ретінде сақтау» опциясын таңдаңыз.</p>

      <div className="hidden print:mb-4 print:block">
        <h1 className="text-xl font-bold">SYR DIGITAL — {CITY.name}: жиынтық есеп</h1>
        <p className="text-xs">{DATASET_META.notice}</p>
      </div>

      <div className="flex flex-col gap-4">
        {sections.map((s) => (
          <section key={s.id} id={s.id} className="card card-pad">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="card-title">{s.title}</h2>
                <p className="mt-0.5 text-xs text-muted">{s.description}</p>
              </div>
              <button type="button" className="btn-ghost no-print px-3 py-1.5 text-xs" onClick={() => downloadText(`syr-digital-${s.id}-${stamp()}.csv`, toCsv(sectionCsvRows(s)))}>
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <DataTable columns={s.columns} rows={s.rows} />
            </div>
          </section>
        ))}

        <section id="scenario" className="card card-pad scroll-mt-20">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="card-title">6. Таңдалған сценарий бойынша есеп</h2>
              <p className="mt-0.5 text-xs text-muted">AI сценарийлері бөлімінде соңғы іске қосылған сценарий (осы браузерде сақталады).</p>
            </div>
            {scenario && (
              <div className="no-print flex gap-2">
                <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => downloadText(`syr-digital-scenario-${stamp()}.csv`, toCsv(scenarioCsvRows(scenario)))}>
                  <Download className="h-3.5 w-3.5" /> CSV
                </button>
                <button
                  type="button"
                  className="btn-ghost px-3 py-1.5 text-xs"
                  onClick={() => {
                    clearLastScenario();
                    setScenario(null);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Тазалау
                </button>
              </div>
            )}
          </div>
          {!loaded ? (
            <div className="h-24 animate-pulse rounded-lg bg-ink-800/60" />
          ) : !scenario ? (
            <div className="grid place-items-center gap-2 rounded-lg border border-dashed border-line py-8 text-center">
              <p className="text-sm text-muted">Сценарий әлі іске қосылмаған.</p>
              <Link href="/scenarios" className="btn-primary no-print text-xs">
                <Bot className="h-4 w-4" /> Сценарий құру
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <SourceBadge source={scenario.source} model={scenario.model} />
                <span className="text-xs text-muted">{scenario.input.categoryTitle} · {scenario.input.zoneName} · {new Date(scenario.generatedAt).toLocaleString("ru-RU")}</span>
              </div>
              <h3 className="text-base font-semibold">{scenario.result.scenarioTitle}</h3>
              <p className="text-xs text-muted"><b className="text-text">Сұрақ:</b> {scenario.input.question}</p>
              <p className="text-sm leading-relaxed text-text/90">{scenario.result.summary}</p>
              <div className="overflow-x-auto">
                <DataTable
                  columns={[{ key: "metric", label: "Көрсеткіш" }, { key: "before", label: "Дейін", digits: 1 }, { key: "after", label: "Кейін", digits: 1 }, { key: "unit", label: "Бірлік" }, { key: "change", label: "Өзгеріс" }]}
                  rows={[scenario.result.trafficImpact, scenario.result.waterImpact, scenario.result.energyImpact, scenario.result.infrastructureImpact].map((m) => ({ metric: m.metric, before: m.before, after: m.after, unit: m.unit, change: formatPct(m.changePct) }))}
                />
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <div className="label mb-1">Ұсыныстар</div>
                  <ul className="list-disc space-y-1 pl-4 text-xs text-text/90">{scenario.result.recommendations.map((x, i) => <li key={i}>{x}</li>)}</ul>
                </div>
                <div>
                  <div className="label mb-1">Шектеулер</div>
                  <ul className="list-disc space-y-1 pl-4 text-xs text-muted">{scenario.result.limitations.map((x, i) => <li key={i}>{x}</li>)}</ul>
                </div>
              </div>
              <p className="text-[11px] text-faint">Әсер бағасы: {formatNumber(scenario.result.estimatedImpact.score)} (−100…+100). Нәтижелер шартты және иллюстрациялық сипатта.</p>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
