"use client";

import { useState } from "react";
import { MousePointerClick } from "lucide-react";
import { CityMap } from "@/components/map/CityMap";
import { ZonePanel } from "@/components/map/ZonePanel";
import { ZONES } from "@/data/zones";
import { zoneSnapshot } from "@/lib/city";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { MapLayerKey, ZoneId } from "@/lib/types";

export function MapExplorer() {
  const [layer, setLayer] = useState<MapLayerKey>("all");
  const [zone, setZone] = useState<ZoneId | null>(null);

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
      <CityMap layer={layer} onLayerChange={setLayer} selectedZone={zone} onSelectZone={setZone} className="h-[62vh] min-h-[420px] xl:h-[calc(100vh-210px)]" />
      <aside className="card card-pad xl:max-h-[calc(100vh-210px)] xl:overflow-y-auto">
        {zone ? (
          <ZonePanel zoneId={zone} onClose={() => setZone(null)} />
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <MousePointerClick className="h-4 w-4 text-cyan" /> Аймақты таңдаңыз
            </div>
            <p className="text-xs text-muted">Картадағы аймақты немесе нысанды басыңыз, не төмендегі тізімнен таңдаңыз.</p>
            <ul className="flex flex-col gap-1.5">
              {ZONES.map((z) => {
                const s = zoneSnapshot(z.id);
                const level = layer === "water" ? s.water.level : layer === "energy" ? s.energy.level : layer === "infrastructure" ? s.infrastructure.level : s.transport.level;
                return (
                  <li key={z.id}>
                    <button type="button" onClick={() => setZone(z.id)} className="flex w-full items-center justify-between gap-2 rounded-lg border border-line bg-ink-900/60 px-3 py-2 text-left text-sm hover:border-cyan/40">
                      <span>
                        {z.name}
                        <span className="block text-[11px] text-muted">{z.populationK} мың адам (бағалау)</span>
                      </span>
                      <StatusBadge level={level} size="xs" />
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="text-[11px] text-faint">Күй белгісі таңдалған қабат бойынша көрсетіледі («Барлық қабаттар» режимінде — көлік).</p>
          </div>
        )}
      </aside>
    </div>
  );
}
