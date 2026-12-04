"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";
import { NAV_ITEMS, isActive } from "./nav";

export function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Негізгі навигация" className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
              active ? "bg-cyan/12 text-cyan shadow-[inset_2px_0_0_#22d3ee]" : "text-muted hover:bg-ink-700/60 hover:text-text"
            }`}
          >
            <Icon className={`h-[18px] w-[18px] ${active ? "text-cyan" : "text-faint group-hover:text-cyan"}`} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Sidebar() {
  return (
    <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-ink-900/95 px-4 py-5 lg:flex">
      <div className="px-1">
        <Logo />
      </div>
      <div className="mt-8 flex-1 overflow-y-auto">
        <div className="label mb-2 px-3">Модульдер</div>
        <NavLinks />
      </div>
      <div className="rounded-lg border border-amber/40 bg-amber/10 p-3 text-[11.5px] leading-relaxed text-amber-200">
        <div className="mb-1 font-semibold text-[#f2c14e]">Деректер көзі</div>
        <p className="text-muted">Карта мен ғимараттар — OpenStreetMap. Халық — ҰСБ. Аудан көрсеткіштері — модельдік бағалау.</p>
      </div>
    </aside>
  );
}
