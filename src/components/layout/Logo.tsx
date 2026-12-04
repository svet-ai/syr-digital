export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="syr-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#338ced" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="10" fill="#0b1626" stroke="url(#syr-g)" strokeWidth="1.5" />
      {/* stylised river (Syr) + city grid */}
      <path d="M6 27c6-4 10 2 16-2s8-4 12-2" fill="none" stroke="#22d3ee" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="10" y="11" width="5" height="10" rx="1" fill="#338ced" />
      <rect x="17" y="8" width="5" height="13" rx="1" fill="#22d3ee" />
      <rect x="24" y="13" width="5" height="8" rx="1" fill="#338ced" opacity="0.8" />
    </svg>
  );
}

export function Logo() {
  return (
    <div className="flex items-center gap-3">
      <LogoMark />
      <div className="leading-tight">
        <div className="text-[15px] font-bold tracking-[0.14em] text-text">
          SYR <span className="text-cyan">DIGITAL</span>
        </div>
        <div className="text-[10.5px] text-muted">Қызылорданың цифрлық болашағы</div>
      </div>
    </div>
  );
}
