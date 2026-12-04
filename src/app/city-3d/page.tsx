import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { City3DLoader } from "./City3DLoader";

export const metadata: Metadata = { title: "3D модель" };

export default function City3DPage() {
  return (
    <>
      <PageHeader eyebrow="Визуализация" title="3D қала моделі" subtitle="Демо аймақтардың стильдендірілген көлемдік моделі: ғимараттар, жол дәліздері, су және энергия желілерінің схемасы, инфрақұрылым нысандары." />
      <City3DLoader />
    </>
  );
}
