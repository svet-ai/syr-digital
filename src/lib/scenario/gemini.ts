/**
 * Server-only Gemini integration. Imported exclusively from the
 * /api/scenario route handler, so the API key never reaches the browser.
 */
import { ApiError, GoogleGenAI, ThinkingLevel, type ThinkingConfig } from "@google/genai";
import type { ZoneSnapshot } from "@/lib/city";
import { getCategory } from "@/data/scenarios";
import { SCENARIO_RESULT_JSON_SCHEMA, ScenarioResultSchema, type ScenarioRequest, type ScenarioResult } from "./schema";
import type { Baseline } from "./engine";

export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
/**
 * Tried in order when the configured model is unavailable, overloaded (5xx)
 * or too slow. A Flash-Lite model comes early because it answers fastest.
 */
const FALLBACK_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-2.5-flash"];
/** Whole request budget; the route's maxDuration is 60 s. */
const TOTAL_BUDGET_MS = 50_000;
/** One attempt may use at most this long before we move to a faster model. */
const ATTEMPT_MS = 20_000;

/** Minimal thinking keeps latency low (thinking-heavy calls caused 504s). */
function thinkingFor(model: string): ThinkingConfig {
  return /^gemini-2/.test(model) ? { thinkingBudget: 0 } : { thinkingLevel: ThinkingLevel.MINIMAL };
}

export function geminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== "your_gemini_api_key_here");
}

export function geminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

export type GeminiFailure = "timeout" | "api" | "invalid_output" | "auth" | "quota" | "model";

export class GeminiError extends Error {
  constructor(
    message: string,
    readonly kind: GeminiFailure,
    readonly status?: number,
  ) {
    super(message);
  }
}

function classify(err: unknown): GeminiError {
  if (err instanceof ApiError) {
    const msg = (err.message || "").slice(0, 300);
    if (err.status === 401 || err.status === 403 || /API key not valid|API_KEY_INVALID/i.test(msg)) return new GeminiError(msg, "auth", err.status);
    if (err.status === 429) return new GeminiError(msg, "quota", err.status);
    // Only a real "this model does not exist" counts as a model error. A 400 such as
    // "thinking level is not supported" is a config problem and is retried without it.
    if (err.status === 404 || /models\/[\w.-]+ is not found|model .*not found|unknown model/i.test(msg)) return new GeminiError(msg, "model", err.status);
    return new GeminiError(msg, "api", err.status);
  }
  return new GeminiError(err instanceof Error ? `${err.name}: ${err.message}`.slice(0, 300) : "Gemini request failed", "api");
}

/* ---------- Model discovery ---------- */

const DISCOVERY_TTL_MS = 60 * 60 * 1000;
let discovered: { at: number; models: string[] } | null = null;

