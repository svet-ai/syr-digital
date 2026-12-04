/**
 * Server-only Gemini integration. Imported exclusively from the
 * /api/scenario route handler, so the API key never reaches the browser.
 */
import { GoogleGenAI } from "@google/genai";
import type { ZoneSnapshot } from "@/lib/city";
import { getCategory } from "@/data/scenarios";
import { SCENARIO_RESULT_JSON_SCHEMA, ScenarioResultSchema, type ScenarioRequest, type ScenarioResult } from "./schema";
import type { Baseline } from "./engine";

export const DEFAULT_GEMINI_MODEL = "gemini-flash-latest";
const TIMEOUT_MS = 25_000;

export function geminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== "your_gemini_api_key_here");
}

export function geminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

export class GeminiError extends Error {
  constructor(
    message: string,
    readonly kind: "timeout" | "api" | "invalid_output",
  ) {
    super(message);
  }
}

const SYSTEM_INSTRUCTION = `Сен — Қызылорда қаласының цифрлық егізі SYR DIGITAL платформасындағы қала жоспарлау сценарийлерінің талдаушысысың.
Ережелер:
- Барлық мәтінді тек қазақ тілінде, кәсіби терминологиямен, дұрыс кирилл емлесімен жаз.
- Аудан атауы нақты, бірақ берілген көрсеткіштер — модельдік бағалау. Оларды ресми өлшем ретінде көрсетпе.
- Бағалауларың — болжам емес, шартты сценарийлік бағалау. Жаңа статистика, ресми дерек немесе дереккөз ойдан шығарма.
- "before" мәндері берілген бастапқы мәндерге дәл тең болуы керек. "after" — сценарийден кейінгі шартты бағалау.
- Кептеліс индексі төмендесе — жақсару; инфрақұрылым индексі өссе — жақсару.
- estimatedImpact.score: -100 (өте теріс) мен +100 (өте оң) аралығы.
- recommendations, assumptions, limitations — әрқайсысы 3–5 қысқа сөйлем.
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
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let text: string | undefined;
  try {
    const response = await ai.models.generateContent({
      model: geminiModel(),
      contents: buildPrompt(req, zone, base),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseJsonSchema: SCENARIO_RESULT_JSON_SCHEMA,
        temperature: 0.4,
        maxOutputTokens: 4096,
        abortSignal: controller.signal,
        httpOptions: { timeout: TIMEOUT_MS },
      },
    });
    text = response.text;
  } catch (err) {
    if (controller.signal.aborted) throw new GeminiError("Gemini request timed out", "timeout");
    // Do not forward provider error bodies (they can echo request details).
    throw new GeminiError(err instanceof Error ? err.name : "Gemini request failed", "api");
  } finally {
    clearTimeout(timer);
  }

  if (!text) throw new GeminiError("Empty Gemini response", "invalid_output");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new GeminiError("Gemini response is not valid JSON", "invalid_output");
  }
  const parsed = ScenarioResultSchema.safeParse(json);
  if (!parsed.success) throw new GeminiError("Gemini response failed validation", "invalid_output");
  return parsed.data;
}
