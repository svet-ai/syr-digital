"use client";

import { ZONES } from "@/data/zones";
import type { ZoneId } from "@/lib/types";

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-line bg-ink-900 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${value === o.value ? "bg-cyan/15 text-cyan" : "text-muted hover:text-text"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ZoneSelect({
  value,
  onChange,
  allowAll = false,
  id,
  label = "Аймақ",
}: {
  value: ZoneId | "all";
  onChange: (v: ZoneId | "all") => void;
  allowAll?: boolean;
  id?: string;
  label?: string;
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-muted" htmlFor={id}>
      <span className="shrink-0">{label}</span>
      <select id={id} className="input w-auto min-w-[190px] py-1.5" value={value} onChange={(e) => onChange(e.target.value as ZoneId | "all")}>
        {allowAll && <option value="all">Барлық аймақтар</option>}
        {ZONES.map((z) => (
          <option key={z.id} value={z.id}>
            {z.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ZoneChips({ selected, onToggle, max = 4 }: { selected: ZoneId[]; onToggle: (id: ZoneId) => void; max?: number }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Салыстыру үшін аймақтар">
      {ZONES.map((z) => {
        const on = selected.includes(z.id);
        const disabled = !on && selected.length >= max;
        return (
          <button key={z.id} type="button" aria-pressed={on} disabled={disabled} onClick={() => onToggle(z.id)} className={`${on ? "chip-on" : "chip-off"} disabled:opacity-40`}>
            {z.shortName}
          </button>
        );
      })}
    </div>
  );
}
