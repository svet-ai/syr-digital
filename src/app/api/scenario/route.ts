import { NextResponse, type NextRequest } from "next/server";
import { getZone } from "@/data/zones";
import { getCategory } from "@/data/scenarios";
import { zoneSnapshot } from "@/lib/city";
import { baselineFor, normalizeResult, simulateLocally } from "@/lib/scenario/engine";
import { GeminiError, geminiConfigured, geminiModel, runGeminiScenario } from "@/lib/scenario/gemini";
import { ScenarioRequestSchema, type ScenarioErrorResponse, type ScenarioResponse } from "@/lib/scenario/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MAX_BODY_BYTES = 8_000;
const RATE_LIMIT = 12; // requests per minute per client (best-effort, per server instance)
const hits = new Map<string, number[]>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5_000) hits.clear();
  return recent.length > RATE_LIMIT;
}

function error(status: number, body: ScenarioErrorResponse) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  const client = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(client)) {
    return error(429, { ok: false, error: "Сұраныстар тым жиі жіберілді. Бір минуттан кейін қайталап көріңіз." });
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return error(413, { ok: false, error: "Сұраныс көлемі тым үлкен." });

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return error(400, { ok: false, error: "Сұраныс JSON форматында болуы керек." });
  }

  const parsed = ScenarioRequestSchema.safeParse(body);
  if (!parsed.success) {
    return error(400, {
      ok: false,
      error: "Енгізілген деректер жарамсыз.",
      issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  }

  const input = parsed.data;
  const zone = zoneSnapshot(input.zoneId);
  const base = baselineFor(zone);
  const meta = { ...input, zoneName: getZone(input.zoneId).name, categoryTitle: getCategory(input.category).title };
  const generatedAt = new Date().toISOString();

  if (geminiConfigured()) {
    try {
      const ai = await runGeminiScenario(input, zone, base);
      const body: ScenarioResponse = {
        ok: true,
        source: "gemini",
        model: geminiModel(),
        generatedAt,
        input: meta,
        result: normalizeResult(ai, base),
      };
      return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
    } catch (err) {
      const kind = err instanceof GeminiError ? err.kind : "api";
      // Log only the failure category, never the user's question or the key.
      console.warn(`[api/scenario] Gemini unavailable (${kind}); using local simulation.`);
      const notice =
        kind === "timeout"
          ? "AI уақытша қолжетімсіз: Gemini жауап беру уақыты асып кетті. Төменде жергілікті симуляция нәтижесі көрсетілген."
          : kind === "invalid_output"
            ? "AI жауабы тексеруден өтпеді. Төменде жергілікті симуляция нәтижесі көрсетілген."
            : "AI уақытша қолжетімсіз. Төменде жергілікті симуляция нәтижесі көрсетілген.";
      const body: ScenarioResponse = { ok: true, source: "local", notice, generatedAt, input: meta, result: normalizeResult(simulateLocally(input), base) };
      return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
    }
  }

  const body2: ScenarioResponse = {
    ok: true,
    source: "local",
    notice: "Gemini API кілті бапталмаған — нәтиже жергілікті детерминистік симуляция арқылы есептелді.",
    generatedAt,
    input: meta,
    result: normalizeResult(simulateLocally(input), base),
  };
  return NextResponse.json(body2, { headers: { "Cache-Control": "no-store" } });
}

export function GET() {
  return error(405, { ok: false, error: "POST әдісін қолданыңыз." });
}
