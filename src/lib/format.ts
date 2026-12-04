import type { LoadLevel } from "@/lib/types";

const nf = new Map<number, Intl.NumberFormat>();

/** Kazakh number formatting with a fixed locale so server and client match. */
export function formatNumber(value: number, digits = 0): string {
  let f = nf.get(digits);
  if (!f) {
    f = new Intl.NumberFormat("ru-RU", { minimumFractionDigits: digits, maximumFractionDigits: digits });
    nf.set(digits, f);
  }
  // Use a regular space as a thousands separator for consistent rendering.
  return f.format(value).replace(/ | /g, " ");
}

export function formatPct(value: number, digits = 1, sign = true): string {
  const s = formatNumber(Math.abs(value), digits);
  if (!sign) return `${s}%`;
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${s}%`;
}

export const LEVEL_LABEL: Record<LoadLevel, string> = {
  normal: "Қалыпты",
  medium: "Орташа жүктеме",
  high: "Жоғары жүктеме",
};

export const RISK_LABEL: Record<LoadLevel, string> = {
  normal: "Төмен тәуекел",
  medium: "Орташа тәуекел",
  high: "Жоғары тәуекел",
};

export const CONDITION_LABEL: Record<LoadLevel, string> = {
  normal: "Жақсы",
  medium: "Қанағаттанарлық",
  high: "Жаңартуды қажет етеді",
};

/** Status colours (reserved; always shown with an icon and a label). */
export const LEVEL_COLOR: Record<LoadLevel, string> = {
  normal: "#0aac23",
  medium: "#fbb315",
  high: "#dc3c3d",
};
