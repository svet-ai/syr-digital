"use client";

import { useEffect, useState } from "react";
import { Menu, MapPin, X } from "lucide-react";
import { LogoMark } from "./Logo";
import { NavLinks } from "./Sidebar";
import { CITY } from "@/data/meta";

// Kazakh names are formatted manually: not every browser ships kk-KZ locale data.
const MONTHS = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];
const WEEKDAYS = ["жексенбі", "дүйсенбі", "сейсенбі", "сәрсенбі", "бейсенбі", "жұма", "сенбі"];
const partsFmt = new Intl.DateTimeFormat("en-GB", { timeZone: CITY.timeZone, year: "numeric", month: "numeric", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
const WD_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function cityTime(d: Date) {
  const p = Object.fromEntries(partsFmt.formatToParts(d).map((x) => [x.type, x.value]));
  return {
    time: `${p.hour === "24" ? "00" : p.hour}:${p.minute}:${p.second}`,
    date: `${p.year} ж. ${Number(p.day)} ${MONTHS[Number(p.month) - 1]}, ${WEEKDAYS[WD_INDEX[p.weekday] ?? 0]}`,
  };
}

function Clock() {
  // Rendered only after mount to avoid server/client time mismatch.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const t = now ? cityTime(now) : null;
  return (
    <div className="text-right leading-tight" aria-live="off">
      <div className="font-mono text-sm tabular-nums text-text">{t ? t.time : "--:--:--"}</div>
      <div className="hidden text-[11px] text-muted sm:block">{t ? `${t.date} · Қызылорда уақыты` : "\u00a0"}</div>
    </div>
  );
}

export function Topbar() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-ink-950/80 px-4 backdrop-blur-md sm:px-6">
        <button type="button" className="btn-ghost px-2.5 lg:hidden" onClick={() => setOpen(true)} aria-label="Мәзірді ашу">
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 lg:hidden">
          <LogoMark className="h-8 w-8" />
          <span className="text-sm font-bold tracking-[0.14em]">
            SYR <span className="text-cyan">DIGITAL</span>
          </span>
        </div>
        <div className="hidden items-center gap-2 lg:flex">
          <MapPin className="h-4 w-4 text-cyan" />
          <span className="text-sm font-semibold">{CITY.name}</span>
          <span className="text-xs text-muted">· {CITY.region}</span>
        </div>
        <div className="ml-auto flex items-center gap-4">
          <span className="hidden items-center gap-2 rounded-full border border-amber/40 bg-amber/10 px-3 py-1 text-[11px] font-semibold text-[#f2c14e] md:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#f2c14e]" />
            OSM + БАҒАЛАУ
          </span>
          <Clock />
        </div>
      </header>

      {open && (
        <div className="no-print fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Навигация">
          <button type="button" className="absolute inset-0 bg-black/60" aria-label="Мәзірді жабу" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col border-r border-line bg-ink-900 p-4">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <LogoMark className="h-8 w-8" />
                <span className="text-sm font-bold tracking-[0.14em]">
                  SYR <span className="text-cyan">DIGITAL</span>
                </span>
              </div>
              <button type="button" className="btn-ghost px-2" onClick={() => setOpen(false)} aria-label="Мәзірді жабу">
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavLinks onNavigate={() => setOpen(false)} />
            <p className="mt-auto text-[11px] text-muted">Карта — OpenStreetMap; аудан көрсеткіштері — модельдік бағалау.</p>
          </div>
        </div>
      )}
    </>
  );
}
