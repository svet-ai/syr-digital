"use client";

import type { ScenarioResponse } from "./schema";

const KEY = "syr-digital:last-scenario";

export function saveLastScenario(r: ScenarioResponse): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(r));
  } catch {
    /* storage may be unavailable (private mode) — not critical */
  }
}

export function loadLastScenario(): ScenarioResponse | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as ScenarioResponse;
    return v && v.ok && v.result ? v : null;
  } catch {
    return null;
  }
}

export function clearLastScenario(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
