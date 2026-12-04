import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { EnergyDashboard } from "./EnergyDashboard";

export const metadata: Metadata = { title: "Энергия жүйесі" };

export default function EnergyPage() {
  return (
    <>
      <PageHeader eyebrow="Коммуналдық модуль" title="Энергия жүйесі" subtitle="Электр энергиясын тұтыну, жүктеме профилі, жоғары тұтыну аймақтары және үнемдеу мүмкіндіктері. Бірлік — МВт·сағ." />
      <div className="mb-4">
        <DemoNotice compact text="Аудандар бойынша энергия көрсеткіштері — модельдік бағалау: электр желісі операторы ашық аудандық деректер жарияламайды. Үнемдеу бағалары — ашық формулалар." />
      </div>
      <EnergyDashboard />
    </>
  );
}
