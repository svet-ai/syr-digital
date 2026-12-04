"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MLMap, Marker as MLMarker, StyleSpecification, ExpressionSpecification } from "maplibre-gl";
import { Crosshair, Layers, Loader2, MapIcon } from "lucide-react";
import { CITY } from "@/data/meta";
import { ZONES } from "@/data/zones";
import { POIS } from "@/data/infrastructure";
import { LEVEL_LABEL } from "@/lib/format";
import type { MapLayerKey, Poi, ZoneId } from "@/lib/types";
import { LAYER_COLOR, LAYER_OPTIONS, POI_ICON_SVG, POI_KIND_LABEL, networksGeoJSON, roadsGeoJSON, zonesGeoJSON } from "./mapData";

type Basemap = "dark" | "osm";

const STYLE: StyleSpecification = {
  version: 8,
  sources: {
    carto: {
      type: "raster",
      tiles: ["a", "b", "c", "d"].map((s) => `https://${s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png`),
      tileSize: 256,
      maxzoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · © <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>',
    },
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    },
  },
  layers: [
    { id: "bg", type: "background", paint: { "background-color": "#07101d" } },
    { id: "carto", type: "raster", source: "carto", paint: { "raster-opacity": 0.95 } },
    { id: "osm", type: "raster", source: "osm", layout: { visibility: "none" }, paint: { "raster-opacity": 0.85, "raster-saturation": -0.3 } },
  ],
};

const ZONE_BOUNDS: [[number, number], [number, number]] = (() => {
  const pts = ZONES.flatMap((z) => z.polygon);
  const lngs = pts.map((p) => p[0]);
  const lats = pts.map((p) => p[1]);
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
})();

export interface CityMapProps {
  layer: MapLayerKey;
  onLayerChange?: (l: MapLayerKey) => void;
  selectedZone: ZoneId | null;
  onSelectZone?: (id: ZoneId | null) => void;
  compact?: boolean;
  className?: string;
}

function fillColorExpr(layer: MapLayerKey): ExpressionSpecification {
  return ["get", `c_${layer}`];
}

