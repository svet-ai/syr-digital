import type { Metadata } from "next";
import { Plug } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { WATER_INTEGRATION_STEPS } from "@/data/water";
import { WaterDashboard } from "./WaterDashboard";

export const metadata: Metadata = { title: "Су жүйесі" };

export default function WaterPage() {
  return (
    <>
      <PageHeader eyebrow="Коммуналдық модуль" title="Су жүйесі" subtitle="Су тұтыну, ықтимал шығындар және проблемалық аймақтар. Барлық мәндер м³ бірлігінде." />
      <div className="mb-4">
        <DemoNotice compact text="Аудандар бойынша су тұтыну — модельдік бағалау: «Қызылорда су жүйесі» аудандық есептеу деректерін ашық жарияламайды. Төменде нақты деректерді қосу жоспары берілген." />
      </div>
      <WaterDashboard />
      <section className="card card-pad mt-4">
        <h2 className="card-title mb-1 flex items-center gap-2"><Plug className="h-4 w-4 text-cyan" /> Нақты муниципалдық деректерді болашақта біріктіру</h2>
        <p className="mb-4 text-xs text-muted">Қазір платформа нақты дереккөзге қосылмаған. Төменде ресми деректерді қосудың ұсынылатын жолы көрсетілген.</p>
        <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {WATER_INTEGRATION_STEPS.map((s, i) => (
            <li key={s.title} className="rounded-lg border border-line bg-ink-900/60 p-3">
              <div className="mb-1 flex items-center gap-2 text-sm font-semibold">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-cyan/15 font-mono text-xs text-cyan">{i + 1}</span>
                {s.title}
              </div>
              <p className="text-xs leading-relaxed text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-[11px] text-faint">Техникалық тұрғыдан: <code className="font-mono text-cyan/80">src/data/water.ts</code> модулін бірдей интерфейсті (WaterStats) қайтаратын API адаптерімен ауыстыру жеткілікті.</p>
      </section>
    </>
  );
}
