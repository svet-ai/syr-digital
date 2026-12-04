import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { City3DView } from "./City3DView";

export const metadata: Metadata = { title: "3D модель" };

export default function City3DPage() {
  return (
    <>
      <PageHeader eyebrow="Цифрлық егіз" title="Қызылорданың 3D моделі" subtitle="OpenStreetMap нақты ғимараттары, көшелері және Сырдария өзені — көлемді интерактивті карта. Үстінде қала аудандары мен инфрақұрылым нысандары." />
      <City3DView />
    </>
  );
}
