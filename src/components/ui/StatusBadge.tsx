import { AlertTriangle, CheckCircle2, AlertOctagon } from "lucide-react";
import type { LoadLevel } from "@/lib/types";
import { LEVEL_COLOR, LEVEL_LABEL } from "@/lib/format";

const ICON = { normal: CheckCircle2, medium: AlertTriangle, high: AlertOctagon } as const;

/** Status is always shown as icon + label + colour (never colour alone). */
export function StatusBadge({ level, label, size = "sm" }: { level: LoadLevel; label?: string; size?: "sm" | "xs" }) {
  const Icon = ICON[level];
  const color = LEVEL_COLOR[level];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border font-medium ${size === "xs" ? "px-2 py-0.5 text-[10.5px]" : "px-2.5 py-1 text-xs"}`}
      style={{ color, borderColor: `${color}66`, background: `${color}1a` }}
    >
      <Icon className={size === "xs" ? "h-3 w-3" : "h-3.5 w-3.5"} aria-hidden="true" />
      {label ?? LEVEL_LABEL[level]}
    </span>
  );
}

export function StatusLegend() {
  return (
    <div className="flex flex-wrap gap-2">
      <StatusBadge level="normal" label="Қалыпты" size="xs" />
      <StatusBadge level="medium" label="Орташа жүктеме" size="xs" />
      <StatusBadge level="high" label="Жоғары жүктеме" size="xs" />
    </div>
  );
}
