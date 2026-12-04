"use client";

import { useState } from "react";
import { CityMap } from "@/components/map/CityMap";
import { ZonePanel } from "@/components/map/ZonePanel";
import type { MapLayerKey, ZoneId } from "@/lib/types";

export function City3DView() {
  const [layer, setLayer] = useState<MapLayerKey>("all");
  const [zone, setZone] = useState<ZoneId | null>(null);
  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
      <CityMap initial3D layer={layer} onLayerChange={setLayer} selectedZone={zone} onSelectZone={setZone} className="h-[64vh] min-h-[440px] xl:h-[calc(100vh-230px)]" />
      <aside className="card card-pad xl:max-h-[calc(100vh-230px)] xl:overflow-y-auto">
        {zone ? (
          <ZonePanel zoneId={zone} onClose={() => setZone(null)} />
        ) : (
          <div className="flex flex-col gap-3 text-xs text-muted">
            <div className="text-sm font-semibold text-text">Нақты 3D модель</div>
            <p>Ғимараттар OpenStreetMap деректеріндегі нақты контурлар мен биіктіктер бойынша көлемді түрде салынған. Тышқанмен айналдырыңыз, оң батырмамен (немесе екі саусақпен) көлбеуді өзгертіңіз.</p>
            <p>Ауданды немесе нысанды басып, оның көрсеткіштерін көріңіз.</p>
            <p className="text-faint">OSM-да биіктігі көрсетілмеген ғимараттар стандартты ~6 м биіктікпен беріледі.</p>
          </div>
        )}
      </aside>
    </div>
  );
}
