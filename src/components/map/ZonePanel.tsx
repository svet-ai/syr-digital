"use client";

import Link from "next/link";
import { Bot, Building2, Car, Droplets, Lightbulb, Users, X, Zap } from "lucide-react";
import { zoneSnapshot } from "@/lib/city";
import { getZone } from "@/data/zones";
import { zoneInsights } from "@/lib/insights";
import { CONDITION_LABEL, RISK_LABEL, formatNumber } from "@/lib/format";
import type { ZoneId } from "@/lib/types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DemoTag } from "@/components/ui/DemoNotice";

function Row({ icon: Icon, title, children, color }: { icon: typeof Car; title: string; children: React.ReactNode; color: string }) {
  return (
    <div className="rounded-lg border border-line bg-ink-900/60 p-3">
      <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-text">
        <Icon className="h-4 w-4" style={{ color }} aria-hidden="true" />
        {title}
      </div>
      {children}
    </div>
  );
}

export function ZonePanel({ zoneId, onClose }: { zoneId: ZoneId; onClose?: () => void }) {
  const s = zoneSnapshot(zoneId);
  const insight = zoneInsights(s)[0];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-text">{s.name}</h2>
            <DemoTag />
          </div>
          <p className="mt-1 text-xs text-muted">{s.description}</p>
          <p className="mt-1 text-[10.5px] text-faint">Орналасуы: {getZone(zoneId).locationSource}</p>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="btn-ghost px-2 py-1.5" aria-label="Панельді жабу">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-line bg-ink-900/60 px-3 py-2">
          <div className="flex items-center gap-1.5 text-[11px] text-muted"><Users className="h-3.5 w-3.5" /> Халық (бағалау)</div>
          <div className="font-mono text-lg font-semibold">{s.populationK} <span className="text-xs font-normal text-muted">мың адам</span></div>
        </div>
        <div className="rounded-lg border border-line bg-ink-900/60 px-3 py-2">
          <div className="text-[11px] text-muted">Аумағы (шамамен)</div>
          <div className="font-mono text-lg font-semibold">{formatNumber(s.areaKm2, 1)} <span className="text-xs font-normal text-muted">км²</span></div>
        </div>
      </div>

      <Row icon={Car} title="Көлік жағдайы" color="#338ced">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>Кептеліс: <b className="font-mono text-text">{s.transport.congestionIndex}/100</b> · {s.transport.avgSpeedKmh} км/сағ</span>
          <StatusBadge level={s.transport.level} size="xs" />
        </div>
      </Row>
      <Row icon={Droplets} title="Су тұтыну" color="#22d3ee">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span><b className="font-mono text-text">{formatNumber(s.water.dailyM3)}</b> м³/тәул. · шығын {s.water.lossPct}%</span>
          <StatusBadge level={s.water.level} label={RISK_LABEL[s.water.level]} size="xs" />
        </div>
      </Row>
      <Row icon={Zap} title="Энергия тұтыну" color="#d28e05">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span><b className="font-mono text-text">{formatNumber(s.energy.dailyMWh)}</b> МВт·сағ/тәул. · шың {s.energy.peakLoadPct}%</span>
          <StatusBadge level={s.energy.level} size="xs" />
        </div>
      </Row>
      <Row icon={Building2} title="Инфрақұрылым жағдайы" color="#9887ef">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>Индекс <b className="font-mono text-text">{s.infrastructure.conditionIndex}/100</b> · {s.infrastructure.schools} мектеп</span>
          <StatusBadge level={s.infrastructure.level} label={CONDITION_LABEL[s.infrastructure.level]} size="xs" />
        </div>
      </Row>

      <div className="rounded-lg border border-cyan/30 bg-cyan/[0.06] p-3">
        <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-cyan">
          <Lightbulb className="h-4 w-4" /> Тұжырым <span className="font-normal text-muted">(шаблон негізінде)</span>
        </div>
        <p className="text-xs leading-relaxed text-text/90">
          <b>{insight.title}.</b> {insight.text}
        </p>
      </div>

      <Link href={`/scenarios?zone=${s.id}`} className="btn-primary w-full">
        <Bot className="h-4 w-4" /> Осы аймаққа AI сценарий құру
      </Link>
    </div>
  );
}
