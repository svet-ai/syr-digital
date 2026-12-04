import { TrendingDown, TrendingUp, Minus, type LucideIcon } from "lucide-react";
import { formatPct } from "@/lib/format";

export function TrendPill({ trendPct, higherIsBetter, suffix = "апта ішінде" }: { trendPct: number; higherIsBetter: boolean; suffix?: string }) {
  const up = trendPct > 0.05;
  const down = trendPct < -0.05;
  const good = (up && higherIsBetter) || (down && !higherIsBetter);
  const bad = (up && !higherIsBetter) || (down && higherIsBetter);
  const Icon = up ? TrendingUp : down ? TrendingDown : Minus;
  const color = good ? "text-[#3ccf55]" : bad ? "text-[#f2a14e]" : "text-muted";
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium ${color}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {formatPct(trendPct)} <span className="font-normal text-faint">{suffix}</span>
    </span>
  );
}

export function KpiCard({
  icon: Icon,
  label,
  value,
  unit,
  trendPct,
  higherIsBetter,
  hint,
  accent = "#22d3ee",
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  unit: string;
  trendPct: number;
  higherIsBetter: boolean;
  hint?: string;
  accent?: string;
}) {
  return (
    <div className="card card-pad relative overflow-hidden">
      <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-20 blur-2xl" style={{ background: accent }} />
      <div className="flex items-start justify-between gap-3">
        <div className="label">{label}</div>
        <span className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-ink-800" style={{ color: accent }}>
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="font-mono text-[28px] font-semibold tabular-nums tracking-tight text-text">{value}</span>
        <span className="text-sm text-muted">{unit}</span>
      </div>
      <div className="mt-2">
        <TrendPill trendPct={trendPct} higherIsBetter={higherIsBetter} />
      </div>
      {hint && <p className="mt-2 border-t border-line pt-2 text-[11.5px] text-muted">{hint}</p>}
    </div>
  );
}

export function MiniStat({ label, value, unit, sub }: { label: string; value: string; unit?: string; sub?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-ink-900/70 px-3 py-2.5">
      <div className="text-[11px] text-muted">{label}</div>
      <div className="mt-0.5 flex items-baseline gap-1">
        <span className="font-mono text-lg font-semibold tabular-nums text-text">{value}</span>
        {unit && <span className="text-[11px] text-muted">{unit}</span>}
      </div>
      {sub && <div className="mt-1">{sub}</div>}
    </div>
  );
}
