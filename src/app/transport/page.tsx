import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { TransportDashboard } from "./TransportDashboard";

export const metadata: Metadata = { title: "Көлік жүйесі" };

export default function TransportPage() {
  return (
    <>
      <PageHeader eyebrow="Талдау модулі" title="Көлік жүйесі" subtitle="Қозғалыс қарқындылығы, кептеліс көрсеткіштері, жол дәліздерінің күйі және проблемалық учаскелер." />
      <div className="mb-4">
        <DemoNotice compact text="Көлік көрсеткіштері симуляцияланған. Платформа қазір нақты GPS немесе бағдаршам датчиктеріне қосылмаған; архитектура оларды болашақта қосуға дайын." />
      </div>
      <TransportDashboard />
    </>
  );
}
