"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { CityMap } from "@/components/map/CityMap";
import { zoneSnapshot } from "@/lib/city";
import { formatNumber } from "@/lib/format";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { ZoneId } from "@/lib/types";

export function OverviewMap() {
  const [zone, setZone] = useState<ZoneId | null>(null);
  const s = zone ? zoneSnapshot(zone) : null;
  return (
    <section className="card card-pad flex h-full flex-col">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="card-title">Қала картасы</h2>
          <p className="text-xs text-muted">Аймақты басып, қысқаша көрсеткіштерді көріңіз</p>
        </div>
        <Link href="/map" className="btn-ghost px-3 py-1.5 text-xs">
          Толық карта <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <CityMap compact layer="all" selectedZone={zone} onSelectZone={setZone} className="h-[340px] flex-1" />
      <div className="mt-3 min-h-[52px] rounded-lg border border-line bg-ink-900/60 px-3 py-2 text-xs">
        {s ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="font-semibold text-text">{s.name}</span>
            <span className="text-muted">Кептеліс <b className="font-mono text-text">{s.transport.congestionIndex}</b>/100</span>
            <span className="text-muted">Су <b className="font-mono text-text">{formatNumber(s.water.dailyM3)}</b> м³/тәул.</span>
            <span className="text-muted">Энергия <b className="font-mono text-text">{s.energy.dailyMWh}</b> МВт·сағ/тәул.</span>
            <StatusBadge level={s.transport.level} size="xs" />
            <Link href={`/scenarios?zone=${s.id}`} className="ml-auto text-cyan hover:underline">Сценарий құру →</Link>
          </div>
        ) : (
          <span className="text-muted">Аймақ таңдалмаған. Картадағы шартты аймақтардың бірін басыңыз.</span>
        )}
      </div>
    </section>
  );
}
