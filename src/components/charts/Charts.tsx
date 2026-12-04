"use client";

import { useState, type ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Table2 } from "lucide-react";
import { useMounted } from "@/hooks/useMounted";
import { formatNumber } from "@/lib/format";

/** Validated categorical order for the dark surface (dataviz palette, dark steps). */
export const SERIES_COLORS = ["#338ced", "#e76624", "#00a888", "#d28e05"];
export const SINGLE_COLOR = "#22d3ee";
const GRID = "#1c2d45";
const AXIS = "#8ea3bd";

export interface TableColumn {
  key: string;
  label: string;
  digits?: number;
}

/** Card wrapper: title, demo tag, chart/table toggle, client-only rendering. */
export function ChartCard({
  title,
  subtitle,
  height = 260,
  children,
  table,
  actions,
}: {
  title: string;
  subtitle?: string;
  height?: number;
  children: ReactNode;
  table?: { columns: TableColumn[]; rows: object[] };
  actions?: ReactNode;
}) {
  const mounted = useMounted();
  const [view, setView] = useState<"chart" | "table">("chart");
  return (
    <section className="card card-pad flex flex-col">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="card-title">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
        <div className="no-print flex items-center gap-2">
          {actions}
          {table && (
            <div className="inline-flex rounded-md border border-line bg-ink-900 p-0.5">
              <button type="button" aria-pressed={view === "chart"} onClick={() => setView("chart")} className={`rounded px-1.5 py-1 ${view === "chart" ? "bg-cyan/15 text-cyan" : "text-muted hover:text-text"}`} aria-label="График көрінісі">
                <BarChart3 className="h-3.5 w-3.5" />
              </button>
              <button type="button" aria-pressed={view === "table"} onClick={() => setView("table")} className={`rounded px-1.5 py-1 ${view === "table" ? "bg-cyan/15 text-cyan" : "text-muted hover:text-text"}`} aria-label="Кесте көрінісі">
                <Table2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
      {view === "table" && table ? (
        <div className="overflow-auto" style={{ maxHeight: height }}>
          <DataTable columns={table.columns} rows={table.rows} />
        </div>
      ) : (
        <div style={{ height }} className="w-full min-w-0">
          {mounted ? children : <div className="h-full w-full animate-pulse rounded-lg bg-ink-800/60" aria-label="Жүктелуде" />}
        </div>
      )}
    </section>
  );
}

export function DataTable({ columns, rows }: { columns: TableColumn[]; rows: object[] }) {
  return (
    <table className="w-full text-left text-xs">
      <thead className="sticky top-0 bg-ink-850 text-muted">
        <tr>
          {columns.map((c) => (
            <th key={c.key} className="border-b border-line px-2 py-1.5 font-medium">
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-b border-line/60">
            {columns.map((c) => {
              const v = (r as Record<string, unknown>)[c.key];
              return (
                <td key={c.key} className="px-2 py-1.5 tabular-nums text-text">
                  {typeof v === "number" ? formatNumber(v, c.digits ?? 0) : String(v ?? "")}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TooltipBox({ active, payload, label, unit, digits = 0 }: { active?: boolean; payload?: readonly { name?: string | number; value?: unknown; color?: string }[]; label?: string | number; unit: string; digits?: number }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-ink-900/95 px-3 py-2 text-xs shadow-xl">
      <div className="mb-1 font-medium text-text">{label}</div>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2 text-muted">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          {payload.length > 1 && <span>{String(p.name)}:</span>}
          <span className="font-mono text-text">{formatNumber(Number(p.value), digits)}</span>
          <span>{unit}</span>
        </div>
      ))}
    </div>
  );
}

const axisProps = { stroke: AXIS, fontSize: 11, tickLine: false, axisLine: { stroke: GRID } } as const;
const compact = (v: number) => formatNumber(v, Math.abs(v) < 10 && v % 1 !== 0 ? 1 : 0);

export function AreaSeries({ data, unit, digits = 0, color = SINGLE_COLOR, name = "Мән", reference }: { data: { label: string; value: number }[]; unit: string; digits?: number; color?: string; name?: string; reference?: { y: number; label: string } }) {
  const gid = `g-${color.slice(1)}`;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID} strokeDasharray="3 4" vertical={false} />
        <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={14} />
        <YAxis {...axisProps} tickFormatter={compact} width={52} />
        <Tooltip content={(p) => <TooltipBox {...p} unit={unit} digits={digits} />} cursor={{ stroke: color, strokeOpacity: 0.4 }} />
        {reference && <ReferenceLine y={reference.y} stroke="#fbb315" strokeDasharray="4 4" label={{ value: reference.label, fill: "#fbb315", fontSize: 10, position: "insideTopRight" }} />}
        <Area type="monotone" dataKey="value" name={name} stroke={color} strokeWidth={2} fill={`url(#${gid})`} activeDot={{ r: 4, strokeWidth: 0 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function BarSeries({
  data,
  unit,
  digits = 0,
  colorFor,
  layout = "horizontal",
  reference,
  onSelect,
}: {
  data: { label: string; value: number; key?: string }[];
  unit: string;
  digits?: number;
  colorFor?: (d: { label: string; value: number; key?: string }) => string;
  layout?: "horizontal" | "vertical";
  reference?: { y: number; label: string };
  onSelect?: (key: string) => void;
}) {
  const vertical = layout === "vertical";
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout={vertical ? "vertical" : "horizontal"} margin={{ top: 8, right: 12, bottom: 0, left: vertical ? 8 : -8 }} barCategoryGap="22%">
        <CartesianGrid stroke={GRID} strokeDasharray="3 4" horizontal={!vertical} vertical={vertical} />
        {vertical ? (
          <>
            <XAxis type="number" {...axisProps} tickFormatter={compact} />
            <YAxis type="category" dataKey="label" {...axisProps} width={104} />
          </>
        ) : (
          <>
            <XAxis dataKey="label" {...axisProps} interval={0} angle={-28} textAnchor="end" height={54} fontSize={10.5} />
            <YAxis {...axisProps} tickFormatter={compact} width={52} />
          </>
        )}
        <Tooltip content={(p) => <TooltipBox {...p} unit={unit} digits={digits} />} cursor={{ fill: "rgba(34,211,238,0.06)" }} />
        {reference &&
          (vertical ? (
            <ReferenceLine x={reference.y} stroke="#fbb315" strokeDasharray="4 4" label={{ value: reference.label, fill: "#fbb315", fontSize: 10, position: "top" }} />
          ) : (
            <ReferenceLine y={reference.y} stroke="#fbb315" strokeDasharray="4 4" label={{ value: reference.label, fill: "#fbb315", fontSize: 10, position: "insideTopRight" }} />
          ))}
        <Bar dataKey="value" radius={vertical ? [0, 4, 4, 0] : [4, 4, 0, 0]} onClick={onSelect ? (d) => d && typeof (d as { key?: string }).key === "string" && onSelect((d as { key: string }).key) : undefined} style={onSelect ? { cursor: "pointer" } : undefined}>
          {data.map((d, i) => (
            <Cell key={i} fill={colorFor ? colorFor(d) : SINGLE_COLOR} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MultiLine({ data, series, unit, digits = 0 }: { data: Record<string, string | number>[]; series: { key: string; name: string }[]; unit: string; digits?: number }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
        <CartesianGrid stroke={GRID} strokeDasharray="3 4" vertical={false} />
        <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={14} />
        <YAxis {...axisProps} tickFormatter={compact} width={52} />
        <Tooltip content={(p) => <TooltipBox {...p} unit={unit} digits={digits} />} />
        <Legend wrapperStyle={{ fontSize: 11, color: AXIS }} iconType="circle" iconSize={8} />
        {series.map((s, i) => (
          <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={SERIES_COLORS[i % SERIES_COLORS.length]} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function GroupedBars({ data, series, unit, digits = 0 }: { data: Record<string, string | number>[]; series: { key: string; name: string; color: string }[]; unit: string; digits?: number }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }} barGap={2} barCategoryGap="26%">
        <CartesianGrid stroke={GRID} strokeDasharray="3 4" vertical={false} />
        <XAxis dataKey="label" {...axisProps} interval={0} angle={-28} textAnchor="end" height={54} fontSize={10.5} />
        <YAxis {...axisProps} tickFormatter={compact} width={52} />
        <Tooltip content={(p) => <TooltipBox {...p} unit={unit} digits={digits} />} cursor={{ fill: "rgba(34,211,238,0.06)" }} />
        <Legend wrapperStyle={{ fontSize: 11, color: AXIS }} iconType="circle" iconSize={8} />
        {series.map((s) => (
          <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[4, 4, 0, 0]} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
