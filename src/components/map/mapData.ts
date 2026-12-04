import type { FeatureCollection, LineString, Point, Polygon } from "geojson";
import { ZONES } from "@/data/zones";
import { ROADS } from "@/data/transport";
import { POIS } from "@/data/infrastructure";
import { zoneSnapshot } from "@/lib/city";
import { LEVEL_COLOR } from "@/lib/format";
import type { LoadLevel, MapLayerKey, PoiKind, ZoneId } from "@/lib/types";

export const LAYER_OPTIONS: { key: MapLayerKey; label: string }[] = [
  { key: "all", label: "Барлық қабаттар" },
  { key: "transport", label: "Көлік" },
  { key: "water", label: "Су жүйесі" },
  { key: "energy", label: "Энергия" },
  { key: "infrastructure", label: "Инфрақұрылым" },
];

export const LAYER_COLOR: Record<Exclude<MapLayerKey, "all">, string> = {
  transport: "#338ced",
  water: "#22d3ee",
  energy: "#d28e05",
  infrastructure: "#9887ef",
};

function levelFor(zoneId: ZoneId, layer: MapLayerKey): LoadLevel {
  const s = zoneSnapshot(zoneId);
  switch (layer) {
    case "transport":
      return s.transport.level;
    case "water":
      return s.water.level;
    case "energy":
      return s.energy.level;
    case "infrastructure":
      return s.infrastructure.level;
    default:
      return "normal";
  }
}

/** Zone polygons with a pre-computed colour per layer (properties.c_<layer>). */
export function zonesGeoJSON(): FeatureCollection<Polygon> {
  return {
    type: "FeatureCollection",
    features: ZONES.map((z) => {
      const props: Record<string, string | number> = { id: z.id, name: z.name };
      for (const l of ["transport", "water", "energy", "infrastructure"] as const) {
        props[`c_${l}`] = LEVEL_COLOR[levelFor(z.id, l)];
      }
      props.c_all = "#22d3ee";
      return { type: "Feature", id: ZONES.indexOf(z) + 1, properties: props, geometry: { type: "Polygon", coordinates: [z.polygon] } };
    }),
  };
}

export function roadsGeoJSON(): FeatureCollection<LineString> {
  return {
    type: "FeatureCollection",
    features: ROADS.map((r) => ({
      type: "Feature",
      properties: { id: r.id, name: r.name, load: r.load, color: r.load >= 65 ? LEVEL_COLOR.high : r.load >= 45 ? LEVEL_COLOR.medium : LEVEL_COLOR.normal },
      geometry: { type: "LineString", coordinates: r.path },
    })),
  };
}

/** Schematic utility networks connecting demo facilities (not real pipe/cable routes). */
export function networksGeoJSON(): FeatureCollection<LineString> {
  const hub = (id: string) => POIS.find((p) => p.id === id)!.position;
  const line = (layer: string, coords: [number, number][]) => ({ type: "Feature" as const, properties: { layer }, geometry: { type: "LineString" as const, coordinates: coords } });
  return {
    type: "FeatureCollection",
    features: [
      line("water", [hub("w1"), [65.503, 44.861], [65.47, 44.85], hub("w2")]),
      line("water", [[65.503, 44.861], [65.53, 44.845], hub("w3")]),
      line("water", [[65.503, 44.861], [65.5, 44.83], hub("w4")]),
      line("energy", [hub("e3"), hub("e1"), hub("e2")]),
      line("energy", [hub("e1"), [65.505, 44.812], hub("e4")]),
    ],
  };
}

export function zoneLabelsGeoJSON(): FeatureCollection<Point> {
  return {
    type: "FeatureCollection",
    features: ZONES.map((z) => ({ type: "Feature", properties: { id: z.id, name: z.shortName }, geometry: { type: "Point", coordinates: z.center } })),
  };
}

/** Inline SVG icons (Lucide-style strokes) for DOM markers. */
const S = (inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

export const POI_ICON_SVG: Record<PoiKind, string> = {
  traffic: S('<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>'),
  bus: S('<path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>'),
  water: S('<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>'),
  energy: S('<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>'),
  school: S('<path d="M22 10v6"/><path d="M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>'),
  clinic: S('<path d="M5 12h14"/><path d="M12 5v14"/>'),
  admin: S('<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>'),
};

export const POI_KIND_LABEL: Record<PoiKind, string> = {
  traffic: "Көлік түйіні",
  bus: "Қоғамдық көлік",
  water: "Су нысаны",
  energy: "Энергия нысаны",
  school: "Білім беру",
  clinic: "Денсаулық сақтау",
  admin: "Әкімшілік нысан",
};
