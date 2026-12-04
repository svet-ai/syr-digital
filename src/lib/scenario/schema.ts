import { z } from "zod";
import { ZONE_IDS } from "@/data/zones";
import { SCENARIO_CATEGORY_IDS, getCategory, type ScenarioCategory } from "@/data/scenarios";
import type { ZoneId } from "@/lib/types";

/* ---------- Request ---------- */

export const ScenarioRequestSchema = z
  .object({
    question: z.string({ error: "Сұрақ мәтін болуы керек" }).trim().min(3, "Сұрақ тым қысқа").max(600, "Сұрақ тым ұзын (600 таңбадан аспауы керек)"),
    zoneId: z.enum(ZONE_IDS as [ZoneId, ...ZoneId[]], { error: "Белгісіз аймақ идентификаторы" }),
    category: z.enum(SCENARIO_CATEGORY_IDS as [ScenarioCategory, ...ScenarioCategory[]], { error: "Белгісіз сценарий санаты" }),
    parameters: z.record(z.string().max(40), z.number({ error: "Параметр сан болуы керек" }).finite(), { error: "Параметрлер объект болуы керек" }),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (!SCENARIO_CATEGORY_IDS.includes(val.category)) return;
    const def = getCategory(val.category);
    const allowed = new Set(def.params.map((p) => p.key));
    for (const key of Object.keys(val.parameters)) {
      if (!allowed.has(key)) ctx.addIssue({ code: "custom", path: ["parameters", key], message: `Белгісіз параметр: ${key}` });
    }
    for (const p of def.params) {
      const v = val.parameters[p.key];
      if (v === undefined) {
        ctx.addIssue({ code: "custom", path: ["parameters", p.key], message: `Параметр жоқ: ${p.label}` });
      } else if (v < p.min || v > p.max) {
        ctx.addIssue({ code: "custom", path: ["parameters", p.key], message: `${p.label}: ${p.min}–${p.max} ${p.unit} аралығында болуы керек` });
      }
    }
  });

export type ScenarioRequest = z.infer<typeof ScenarioRequestSchema>;

/* ---------- Result ---------- */

const shortText = z.string().trim().min(1).max(600);

export const ImpactMetricSchema = z.object({
  metric: z.string().trim().min(1).max(120),
  unit: z.string().trim().min(1).max(40),
  before: z.number().finite(),
  after: z.number().finite(),
  changePct: z.number().finite(),
  comment: shortText,
});

export type ImpactMetric = z.infer<typeof ImpactMetricSchema>;

export const ScenarioResultSchema = z.object({
  scenarioTitle: z.string().trim().min(1).max(160),
  summary: z.string().trim().min(1).max(1500),
  estimatedImpact: z.object({
    score: z.number().finite().min(-100).max(100),
    direction: z.enum(["positive", "mixed", "negative"]),
    timeframe: z.string().trim().min(1).max(120),
    costNote: z.string().trim().min(1).max(300),
  }),
  trafficImpact: ImpactMetricSchema,
  waterImpact: ImpactMetricSchema,
  energyImpact: ImpactMetricSchema,
  infrastructureImpact: ImpactMetricSchema,
  recommendations: z.array(shortText).min(1).max(8),
  assumptions: z.array(shortText).min(1).max(8),
  limitations: z.array(shortText).min(1).max(8),
});

export type ScenarioResult = z.infer<typeof ScenarioResultSchema>;

export type ScenarioSource = "gemini" | "local";

export interface ScenarioResponse {
  ok: true;
  source: ScenarioSource;
  model?: string;
  /** Shown to the user, e.g. why the local mode is used. */
  notice?: string;
  generatedAt: string;
  input: ScenarioRequest & { zoneName: string; categoryTitle: string };
  result: ScenarioResult;
}

export interface ScenarioErrorResponse {
  ok: false;
  error: string;
  issues?: { path: string; message: string }[];
}

/**
 * JSON Schema handed to Gemini (structured output). Kept in sync with
 * ScenarioResultSchema; the Zod schema remains the source of truth and
 * every Gemini response is validated against it before rendering.
 */
const impactJson = {
  type: "object",
  properties: {
    metric: { type: "string" },
    unit: { type: "string" },
    before: { type: "number" },
    after: { type: "number" },
    changePct: { type: "number" },
    comment: { type: "string" },
  },
  required: ["metric", "unit", "before", "after", "changePct", "comment"],
} as const;

export const SCENARIO_RESULT_JSON_SCHEMA = {
  type: "object",
  properties: {
    scenarioTitle: { type: "string" },
    summary: { type: "string" },
    estimatedImpact: {
      type: "object",
      properties: {
        score: { type: "number", minimum: -100, maximum: 100 },
        direction: { type: "string", enum: ["positive", "mixed", "negative"] },
        timeframe: { type: "string" },
        costNote: { type: "string" },
      },
      required: ["score", "direction", "timeframe", "costNote"],
    },
    trafficImpact: impactJson,
    waterImpact: impactJson,
    energyImpact: impactJson,
    infrastructureImpact: impactJson,
    recommendations: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 6 },
    assumptions: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 6 },
    limitations: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 6 },
  },
  required: [
    "scenarioTitle",
    "summary",
    "estimatedImpact",
    "trafficImpact",
    "waterImpact",
    "energyImpact",
    "infrastructureImpact",
    "recommendations",
    "assumptions",
    "limitations",
  ],
} as const;
