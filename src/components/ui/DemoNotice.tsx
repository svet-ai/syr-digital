import { Info } from "lucide-react";
import { DATASET_META } from "@/data/meta";

export function DemoNotice({ text, compact = false }: { text?: string; compact?: boolean }) {
  return (
    <div role="note" className={`flex items-start gap-2.5 rounded-lg border border-amber/35 bg-amber/[0.07] ${compact ? "px-3 py-2" : "px-4 py-3"} text-[12.5px] leading-relaxed text-muted`}>
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#f2c14e]" aria-hidden="true" />
      <p>
        <span className="font-semibold text-[#f2c14e]">Деректер туралы. </span>
        {text ?? DATASET_META.notice}
      </p>
    </div>
  );
}

export function DemoTag() {
  return <span className="rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#f2c14e]">бағалау</span>;
}
