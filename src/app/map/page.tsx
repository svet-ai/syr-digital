import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { DATASET_META } from "@/data/meta";
import { MapExplorer } from "./MapExplorer";

export const metadata: Metadata = { title: "Интерактивті карта" };

export default function MapPage() {
  return (
    <>
      <PageHeader eyebrow="Геокеңістіктік модуль" title="Интерактивті карта" subtitle="Қызылорданың нақты картасы: OpenStreetMap көшелері мен 3D ғимараттары, қала аудандары, негізгі нысандар және көлік, су, энергия көрсеткіштері." />
      <div className="mb-4">
        <DemoNotice text={`${DATASET_META.zonesNotice} Нысандардың орны — 2ГИС бойынша нақты; күй көрсеткіштері — бағалау.`} compact />
      </div>
      <MapExplorer />
    </>
  );
}