function versionOf(name: string): number {
  const m = name.match(/gemini-(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : 0;
}

/** Lower is better: stable Flash, then stable Flash-Lite, then aliases, then previews. */
function rank(name: string): number {
  const preview = /preview|exp/.test(name);
  const lite = /lite/.test(name);
  const alias = /latest/.test(name);
  return (preview ? 4 : 0) + (alias ? 2 : 0) + (lite ? 1 : 0);
}

/**
 * Asks the API which models this key can use and keeps the text Flash models
 * that support generateContent. Cached for an hour; returns [] on failure.
 */
async function discoverModels(ai: GoogleGenAI, timeoutMs: number): Promise<string[]> {
  if (discovered && Date.now() - discovered.at < DISCOVERY_TTL_MS) return discovered.models;
  try {
    const pager = await ai.models.list({ config: { pageSize: 200, queryBase: true, httpOptions: { timeout: timeoutMs } } });
    const names: string[] = [];
    for await (const m of pager) {
      const name = (m.name ?? "").replace(/^models\//, "");
      const actions = m.supportedActions ?? [];
      if (!/^gemini-.*flash/.test(name)) continue;
      if (actions.length && !actions.includes("generateContent")) continue;
      if (/image|tts|audio|live|native|embedding|thinking|computer|robotics|8b/.test(name)) continue;
      names.push(name);
      if (names.length > 300) break;
    }
    names.sort((a, b) => rank(a) - rank(b) || versionOf(b) - versionOf(a) || a.length - b.length);
    discovered = { at: Date.now(), models: names };
    console.info(`[api/scenario] available flash models: ${names.slice(0, 6).join(", ") || "none"}`);
    return names;
  } catch (err) {
    console.warn(`[api/scenario] model list failed: ${classify(err).message.slice(0, 160)}`);
    return [];
  }
}

/** The model actually used for the last successful call. */
let lastModel = "";
export function lastUsedModel(): string {
  return lastModel || geminiModel();
}

const SYSTEM_INSTRUCTION = `Сен — Қызылорда қаласының цифрлық егізі SYR DIGITAL платформасындағы қала жоспарлау сценарийлерінің талдаушысысың.
Ережелер:
- Барлық мәтінді тек қазақ тілінде, кәсіби терминологиямен, дұрыс кирилл емлесімен жаз.
- Аудан атауы нақты, бірақ берілген көрсеткіштер — модельдік бағалау. Оларды ресми өлшем ретінде көрсетпе.
- Бағалауларың — болжам емес, шартты сценарийлік бағалау. Жаңа статистика, ресми дерек немесе дереккөз ойдан шығарма.
- "before" мәндері берілген бастапқы мәндерге дәл тең болуы керек. "after" — сценарийден кейінгі шартты бағалау.
- Кептеліс индексі төмендесе — жақсару; инфрақұрылым индексі өссе — жақсару.
- estimatedImpact.score: -100 (өте теріс) мен +100 (өте оң) аралығы.
- Қысқа жаз: summary 2–3 сөйлем; recommendations, assumptions, limitations — әрқайсысы 3 қысқа сөйлем.
- Жауапты тек берілген JSON схемасы бойынша қайтар.`;

function buildPrompt(req: ScenarioRequest, zone: ZoneSnapshot, base: Baseline): string {
  const cat = getCategory(req.category);
  const params = cat.params.map((p) => `- ${p.label}: ${req.parameters[p.key]} ${p.unit}`).join("\n");
  return `ПАЙДАЛАНУШЫ СҰРАҒЫ:
${req.question}

СЦЕНАРИЙ САНАТЫ: ${cat.title} — ${cat.description}

ТАҢДАЛҒАН АУДАН (Қызылорда қаласы): ${zone.name}
Сипаттама: ${zone.description}
Халық саны (бағалау): ${zone.populationK} мың адам; аудан: ${zone.areaKm2} км²

БАСТАПҚЫ КӨРСЕТКІШТЕР (модельдік бағалау):
- ${base.traffic.metric}: ${base.traffic.value} ${base.traffic.unit} (шыңдағы қарқындылық ${zone.transport.peakIntensity} көлік/сағ, орташа жылдамдық ${zone.transport.avgSpeedKmh} км/сағ, ${zone.transport.busRoutes} автобус маршруты)
- ${base.water.metric}: ${base.water.value} ${base.water.unit} (ықтимал шығын ${zone.water.lossPct}%, тозған құбырлар ${zone.water.wornPipesPct}%)
- ${base.energy.metric}: ${base.energy.value} ${base.energy.unit} (шыңдық жүктеме ${zone.energy.peakLoadPct}%, LED үлесі ${zone.energy.ledSharePct}%)
- ${base.infrastructure.metric}: ${base.infrastructure.value} ${base.infrastructure.unit} (${zone.infrastructure.schools} мектеп, ${zone.infrastructure.clinics} медициналық нысан)

ПАЙДАЛАНУШЫ ПАРАМЕТРЛЕРІ:
${params}

Метрика атаулары мен бірліктерін дәл осылай қолдан:
trafficImpact: "${base.traffic.metric}", "${base.traffic.unit}"
waterImpact: "${base.water.metric}", "${base.water.unit}"
energyImpact: "${base.energy.metric}", "${base.energy.unit}"
infrastructureImpact: "${base.infrastructure.metric}", "${base.infrastructure.unit}"`;
}

export async function runGeminiScenario(req: ScenarioRequest, zone: ZoneSnapshot, base: Baseline): Promise<ScenarioResult> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY?.trim() });
  const prompt = buildPrompt(req, zone, base);
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  const available = await discoverModels(ai, 6_000);
  const configured = process.env.GEMINI_MODEL?.trim();
  let models: string[];
  if (available.length) {
    // Use GEMINI_MODEL only if this key can actually use it; otherwise ignore it.
    if (configured && !available.includes(configured)) console.warn(`[api/scenario] GEMINI_MODEL "${configured}" is not available for this key, ignoring it`);
    models = Array.from(new Set([...(configured && available.includes(configured) ? [configured] : []), ...available])).slice(0, 4);
  } else {
    models = Array.from(new Set([geminiModel(), ...FALLBACK_MODELS]));
  }
  let lastError: GeminiError | null = null;

  for (const model of models) {
    // First try strict structured output with minimal thinking. If the API
    // rejects that config (400), retry the same model in plain JSON mode.
    for (const strict of [true, false]) {
      const remaining = deadline - Date.now();
      if (remaining < 3_000) throw lastError ?? new GeminiError("Gemini request timed out", "timeout");
      const budget = Math.min(ATTEMPT_MS, remaining);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), budget);
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION + (strict ? "" : `\nJSON схемасы:\n${JSON.stringify(SCENARIO_RESULT_JSON_SCHEMA)}`),
            responseMimeType: "application/json",
            ...(strict ? { responseJsonSchema: SCENARIO_RESULT_JSON_SCHEMA, thinkingConfig: thinkingFor(model) } : {}),
            temperature: 0.4,
            maxOutputTokens: 4096,
            abortSignal: controller.signal,
            httpOptions: { timeout: budget, retryOptions: { attempts: 1 } },
          },
        });
        const result = parseResult(response.text);
        lastModel = model;
        return result;
      } catch (err) {
        lastError = controller.signal.aborted
          ? new GeminiError(`Gemini (${model}) did not answer within ${Math.round(budget / 1000)} s`, "timeout")
          : err instanceof GeminiError
            ? err
            : classify(err);
        console.warn(`[api/scenario] attempt failed: model=${model} strict=${strict} kind=${lastError.kind} status=${lastError.status ?? "-"}`);
        // Wrong key or quota: other models will fail the same way.
        if (lastError.kind === "auth" || lastError.kind === "quota") throw lastError;
        // Config rejected (400): retry the same model without schema/thinking settings.
        if (strict && lastError.status === 400 && lastError.kind !== "model") continue;
        // Missing model, timeout, 5xx overload or bad output: try the next model.
        break;
      } finally {
        clearTimeout(timer);
      }
    }
  }
  throw lastError ?? new GeminiError("Gemini request failed", "api");
}

function parseResult(text: string | undefined): ScenarioResult {
  if (!text) throw new GeminiError("Empty Gemini response", "invalid_output");
  let json: unknown;
  try {
    json = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    throw new GeminiError("Gemini response is not valid JSON", "invalid_output");
  }
  const parsed = ScenarioResultSchema.safeParse(json);
  if (!parsed.success) {
    const where = parsed.error.issues.slice(0, 3).map((i) => i.path.join(".")).join(", ");
    throw new GeminiError(`Gemini response failed validation (${where})`, "invalid_output");
  }
  return parsed.data;
}
