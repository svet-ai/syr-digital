"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertOctagon, FileText, Loader2, RotateCcw, Sparkles, Wand2 } from "lucide-react";
import { EXAMPLE_QUESTIONS, SCENARIO_CATEGORIES, defaultParams, getCategory, type ScenarioCategory } from "@/data/scenarios";
import { isZoneId } from "@/data/zones";
import { zoneSnapshot } from "@/lib/city";
import { formatNumber } from "@/lib/format";
import type { ZoneId } from "@/lib/types";
import type { ScenarioErrorResponse, ScenarioResponse } from "@/lib/scenario/schema";
import { saveLastScenario } from "@/lib/scenario/storage";
import { ZoneSelect } from "@/components/ui/Controls";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ScenarioResultView } from "./ScenarioResultView";

const CLIENT_TIMEOUT_MS = 40_000;

function isCategory(v: string | null): v is ScenarioCategory {
  return !!v && SCENARIO_CATEGORIES.some((c) => c.id === v);
}

export function ScenarioSimulator() {
  const sp = useSearchParams();
  const initialZone: ZoneId = isZoneId(sp.get("zone")) ? (sp.get("zone") as ZoneId) : "center";
  const initialCat: ScenarioCategory = isCategory(sp.get("category")) ? (sp.get("category") as ScenarioCategory) : "new_road";

  const [zoneId, setZoneId] = useState<ZoneId>(initialZone);
  const [category, setCategory] = useState<ScenarioCategory>(initialCat);
  const [question, setQuestion] = useState(getCategory(initialCat).defaultQuestion);
  const [params, setParams] = useState<Record<string, number>>(defaultParams(initialCat));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScenarioResponse | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const def = getCategory(category);
  const snap = zoneSnapshot(zoneId);

  const chooseCategory = (c: ScenarioCategory, q?: string) => {
    setCategory(c);
    setParams(defaultParams(c));
    setQuestion(q ?? getCategory(c).defaultQuestion);
  };

  const run = async () => {
    if (question.trim().length < 3) {
      setError("Сұрақты енгізіңіз (кемінде 3 таңба).");
      return;
    }
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const timer = setTimeout(() => ctrl.abort(), CLIENT_TIMEOUT_MS);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/scenario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question.trim(), zoneId, category, parameters: params }),
        signal: ctrl.signal,
      });
      const body = (await res.json().catch(() => null)) as ScenarioResponse | ScenarioErrorResponse | null;
      if (!res.ok || !body || !body.ok) {
        const msg = body && !body.ok ? body.error + (body.issues?.length ? ` ${body.issues.map((i) => i.message).join("; ")}` : "") : `Сервер қатесі (${res.status}).`;
        throw new Error(msg);
      }
      setResult(body);
      saveLastScenario(body);
      requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (e) {
      if (ctrl.signal.aborted) setError("Сұраныс уақыты асып кетті. Қайталап көріңіз.");
      else setError(e instanceof Error ? e.message : "Белгісіз қате орын алды.");
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  const reset = () => {
    chooseCategory(category);
    setResult(null);
    setError(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        {/* Form */}
        <form
          className="card card-pad flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void run();
          }}
        >
          <div>
            <label htmlFor="q" className="label mb-1.5 block">Сұрақ</label>
            <textarea id="q" className="input min-h-[84px] resize-y" maxLength={600} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Мысалы: Егер осы ауданда жаңа жол салсақ, қалаға қандай әсер болады?" />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {EXAMPLE_QUESTIONS.map((ex) => (
                <button key={ex.question} type="button" className="chip-off text-left" onClick={() => chooseCategory(ex.category, ex.question)}>
                  <Sparkles className="h-3 w-3 shrink-0 text-cyan" /> {ex.question}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="label mb-1.5">Сценарий санаты</div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-label="Сценарий санаты">
              {SCENARIO_CATEGORIES.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={category === c.id}
                  onClick={() => chooseCategory(c.id)}
                  className={`rounded-lg border p-2.5 text-left transition-colors ${category === c.id ? "border-cyan/60 bg-cyan/10" : "border-line bg-ink-900/60 hover:border-cyan/30"}`}
                >
                  <div className={`text-xs font-semibold ${category === c.id ? "text-cyan" : "text-text"}`}>{i + 1}. {c.title}</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-muted">{c.description}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ZoneSelect id="scenario-zone" label="Аудан" value={zoneId} onChange={(v) => v !== "all" && setZoneId(v)} />
          </div>

          <fieldset>
            <legend className="label mb-2">Симуляция параметрлері</legend>
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {def.params.map((p) => (
                <div key={p.key}>
                  <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                    <label htmlFor={`p-${p.key}`} className="text-muted">{p.label}</label>
                    <span className="font-mono text-sm text-text">
                      {formatNumber(params[p.key] ?? p.default)} <span className="text-[11px] text-muted">{p.unit}</span>
                    </span>
                  </div>
                  <input
                    id={`p-${p.key}`}
                    type="range"
                    className="w-full"
                    min={p.min}
                    max={p.max}
                    step={p.step}
                    value={params[p.key] ?? p.default}
                    onChange={(e) => setParams((prev) => ({ ...prev, [p.key]: Number(e.target.value) }))}
                  />
                  <div className="flex justify-between text-[10px] text-faint"><span>{p.min}</span><span>{p.max}</span></div>
                </div>
              ))}
            </div>
          </fieldset>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-bad/50 bg-bad/10 px-3 py-2 text-xs text-[#ff8a8a]">
              <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0" /> {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className="btn-primary min-w-[180px]" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              {loading ? "Талдау жүріп жатыр…" : "Сценарийді талдау"}
            </button>
            <button type="button" className="btn-ghost" onClick={reset} disabled={loading}>
              <RotateCcw className="h-4 w-4" /> Параметрлерді қалпына келтіру
            </button>
          </div>
        </form>

        {/* Baseline */}
        <aside className="card card-pad flex flex-col gap-3">
          <div>
            <div className="label">Бастапқы көрсеткіштер (бағалау)</div>
            <h2 className="mt-1 text-base font-semibold">{snap.name}</h2>
            <p className="text-xs text-muted">{snap.description}</p>
          </div>
          <dl className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg border border-line bg-ink-900/60 p-2.5">
              <dt className="text-muted">Кептеліс индексі</dt>
              <dd className="mt-0.5 font-mono text-base">{snap.transport.congestionIndex}/100</dd>
              <dd className="mt-1"><StatusBadge level={snap.transport.level} size="xs" /></dd>
            </div>
            <div className="rounded-lg border border-line bg-ink-900/60 p-2.5">
              <dt className="text-muted">Су тұтыну</dt>
              <dd className="mt-0.5 font-mono text-base">{formatNumber(snap.water.dailyM3)} <span className="text-[10px] text-muted">м³/тәул.</span></dd>
              <dd className="mt-1 text-[11px] text-muted">шығын {snap.water.lossPct}%</dd>
            </div>
            <div className="rounded-lg border border-line bg-ink-900/60 p-2.5">
              <dt className="text-muted">Энергия тұтыну</dt>
              <dd className="mt-0.5 font-mono text-base">{snap.energy.dailyMWh} <span className="text-[10px] text-muted">МВт·сағ/тәул.</span></dd>
              <dd className="mt-1 text-[11px] text-muted">шың {snap.energy.peakLoadPct}%</dd>
            </div>
            <div className="rounded-lg border border-line bg-ink-900/60 p-2.5">
              <dt className="text-muted">Инфрақұрылым</dt>
              <dd className="mt-0.5 font-mono text-base">{snap.infrastructure.conditionIndex}/100</dd>
              <dd className="mt-1 text-[11px] text-muted">халық {snap.populationK} мың (бағалау)</dd>
            </div>
          </dl>
          <div className="rounded-lg border border-line bg-ink-900/60 p-3 text-[11.5px] leading-relaxed text-muted">
            <b className="text-text">Қалай жұмыс істейді:</b> сұрақ, аймақтың бастапқы деректері, санат және параметрлер серверге жіберіледі. Gemini API бапталған болса, талдауды Gemini жасайды; әйтпесе нәтиже жергілікті детерминистік модельмен есептеледі және бұл анық белгіленеді.
          </div>
        </aside>
      </div>

      <div ref={resultRef} className="scroll-mt-20">
        {loading && !result && (
          <div className="card card-pad flex items-center gap-3 text-sm text-muted">
            <Loader2 className="h-5 w-5 animate-spin text-cyan" /> Сценарий талдануда. Бұл бірнеше секунд алуы мүмкін…
          </div>
        )}
        {!loading && !result && !error && (
          <div className="card card-pad grid place-items-center gap-2 py-10 text-center">
            <Wand2 className="h-8 w-8 text-cyan/60" />
            <p className="text-sm text-text">Нәтиже әзірге жоқ</p>
            <p className="max-w-md text-xs text-muted">Параметрлерді таңдап, «Сценарийді талдау» батырмасын басыңыз. Нәтижеде дейін/кейін салыстыруы, әсер көрсеткіштері мен ұсыныстар шығады.</p>
          </div>
        )}
        {result && (
          <div className={loading ? "pointer-events-none opacity-60 transition-opacity" : "transition-opacity"}>
            <ScenarioResultView data={result} />
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/reports#scenario" className="btn-ghost">
                <FileText className="h-4 w-4" /> Есепке өту (сақталды)
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
