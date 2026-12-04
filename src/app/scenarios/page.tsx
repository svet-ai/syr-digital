import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { ScenarioSimulator } from "@/components/scenario/ScenarioSimulator";

export const metadata: Metadata = { title: "AI сценарийлері" };

export default function ScenariosPage() {
  return (
    <>
      <PageHeader
        eyebrow="Инновациялық модуль"
        title="AI сценарийлері"
        subtitle="Қала дамуының «не болады, егер…» сценарийлерін модельдеу: аймақты, санатты және параметрлерді таңдап, көлік, су, энергия және инфрақұрылымға шартты әсерді бағалаңыз."
      />
      <Suspense fallback={<div className="card card-pad h-96 animate-pulse" />}>
        <ScenarioSimulator />
      </Suspense>
    </>
  );
}
