import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { DATASET_META } from "@/data/meta";
import { MapExplorer } from "./MapExplorer";

export const metadata: Metadata = { title: "Интерактивті карта" };

export default function MapPage() {
  return (
    <>
      <PageHeader eyebrow="Геокеңістіктік модуль" title="Интерактивті карта" subtitle="Қызылорда қаласының цифрлық егізі: демо аймақтар, көлік дәліздері, су және энергия желілерінің схемасы, инфрақұрылым нысандары." />
      <div className="mb-4">
        <DemoNotice text={`${DATASET_META.zonesNotice} Нысандардың орны мен көрсеткіштері иллюстрация үшін берілген.`} compact />
      </div>
      <MapExplorer />
    </>
  );
}
