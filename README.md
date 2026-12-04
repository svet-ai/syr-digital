# SYR DIGITAL

**«Қызылорданың цифрлық болашағы»** — Smart City Digital Twin MVP for Kyzylorda, Kazakhstan.

SYR DIGITAL combines city geography, transport, water, energy and an AI urban-scenario simulator in one Kazakh-language web platform. It is built for a live hackathon demo and runs fully without external municipal data.

> **Data sources.** The map, streets and 3D buildings are real OpenStreetMap data (OpenFreeMap vector tiles, CARTO raster fallback). Neighbourhood names and facility locations are real (2GIS address listings). City population is the official estimate (366,878 on 01.01.2026; 2021 census 338,939). Per-neighbourhood transport, water, energy and infrastructure indicators are **model estimates**, because no open per-district data is published; the app labels them as estimates and never as official measurements.

## Features

| Section | Route | What it does |
|---|---|---|
| Басты бет | `/` | Live Kyzylorda clock, 4 KPI cards (value, unit, trend, icon), clickable map preview, transport status, water/energy charts, rule-based insights panel |
| Интерактивті карта | `/map` | MapLibre GL map centred on Kyzylorda: 8 real Kyzylorda neighbourhoods (Орталық, Титов, Ақмешіт–Мерей, Левый Берег, Шұғыла, Саулет, Сол жағалау–Арай, Тасбөгет) with approximate boundaries, real OSM streets and 3D buildings, real facilities (railway station, bus station, akimat, hospitals, university, CHP plant, water utility) with popups, 2D/3D toggle, layer switcher (Барлық / Көлік / Су / Энергия / Инфрақұрылым), basemap toggle, zone info panel with template insight and a link to the scenario simulator |
| Көлік жүйесі | `/transport` | Zone and period filters (тәулік / апта / ай), intensity chart, congestion by zone (click a bar to filter), multi-zone comparison, road corridor status, problem hotspots |
| Су жүйесі | `/water` | Daily (30 days) and monthly (12 months) consumption in m³, loss % by zone, consumption vs loss comparison, risk areas, future integration plan |
| Энергия | `/energy` | Hourly load profile and monthly MWh, substation peak load, high-consumption zones, energy-saving opportunities |
| AI сценарийлері | `/scenarios` | Question + example prompts, 5 scenario categories, zone selector, parameter sliders, analysis via `POST /api/scenario`, before/after comparison, impact cards, recommendations, assumptions, limitations, disclaimer |
| Есептер | `/reports` | City, transport, water, energy, infrastructure and last-scenario reports; CSV export per section or full report; PDF via the browser print dialog |
| 3D модель | `/city-3d` | Real 3D city: OSM building footprints extruded by mapped height (MapLibre fill-extrusion), pitched camera, neighbourhood overlays and facilities |

Every chart has a chart/table toggle. Status colours are always paired with an icon and a label.

## AI scenario engine

- `POST /api/scenario` accepts `{ question, zoneId, category, parameters }`, validated with Zod (parameter keys and ranges are checked per category).
- If `GEMINI_API_KEY` is set, the server calls Gemini through the official `@google/genai` SDK with structured JSON output (`scenarioTitle, summary, estimatedImpact, trafficImpact, waterImpact, energyImpact, infrastructureImpact, recommendations, assumptions, limitations`). The response is validated against the same schema; "before" values are forced to the real baseline and "after" values are clamped to a plausible range.
- Gemini calls run **only on the server**, with a 25 s timeout. The key is never sent to the browser and user questions are not logged.
- If no key is configured, or Gemini fails / times out / returns invalid JSON, the API returns a **deterministic local simulation** clearly labelled «Жергілікті симуляция режимі» with a notice explaining why. Fallback output is never presented as Gemini output.
- `GET /api/health` returns `{ status, service, time, dataSource, aiMode }`.

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · MapLibre GL JS 6 (OpenFreeMap vector tiles with 3D buildings, CARTO raster fallback) · Recharts 3 · `@google/genai` · Zod · Lucide icons.

## Project structure

```
src/
  app/                 routes (/, /map, /transport, /water, /energy, /scenarios, /reports, /city-3d, /api/*)
  components/          layout, ui, charts, map, scenario, three
  data/                demo datasets, all keyed by the same ZoneId
    zones.ts transport.ts water.ts energy.ts infrastructure.ts scenarios.ts meta.ts
  lib/
    city.ts            zone snapshots and city KPIs
    insights.ts        rule-based (template) insights
    scenario/          schema.ts (Zod + JSON schema), engine.ts (baseline + local simulation), gemini.ts (server only)
scripts/copy-maplibre-worker.mjs   copies the MapLibre v6 worker into /public before dev/build
```

To connect real data later (municipal APIs, IoT sensors, utility exports), replace one module in `src/data/` with an adapter that returns the same interface (`TransportStats`, `WaterStats`, …) for the same `ZoneId`s. Keep verified data in its own module and mark it `source: "verified"`.

## Run locally

Requires Node.js 20.9+.

```bash
npm install
cp .env.example .env.local   # optional: add your Gemini key
npm run dev                  # http://localhost:3000
```

Production build:

```bash
npm run build
npm start
```

## Environment variables

| Name | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | No | Google Gemini API key. Without it the simulator uses local simulation mode. |
| `GEMINI_MODEL` | No | Gemini model id. Default: `gemini-3.8-flash` (falls back to other Flash models automatically if unavailable). |

`.env.local` is git-ignored. `.env.example` contains placeholders only. Never commit real keys.

## Deploy on Vercel

1. Import the GitHub repository in Vercel (framework preset: Next.js, no extra settings needed).
2. In **Project Settings → Environment Variables**, add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`).
3. Deploy. `npm run build` runs the `prebuild` step that copies the MapLibre worker automatically.
4. Check `https://<your-app>.vercel.app/api/health`: `aiMode` shows `gemini` when the key is set.

## 3-minute demo script

1. Open `/` — show KPIs, the "ДЕМО ДЕРЕКТЕР" label and the insights panel.
2. Open **Интерактивті карта** — the map opens on Kyzylorda; switch layers (Көлік → Су жүйесі → Энергия).
3. Click **Орталық аймақ** — show transport, water, energy and infrastructure indicators with the template insight.
4. Click **Осы аймаққа AI сценарий құру**.
5. Keep «Жаңа жол салу», ask: «Егер осы ауданда жаңа жол салсақ, қалаға қандай әсер болады?», adjust road length.
6. Press **Сценарийді талдау** — show the before/after chart, impact cards and recommendations.
7. Open **Есептер** — export the CSV or save as PDF.

## Limitations

- Per-neighbourhood indicators are model estimates; there are no live traffic, water or energy feeds yet.
- Neighbourhood boundaries are approximate (no open official boundary data); names and anchor locations are real.
- Scenario results (Gemini or local) are illustrative scenario assumptions, not validated forecasts.
- Basemap tiles come from public CARTO / OSM tile servers; for heavy production traffic use your own tile provider.
- PDF export uses the browser's "Save as PDF" print dialog.
- The rate limit on `/api/scenario` is in-memory per server instance (best-effort on serverless).