export function CityMap({ layer, onLayerChange, selectedZone, onSelectZone, compact = false, className = "" }: CityMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const markersRef = useRef<{ poi: Poi; marker: MLMarker; el: HTMLButtonElement }[]>([]);
  const popupRef = useRef<import("maplibre-gl").Popup | null>(null);
  const onSelectRef = useRef(onSelectZone);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [tilesFailed, setTilesFailed] = useState(false);
  const [basemap, setBasemap] = useState<Basemap>("dark");

  useEffect(() => {
    onSelectRef.current = onSelectZone;
  }, [onSelectZone]);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let ro: ResizeObserver | null = null;

    (async () => {
      try {
        const ml = await import("maplibre-gl");
        if (cancelled || !containerRef.current) return;
        ml.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

        const map = new ml.Map({
          container: containerRef.current,
          style: STYLE,
          center: CITY.center,
          zoom: compact ? 11.4 : CITY.zoom,
          minZoom: 9,
          maxZoom: 17,
          attributionControl: { compact: true },
          cooperativeGestures: compact,
        });
        mapRef.current = map;

        map.addControl(new ml.NavigationControl({ visualizePitch: true }), "top-right");
        if (!compact) map.addControl(new ml.ScaleControl({ unit: "metric" }), "bottom-right");

        // Handle errors ourselves (tile failures are common offline) instead of console noise.
        map.on("error", (e) => {
          const src = (e as unknown as { sourceId?: string }).sourceId;
          if (src === "carto" || src === "osm") setTilesFailed(true);
        });

        map.on("load", () => {
          if (cancelled) return;
          map.addSource("zones", { type: "geojson", data: zonesGeoJSON() });
          map.addSource("roads", { type: "geojson", data: roadsGeoJSON() });
          map.addSource("networks", { type: "geojson", data: networksGeoJSON() });

          map.addLayer({ id: "zones-fill", type: "fill", source: "zones", paint: { "fill-color": fillColorExpr("all"), "fill-opacity": ["case", ["boolean", ["feature-state", "hover"], false], 0.32, 0.18] } });
          map.addLayer({ id: "zones-line", type: "line", source: "zones", paint: { "line-color": fillColorExpr("all"), "line-width": 1.4, "line-opacity": 0.85, "line-dasharray": [3, 2] } });
          map.addLayer({ id: "zones-selected", type: "line", source: "zones", filter: ["==", ["get", "id"], ""], paint: { "line-color": "#ffffff", "line-width": 3 } });
          map.addLayer({ id: "zones-selected-glow", type: "line", source: "zones", filter: ["==", ["get", "id"], ""], paint: { "line-color": "#22d3ee", "line-width": 10, "line-blur": 8, "line-opacity": 0.6 } });

          map.addLayer({ id: "roads-casing", type: "line", source: "roads", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#050b16", "line-width": 7, "line-opacity": 0.8 } });
          map.addLayer({ id: "roads", type: "line", source: "roads", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-width": 4 } });

          map.addLayer({ id: "net-water", type: "line", source: "networks", filter: ["==", ["get", "layer"], "water"], paint: { "line-color": LAYER_COLOR.water, "line-width": 2.5, "line-dasharray": [2, 1.5], "line-opacity": 0.9 } });
          map.addLayer({ id: "net-energy", type: "line", source: "networks", filter: ["==", ["get", "layer"], "energy"], paint: { "line-color": LAYER_COLOR.energy, "line-width": 2.5, "line-dasharray": [1, 1.2], "line-opacity": 0.95 } });

          let hoverId: number | string | undefined;
          map.on("mousemove", "zones-fill", (e) => {
            map.getCanvas().style.cursor = "pointer";
            const f = e.features?.[0];
            if (!f) return;
            if (hoverId !== undefined) map.setFeatureState({ source: "zones", id: hoverId }, { hover: false });
            hoverId = f.id;
            if (hoverId !== undefined) map.setFeatureState({ source: "zones", id: hoverId }, { hover: true });
          });
          map.on("mouseleave", "zones-fill", () => {
            map.getCanvas().style.cursor = "";
            if (hoverId !== undefined) map.setFeatureState({ source: "zones", id: hoverId }, { hover: false });
            hoverId = undefined;
          });
          map.on("click", "zones-fill", (e) => {
            const id = e.features?.[0]?.properties?.id as ZoneId | undefined;
            if (id) onSelectRef.current?.(id);
          });
          map.on("click", "roads", (e) => {
            const p = e.features?.[0]?.properties as { name?: string; load?: number } | undefined;
            if (!p?.name) return;
            popupRef.current?.remove();
            const node = document.createElement("div");
            node.innerHTML = `<div style="font-weight:600;font-size:12px;margin-bottom:2px"></div><div style="font-size:11px;color:#8ea3bd"></div>`;
            (node.children[0] as HTMLElement).textContent = p.name;
            (node.children[1] as HTMLElement).textContent = `Кешкі шыңдағы жүктеме: ${p.load}/100 (симуляция)`;
            popupRef.current = new ml.Popup({ offset: 8, maxWidth: "260px" }).setLngLat(e.lngLat).setDOMContent(node).addTo(map);
          });
          map.on("mouseenter", "roads", () => (map.getCanvas().style.cursor = "pointer"));

          // Zone labels as lightweight DOM markers (no glyph server required).
          for (const z of ZONES) {
            const el = document.createElement("div");
            el.className = "zone-label";
            el.textContent = z.shortName;
            new ml.Marker({ element: el, anchor: "bottom", offset: [0, -18] }).setLngLat(z.center).addTo(map);
          }

          // Infrastructure markers.
          markersRef.current = POIS.map((poi) => {
            const el = document.createElement("button");
            el.type = "button";
            el.className = "poi-marker";
            el.dataset.status = poi.status;
            el.style.background = LAYER_COLOR[poi.layer];
            el.style.color = "#050b16";
            el.setAttribute("aria-label", `${poi.name} — ${POI_KIND_LABEL[poi.kind]}`);
            el.innerHTML = POI_ICON_SVG[poi.kind];
            const node = document.createElement("div");
            const title = document.createElement("div");
            title.style.cssText = "font-weight:600;font-size:12px;margin-bottom:2px";
            title.textContent = poi.name;
            const kind = document.createElement("div");
            kind.style.cssText = "font-size:11px;color:#8ea3bd";
            kind.textContent = `${POI_KIND_LABEL[poi.kind]} · ${LEVEL_LABEL[poi.status]}`;
            const detail = document.createElement("div");
            detail.style.cssText = "font-size:11px;margin-top:4px";
            detail.textContent = poi.detail;
            node.append(title, kind, detail);
            const popup = new ml.Popup({ offset: 18, maxWidth: "260px" }).setDOMContent(node);
            const marker = new ml.Marker({ element: el }).setLngLat(poi.position).setPopup(popup).addTo(map);
            el.addEventListener("click", () => onSelectRef.current?.(poi.zoneId));
            return { poi, marker, el };
          });

          map.fitBounds(ZONE_BOUNDS, { padding: compact ? 20 : 48, duration: 0 });
          setReady(true);
        });

        ro = new ResizeObserver(() => map.resize());
        ro.observe(containerRef.current);
      } catch {
        if (!cancelled) setFailed("Картаны жүктеу мүмкін болмады. Браузер WebGL қолдайтынын тексеріңіз.");
      }
    })();

    return () => {
      cancelled = true;
      ro?.disconnect();
      markersRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [compact]);

  // Layer switching.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    map.setPaintProperty("zones-fill", "fill-color", fillColorExpr(layer));
    map.setPaintProperty("zones-line", "line-color", fillColorExpr(layer));
    const show = (id: string, on: boolean) => map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
    show("roads", layer === "all" || layer === "transport");
    show("roads-casing", layer === "all" || layer === "transport");
    show("net-water", layer === "all" || layer === "water");
    show("net-energy", layer === "all" || layer === "energy");
    for (const { poi, el } of markersRef.current) {
      el.style.display = layer === "all" || poi.layer === layer ? "grid" : "none";
    }
  }, [layer, ready]);

  // Selection highlight.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const filter: ExpressionSpecification = ["==", ["get", "id"], selectedZone ?? ""];
    map.setFilter("zones-selected", filter);
    map.setFilter("zones-selected-glow", filter);
    if (selectedZone && !compact) {
      const z = ZONES.find((x) => x.id === selectedZone);
      if (z) map.easeTo({ center: z.center, zoom: Math.max(map.getZoom(), 12.6), duration: 700 });
    }
  }, [selectedZone, ready, compact]);

  // Basemap switching.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    map.setLayoutProperty("carto", "visibility", basemap === "dark" ? "visible" : "none");
    map.setLayoutProperty("osm", "visibility", basemap === "osm" ? "visible" : "none");
  }, [basemap, ready]);

  const resetView = () => {
    mapRef.current?.fitBounds(ZONE_BOUNDS, { padding: 48, duration: 800 });
    onSelectZone?.(null);
  };

  return (
    <div className={`relative overflow-hidden rounded-xl border border-line bg-ink-900 ${className}`}>
      <div className="absolute inset-0">
        <div ref={containerRef} className="h-full w-full" aria-label="Қызылорда қаласының интерактивті картасы" role="region" />
      </div>

      {!ready && !failed && (
        <div className="absolute inset-0 grid place-items-center bg-ink-900/80">
          <div className="flex items-center gap-2 text-sm text-muted">
            <Loader2 className="h-4 w-4 animate-spin text-cyan" /> Карта жүктелуде…
          </div>
        </div>
      )}
      {failed && (
        <div className="absolute inset-0 grid place-items-center bg-ink-900 p-6 text-center text-sm text-muted" role="alert">
          {failed}
        </div>
      )}

      {!compact && onLayerChange && (
        <div className="absolute left-3 top-3 z-10 max-w-[calc(100%-70px)]">
          <div className="card flex flex-wrap items-center gap-1.5 p-1.5" role="radiogroup" aria-label="Карта қабаттары">
            <Layers className="mx-1 hidden h-4 w-4 text-cyan sm:block" aria-hidden="true" />
            {LAYER_OPTIONS.map((o) => (
              <button key={o.key} type="button" role="radio" aria-checked={layer === o.key} onClick={() => onLayerChange(o.key)} className={layer === o.key ? "chip-on" : "chip-off"}>
                {o.key !== "all" && <span className="h-2 w-2 rounded-full" style={{ background: LAYER_COLOR[o.key] }} />}
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {!compact && (
        <div className="absolute bottom-3 left-3 z-10 flex flex-col gap-2">
          <div className="card hidden px-3 py-2 text-[11px] text-muted sm:block">
            <div className="mb-1 font-semibold text-text">{layer === "all" ? "Демо аймақтар" : "Аймақ күйі"}</div>
            {layer === "all" ? (
              <div className="flex items-center gap-2">
                <span className="h-3 w-5 rounded-sm border border-dashed border-cyan bg-cyan/20" /> Шартты аймақ (ресми шекара емес)
              </div>
            ) : (
              <div className="flex flex-col gap-0.5">
                {(["normal", "medium", "high"] as const).map((l) => (
                  <div key={l} className="flex items-center gap-2">
                    <span className="h-2.5 w-4 rounded-sm" style={{ background: l === "normal" ? "#0aac23" : l === "medium" ? "#fbb315" : "#dc3c3d" }} />
                    {LEVEL_LABEL[l]}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-1.5">
            <button type="button" className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => setBasemap((b) => (b === "dark" ? "osm" : "dark"))} aria-label="Негізгі картаны ауыстыру">
              <MapIcon className="h-3.5 w-3.5" /> {basemap === "dark" ? "OSM стандарт" : "Қараңғы карта"}
            </button>
            <button type="button" className="btn-ghost px-2.5 py-1.5 text-xs" onClick={resetView}>
              <Crosshair className="h-3.5 w-3.5" /> Қалаға оралу
            </button>
          </div>
        </div>
      )}

      {tilesFailed && (
        <div className={`absolute z-10 max-w-[220px] ${compact ? "bottom-2 left-2" : "right-3 top-28"}`}><div className=" rounded-lg border border-line bg-ink-900/90 px-2.5 py-1.5 text-[11px] text-muted">
          Негізгі карта тайлдары жүктелмеді. Демо қабаттар көрсетілуде.
        </div></div>
      )}
    </div>
  );
}
