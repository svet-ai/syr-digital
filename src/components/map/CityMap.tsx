"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MLMap, Marker as MLMarker, StyleSpecification, ExpressionSpecification } from "maplibre-gl";
import { Box, Crosshair, Layers, Loader2, MapIcon, Square } from "lucide-react";
import { CITY } from "@/data/meta";
import { ZONES } from "@/data/zones";
import { POIS } from "@/data/infrastructure";
import { LEVEL_LABEL } from "@/lib/format";
import type { MapLayerKey, Poi, ZoneId } from "@/lib/types";
import { LAYER_COLOR, LAYER_OPTIONS, POI_ICON_SVG, POI_KIND_LABEL, zonesGeoJSON } from "./mapData";

type Basemap = "vector" | "raster";

/** Real OpenStreetMap vector tiles (streets, water, buildings with heights) — free, no API key. */
const VECTOR_STYLE_URL = "https://tiles.openfreemap.org/styles/dark";

/** Raster alternative / automatic fallback: CARTO dark tiles, also OpenStreetMap data. */
const RASTER_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    carto: {
      type: "raster",
      tiles: ["a", "b", "c", "d"].map((s) => `https://${s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png`),
      tileSize: 256,
      maxzoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · © <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>',
    },
  },
  layers: [
    { id: "bg", type: "background", paint: { "background-color": "#07101d" } },
    { id: "carto", type: "raster", source: "carto" },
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

const VIEW_3D = { center: [65.5025, 44.8445] as [number, number], zoom: 15.2, pitch: 62, bearing: -28 };

export interface CityMapProps {
  layer: MapLayerKey;
  onLayerChange?: (l: MapLayerKey) => void;
  selectedZone: ZoneId | null;
  onSelectZone?: (id: ZoneId | null) => void;
  compact?: boolean;
  /** Start in 3D (pitched camera with extruded OSM buildings). */
  initial3D?: boolean;
  className?: string;
}

function fillColorExpr(layer: MapLayerKey): ExpressionSpecification {
  return ["get", `c_${layer}`];
}

const LABEL_EXPR: ExpressionSpecification = ["coalesce", ["get", "name:kk"], ["get", "name:ru"], ["get", "name"]];

export function CityMap({ layer, onLayerChange, selectedZone, onSelectZone, compact = false, initial3D = false, className = "" }: CityMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const markersRef = useRef<{ poi: Poi; marker: MLMarker; el: HTMLButtonElement }[]>([]);
  const onSelectRef = useRef(onSelectZone);
  const basemapRef = useRef<Basemap>("vector");
  const [styleTick, setStyleTick] = useState(0);
  const [failed, setFailed] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [basemap, setBasemap] = useState<Basemap>("vector");
  const [is3D, setIs3D] = useState(initial3D);

  useEffect(() => {
    onSelectRef.current = onSelectZone;
  }, [onSelectZone]);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let ro: ResizeObserver | null = null;

    function addOverlays(map: MLMap, base: Basemap) {
      // Localise OSM labels: Kazakh name, then Russian, then default.
      for (const l of map.getStyle().layers ?? []) {
        if (l.type === "symbol" && l.layout && "text-field" in l.layout) {
          try {
            map.setLayoutProperty(l.id, "text-field", LABEL_EXPR);
          } catch {
            /* ignore */
          }
        }
      }
      const firstSymbol = map.getStyle().layers?.find((l) => l.type === "symbol")?.id;

      map.addSource("zones", { type: "geojson", data: zonesGeoJSON() });
      map.addLayer({ id: "zones-fill", type: "fill", source: "zones", paint: { "fill-color": fillColorExpr("all"), "fill-opacity": ["case", ["boolean", ["feature-state", "hover"], false], 0.3, 0.14] } }, firstSymbol);
      map.addLayer({ id: "zones-line", type: "line", source: "zones", paint: { "line-color": fillColorExpr("all"), "line-width": 1.6, "line-opacity": 0.9, "line-dasharray": [3, 2] } }, firstSymbol);

      const vectorSource = base === "vector" ? Object.entries(map.getStyle().sources).find(([, s]) => s.type === "vector")?.[0] : undefined;
      if (vectorSource) {
        // Real major streets from OSM, highlighted on the transport layer.
        map.addLayer(
          {
            id: "osm-major-roads",
            type: "line",
            source: vectorSource,
            "source-layer": "transportation",
            filter: ["in", ["get", "class"], ["literal", ["motorway", "trunk", "primary", "secondary", "tertiary"]]],
            paint: { "line-color": LAYER_COLOR.transport, "line-opacity": 0.75, "line-width": ["interpolate", ["linear"], ["zoom"], 11, 1.2, 16, 5] },
          },
          firstSymbol,
        );
        // Real OSM building footprints extruded by their mapped height.
        map.addLayer(
          {
            id: "osm-buildings-3d",
            type: "fill-extrusion",
            source: vectorSource,
            "source-layer": "building",
            minzoom: 13,
            paint: {
              "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], 6], 0, "#17324f", 12, "#1f5687", 30, "#2b86c4", 60, "#22d3ee"],
              "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 13, 0, 14, ["coalesce", ["get", "render_height"], 6]],
              "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
              "fill-extrusion-opacity": 0.88,
            },
          },
          firstSymbol,
        );
      }
      map.addLayer({ id: "zones-selected-glow", type: "line", source: "zones", filter: ["==", ["get", "id"], ""], paint: { "line-color": "#22d3ee", "line-width": 10, "line-blur": 8, "line-opacity": 0.6 } });
      map.addLayer({ id: "zones-selected", type: "line", source: "zones", filter: ["==", ["get", "id"], ""], paint: { "line-color": "#ffffff", "line-width": 3 } });
    }

    function createMarkers(ml: typeof import("maplibre-gl"), map: MLMap) {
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
        if (hoverId !== undefined && map.getSource("zones")) map.setFeatureState({ source: "zones", id: hoverId }, { hover: false });
        hoverId = undefined;
      });
      map.on("click", "zones-fill", (e) => {
        const id = e.features?.[0]?.properties?.id as ZoneId | undefined;
        if (id) onSelectRef.current?.(id);
      });

      for (const z of ZONES) {
        const el = document.createElement("div");
        el.className = "zone-label";
        el.textContent = z.shortName;
        new ml.Marker({ element: el, anchor: "bottom", offset: [0, -16] }).setLngLat(z.center).addTo(map);
      }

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
        const popup = new ml.Popup({ offset: 18, maxWidth: "270px" }).setDOMContent(node);
        const marker = new ml.Marker({ element: el }).setLngLat(poi.position).setPopup(popup).addTo(map);
        el.addEventListener("click", () => onSelectRef.current?.(poi.zoneId));
        return { poi, marker, el };
      });
    }

    (async () => {
      try {
        const ml = await import("maplibre-gl");
        if (cancelled || !containerRef.current) return;
        ml.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

        const map = new ml.Map({
          container: containerRef.current,
          style: VECTOR_STYLE_URL,
          center: initial3D ? VIEW_3D.center : CITY.center,
          zoom: initial3D ? VIEW_3D.zoom : compact ? 11.2 : CITY.zoom,
          pitch: initial3D ? VIEW_3D.pitch : 0,
          bearing: initial3D ? VIEW_3D.bearing : 0,
          minZoom: 9,
          maxZoom: 18.5,
          maxPitch: 75,
          attributionControl: { compact: true },
          cooperativeGestures: compact,
        });
        mapRef.current = map;

        map.addControl(new ml.NavigationControl({ visualizePitch: true }), "top-right");
        if (!compact) map.addControl(new ml.ScaleControl({ unit: "metric" }), "bottom-right");

        let styleLoadedOnce = false;
        let tileErrors = 0;
        map.on("error", (e) => {
          if (cancelled) return;
          const src = (e as unknown as { sourceId?: string }).sourceId;
          // Vector style could not be fetched at all → fall back to raster OSM tiles.
          if (!styleLoadedOnce && basemapRef.current === "vector" && !src) {
            basemapRef.current = "raster";
            setBasemap("raster");
            setNotice("Векторлық карта қолжетімсіз, растрлық OSM картасына ауыстырылды.");
            map.setStyle(RASTER_STYLE, { diff: false });
            return;
          }
          if (src && src !== "zones") {
            tileErrors++;
            if (tileErrors > 6) setNotice("Карта тайлдары жүктелмеді (желі байланысын тексеріңіз). Аудан қабаттары көрсетілуде.");
          }
        });

        map.on("style.load", () => {
          if (cancelled) return;
          addOverlays(map, basemapRef.current);
          if (!styleLoadedOnce) {
            styleLoadedOnce = true;
            createMarkers(ml, map);
            if (!initial3D) map.fitBounds(ZONE_BOUNDS, { padding: compact ? 16 : 48, duration: 0 });
          }
          setStyleTick((t) => t + 1);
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
  }, [compact, initial3D]);

  const ready = styleTick > 0;

  // Layer switching (re-applied after every style load).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !map.getLayer("zones-fill")) return;
    map.setPaintProperty("zones-fill", "fill-color", fillColorExpr(layer));
    map.setPaintProperty("zones-line", "line-color", fillColorExpr(layer));
    if (map.getLayer("osm-major-roads")) map.setLayoutProperty("osm-major-roads", "visibility", layer === "all" || layer === "transport" ? "visible" : "none");
    for (const { poi, el } of markersRef.current) {
      el.style.display = layer === "all" || poi.layer === layer ? "grid" : "none";
    }
  }, [layer, ready, styleTick]);

  // Selection highlight.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !map.getLayer("zones-selected")) return;
    const filter: ExpressionSpecification = ["==", ["get", "id"], selectedZone ?? ""];
    map.setFilter("zones-selected", filter);
    map.setFilter("zones-selected-glow", filter);
  }, [selectedZone, ready, styleTick]);

  const is3DRef = useRef(is3D);
  is3DRef.current = is3D;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !selectedZone || compact) return;
    const z = ZONES.find((x) => x.id === selectedZone);
    if (z) map.easeTo({ center: z.center, zoom: Math.max(map.getZoom(), is3DRef.current ? 15 : 13.4), duration: 800 });
  }, [selectedZone, ready, compact]);

  const switchBasemap = () => {
    const map = mapRef.current;
    if (!map) return;
    const next: Basemap = basemap === "vector" ? "raster" : "vector";
    basemapRef.current = next;
    setBasemap(next);
    setNotice(null);
    map.setStyle(next === "vector" ? VECTOR_STYLE_URL : RASTER_STYLE, { diff: false });
  };

  const toggle3D = () => {
    const map = mapRef.current;
    if (!map) return;
    const next = !is3D;
    setIs3D(next);
    if (next) map.easeTo({ pitch: VIEW_3D.pitch, bearing: VIEW_3D.bearing, zoom: Math.max(map.getZoom(), 14.8), duration: 1000 });
    else map.easeTo({ pitch: 0, bearing: 0, duration: 800 });
  };

  const resetView = () => {
    const map = mapRef.current;
    if (!map) return;
    if (is3D) map.easeTo({ ...VIEW_3D, duration: 1000 });
    else map.fitBounds(ZONE_BOUNDS, { padding: 48, duration: 800, pitch: 0, bearing: 0 });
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
            <div className="mb-1 font-semibold text-text">{layer === "all" ? "Қала аудандары" : "Аудан күйі (бағалау)"}</div>
            {layer === "all" ? (
              <div className="flex items-center gap-2">
                <span className="h-3 w-5 rounded-sm border border-dashed border-cyan bg-cyan/20" /> Шамамен шекара · ғимараттар — OSM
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
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className={`${is3D ? "btn-primary" : "btn-ghost"} px-2.5 py-1.5 text-xs`} onClick={toggle3D} aria-pressed={is3D}>
              {is3D ? <Square className="h-3.5 w-3.5" /> : <Box className="h-3.5 w-3.5" />} {is3D ? "2D көрініс" : "3D ғимараттар"}
            </button>
            <button type="button" className="btn-ghost px-2.5 py-1.5 text-xs" onClick={switchBasemap}>
              <MapIcon className="h-3.5 w-3.5" /> {basemap === "vector" ? "Растр карта" : "Векторлық 3D карта"}
            </button>
            <button type="button" className="btn-ghost px-2.5 py-1.5 text-xs" onClick={resetView}>
              <Crosshair className="h-3.5 w-3.5" /> Қалаға оралу
            </button>
          </div>
        </div>
      )}

      {notice && (
        <div className={`absolute z-10 max-w-[240px] rounded-lg border border-line bg-ink-900/90 px-2.5 py-1.5 text-[11px] text-muted ${compact ? "bottom-2 left-2" : "right-14 top-3"}`}>{notice}</div>
      )}
    </div>
  );
}
