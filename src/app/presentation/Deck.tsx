"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Bot, Box, Car, ChevronLeft, ChevronRight, Droplets, FileText, LayoutDashboard, Map, Maximize, X, Zap } from "lucide-react";
import { CITY_STATS } from "@/data/meta";

const W = 1920;
const H = 1080;
const SITE = "syr-digital.vercel.app";

function fmt(n: number) {
  return n.toLocaleString("ru-RU").replace(/,/g, " ");
}

function Shot({ src, alt, w = 1040, h = 585 }: { src: string; alt: string; w?: number; h?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="d-shot" src={src} alt={alt} width={w} height={h} style={{ width: w, height: h }} />;
}

const MODULES = [
  { icon: LayoutDashboard, title: "Басты бет", text: "4 KPI, карта, автоматты тұжырымдар", c: "cyan" },
  { icon: Map, title: "Интерактивті карта", text: "8 нақты аудан, OSM 3D ғимараттары", c: "cyan" },
  { icon: Car, title: "Көлік жүйесі", text: "Қозғалыс қарқыны, кептеліс индексі", c: "cyan" },
  { icon: Droplets, title: "Су жүйесі", text: "Су тұтыну және ықтимал шығындар", c: "cyan" },
  { icon: Zap, title: "Энергия", text: "Жүктеме профилі, үнемдеу мүмкіндігі", c: "amber" },
  { icon: Bot, title: "AI сценарийлері", text: "Gemini AI арқылы «не болады, егер...»", c: "amber" },
  { icon: FileText, title: "Есептер", text: "CSV жүктеу және PDF сақтау", c: "amber" },
  { icon: Box, title: "3D модель", text: "Қаланың нақты 3D ғимараттары", c: "amber" },
];

const SLIDES: { id: string; cls?: string; body: ReactNode }[] = [
  {
    id: "cover",
    body: (
      <div className="d-split d-center">
        <div className="d-text" style={{ width: 600 }}>
          <p className="d-eyebrow">Хакатон жобасы · Қызылорда</p>
          <h1>SYR DIGITAL</h1>
          <p className="d-lead">«Қызылорданың цифрлық болашағы»</p>
          <p>Қызылорда қаласының цифрлық егізі: карта, көлік, су, энергия және AI сценарийлері бір платформада.</p>
          <p className="d-link">{SITE}</p>
        </div>
        <Shot src="/presentation/home.png" alt="SYR DIGITAL басты беті" w={1000} h={563} />
      </div>
    ),
  },
  {
    id: "problem",
    cls: "alt",
    body: (
      <>
        <p className="d-eyebrow">Мәселе</p>
        <h2>Қала деректері шашыраңқы</h2>
        <div className="d-split">
          <div className="d-text">
            <p className="d-bigstat">{fmt(CITY_STATS.population)}</p>
            <p>
              Қызылорда тұрғындары (ҰСБ ресми бағалауы, {CITY_STATS.populationDate}). 2021 жылғы санақ бойынша {fmt(CITY_STATS.census2021)} адам
              болған.
            </p>
            <p>Қала өсуде, ал жүктеме көлікке, суға және энергияға түседі.</p>
          </div>
          <div className="d-problems">
            <div className="d-problem">
              <h3>Бір жерде көру мүмкін емес</h3>
              <p>Көлік, су және энергия туралы мәліметтер әр мекемеде бөлек сақталады.</p>
            </div>
            <div className="d-problem">
              <h3>«Не болады, егер...?» сұрағына жауап жоқ</h3>
              <p>Жаңа жол немесе тұрғын аудан салудың әсерін алдын ала бағалайтын қарапайым құрал жоқ.</p>
            </div>
            <div className="d-problem">
              <h3>Аудандық ашық деректер жоқ</h3>
              <p>Аудандар бойынша көлік, су және энергия статистикасы ашық жарияланбайды.</p>
            </div>
          </div>
        </div>
      </>
    ),
  },
  {
    id: "solution",
    body: (
      <>
        <p className="d-eyebrow">Шешім</p>
        <h2>Бір платформада 8 бөлім</h2>
        <div className="d-grid4">
          {MODULES.map(({ icon: Icon, title, text, c }) => (
            <div className="d-card" key={title}>
              <Icon size={48} className={c === "cyan" ? "d-ic-cyan" : "d-ic-amber"} aria-hidden />
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </>
    ),
  },
  {
    id: "home-map",
    cls: "alt",
    body: (
      <>
        <p className="d-eyebrow">Басты бет және интерактивті карта</p>
        <h2>Қызылорда бір экранда</h2>
        <div className="d-split">
          <div className="d-text d-dense">
            <ul>
              <li><b>4 KPI:</b> көлік, су, энергия, инфрақұрылым</li>
              <li><b>8 нақты аудан:</b> Орталық, Титов, Ақмешіт–Мерей, Левый Берег, Шұғыла, Саулет, Сол жағалау–Арай, Тасбөгет</li>
              <li><b>OpenStreetMap</b> көшелері мен 3D ғимараттары, 2D/3D ауыстыру</li>
              <li><b>Нысандар:</b> вокзал, автовокзал, әкімдік, ауруханалар, университет, ЖЭО</li>
              <li><b>Қабаттар:</b> Көлік / Су / Энергия / Инфрақұрылым</li>
              <li>Ауданды басқанда оның көрсеткіштері мен тұжырымы шығады</li>
            </ul>
          </div>
          <Shot src="/presentation/home.png" alt="Басты бет: халық саны, KPI карталары, карта және тұжырымдар" />
        </div>
      </>
    ),
  },
  {
    id: "transport",
    body: (
      <>
        <p className="d-eyebrow">Көлік жүйесі</p>
        <h2>Кептеліс қайда және қашан</h2>
        <div className="d-split">
          <div className="d-text d-dense">
            <ul>
              <li>Тәулік / апта / ай бойынша қозғалыс қарқыны</li>
              <li>Аудандар бойынша кептеліс индексі (0–100); бағанды басып ауданды сүзуге болады</li>
              <li>Бірнеше ауданды салыстыру</li>
              <li>Жол дәліздерінің күйі және проблемалық учаскелер</li>
              <li>Әр күй түспен ғана емес, белгі және сөзбен көрсетіледі</li>
            </ul>
            <p className="d-note">Көлік көрсеткіштері — модельдік бағалау, ресми өлшем емес.</p>
          </div>
          <Shot src="/presentation/transport.png" alt="Көлік жүйесі: қозғалыс графигі және кептеліс индексі" />
        </div>
      </>
    ),
  },
  {
    id: "water-energy",
    cls: "alt",
    body: (
      <>
        <p className="d-eyebrow">Су және энергия</p>
        <h2>Коммуналдық жүйелер</h2>
        <div className="d-pair">
          <div className="d-col">
            <Shot src="/presentation/water.png" alt="Су жүйесі: тұтыну және ықтимал шығын" w={800} h={450} />
            <h3>Су жүйесі</h3>
            <ul>
              <li>30 күн және 12 ай бойынша тұтыну, м³</li>
              <li>Аудандар бойынша ықтимал шығын, 15% шегі</li>
            </ul>
          </div>
          <div className="d-col">
            <Shot src="/presentation/energy.png" alt="Энергия: жүктеме профилі және қосалқы станциялар" w={800} h={450} />
            <h3>Энергия</h3>
            <ul>
              <li>Тәуліктік жүктеме профилі және айлық МВт·сағ</li>
              <li>Қосалқы станциялар жүктемесі, 80% шегі</li>
            </ul>
          </div>
        </div>
      </>
    ),
  },
  {
    id: "ai",
    body: (
      <>
        <p className="d-eyebrow">AI сценарийлері</p>
        <h2>«Не болады, егер...?»</h2>
        <div className="d-split">
          <div className="d-text d-dense">
            <ol>
              <li><b>Сұрақ, аудан, санат</b> және параметрлер таңдалады (5 санат: жол, су, энергия, тұрғын аудан, қоғамдық көлік)</li>
              <li><b>Gemini AI</b> серверде талдайды; кілт браузерге берілмейді</li>
              <li><b>Нәтиже:</b> дейін/кейін салыстыру, әсер карталары, ұсыныстар, шектеулер</li>
              <li>Gemini қолжетімсіз болса, <b>жергілікті симуляция</b> іске қосылады және бұл анық жазылады</li>
            </ol>
            <p className="d-note">Мысал: Орталықта 6 км жаңа жол → кептеліс 79-дан 69-ға төмендейді (сценарий болжамы).</p>
          </div>
          <Shot src="/presentation/scenario-result.png" alt="AI сценарий нәтижесі: дейін және кейін салыстыру" />
        </div>
      </>
    ),
  },
  {
    id: "reports-3d",
    cls: "alt",
    body: (
      <>
        <p className="d-eyebrow">Есептер, 3D модель, деректер</p>
        <h2>Нәтижені сақтау және тексеру</h2>
        <div className="d-split">
          <div className="d-text d-dense" style={{ width: 600 }}>
            <h3>Есептер</h3>
            <p>Қала, көлік, су, энергия, инфрақұрылым және соңғы сценарий бойынша есеп. CSV жүктеу, PDF ретінде сақтау.</p>
            <h3>3D модель</h3>
            <p>OSM ғимараттарының нақты биіктігімен көтерілген қаланың 3D көрінісі, аудандар мен нысандар.</p>
            <h3>Деректер ашықтығы</h3>
            <p><b>Нақты:</b> карта мен ғимараттар (OSM), халық саны (ҰСБ), аудандар мен нысандар (2ГИС).</p>
            <p><b>Бағалау:</b> аудандық көлік, су, энергия көрсеткіштері. Сайт оларды үнемі «бағалау» деп белгілейді.</p>
          </div>
          <Shot src="/presentation/reports.png" alt="Есептер бөлімі: жиынтық кесте, CSV және PDF" w={1000} h={563} />
        </div>
      </>
    ),
  },
  {
    id: "tech-demo",
    body: (
      <>
        <p className="d-eyebrow">Технологиялар және демо</p>
        <h2>Қалай жасалған, қалай көрсетеміз</h2>
        <div className="d-cols">
          <div className="d-col">
            <h3>Технологиялар</h3>
            <div className="d-chips">
              {["Next.js 16", "React 19", "TypeScript", "Tailwind CSS 4", "MapLibre GL 6", "OpenStreetMap / OpenFreeMap", "Recharts 3", "Google Gemini", "Zod", "Vercel"].map((t) => (
                <span className="d-chip" key={t}>{t}</span>
              ))}
            </div>
            <p style={{ marginTop: 32 }}>Интерфейс толық қазақ тілінде. Gemini тек серверде шақырылады, жауабы Zod схемасымен тексеріледі.</p>
          </div>
          <div className="d-col">
            <h3>Демо (3 минут)</h3>
            <ol className="d-steps">
              <li>Басты бет: KPI және тұжырымдар</li>
              <li>Карта: Көлік → Су → Энергия қабаттары</li>
              <li>«Қала орталығы» ауданын басу</li>
              <li>«Осы аймаққа AI сценарий құру»</li>
              <li>«Жаңа жол салу», жол ұзындығын өзгерту</li>
              <li>«Сценарийді талдау»: дейін/кейін, ұсыныстар</li>
              <li>Есептер: CSV немесе PDF</li>
            </ol>
          </div>
        </div>
      </>
    ),
  },
  {
    id: "future",
    cls: "accent",
    body: (
      <>
        <p className="d-eyebrow">Болашақ жоспарлар</p>
        <h2>Келесі қадамдар</h2>
        <div className="d-grid4">
          {[
            ["01", "Нақты деректер", "Әкімдік пен коммуналдық кәсіпорындардың деректерін API арқылы қосу"],
            ["02", "IoT датчиктері", "Су есептегіштері, бағдаршамдар, қосалқы станциялар датчиктері"],
            ["03", "Нақты уақыт", "Тірі мониторинг және проблема туралы ескертулер"],
            ["04", "Тұрғындарға", "Мобильді нұсқа және ашық деректер порталы"],
          ].map(([n, t, d]) => (
            <div className="d-card" key={n}>
              <p className="d-num">{n}</p>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
        <div className="d-closing">
          <div>
            <p style={{ fontSize: 28 }}>Сайтты ашып көріңіз:</p>
            <p className="d-big">{SITE}</p>
          </div>
          <p style={{ fontSize: 24 }}>github.com/svet-ai/syr-digital</p>
        </div>
      </>
    ),
  },
];

export function Deck() {
  const [i, setI] = useState(0);
  const [scale, setScale] = useState(0.5);
  const rootRef = useRef<HTMLDivElement>(null);
  const n = SLIDES.length;

  const go = useCallback((k: number) => setI(Math.max(0, Math.min(n - 1, k))), [n]);

  // read the slide number from the URL hash (#3) on load
  useEffect(() => {
    const m = /^#(\d+)$/.exec(window.location.hash);
    if (m) go(Number(m[1]) - 1);
  }, [go]);

  useEffect(() => {
    window.history.replaceState(null, "", `#${i + 1}`);
  }, [i]);

  useEffect(() => {
    const fit = () => {
      const bar = window.innerWidth < 640 ? 56 : 64;
      setScale(Math.min(window.innerWidth / W, (window.innerHeight - bar) / H));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else rootRef.current?.requestFullscreen?.();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(e.key)) {
        e.preventDefault();
        setI((k) => Math.min(n - 1, k + 1));
      } else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key)) {
        e.preventDefault();
        setI((k) => Math.max(0, k - 1));
      } else if (e.key === "Home") {
        e.preventDefault();
        setI(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setI(n - 1);
      } else if (e.key === "f" || e.key === "F") {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [n, toggleFullscreen]);

  // swipe on touch screens
  const touchX = useRef<number | null>(null);

  const slide = SLIDES[i];
  return (
    <div
      ref={rootRef}
      className="deck-root"
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1));
        touchX.current = null;
      }}
    >
      <div className="deck-stage-wrap">
        <div className="deck-stage" style={{ width: W * scale, height: H * scale }}>
          <section
            key={slide.id}
            className={`deck-slide ${slide.cls ?? ""}`}
            style={{ transform: `scale(${scale})` }}
            aria-roledescription="слайд"
            aria-label={`${i + 1} / ${n}`}
          >
            {slide.body}
          </section>
        </div>
      </div>

      <div className="deck-bar">
        <Link href="/" className="deck-btn" aria-label="Сайтқа оралу" title="Сайтқа оралу">
          <X size={18} />
          <span className="deck-hide-sm">Сайтқа оралу</span>
        </Link>
        <div className="deck-nav">
          <button type="button" className="deck-btn" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Алдыңғы слайд">
            <ChevronLeft size={20} />
          </button>
          <span className="deck-count" aria-live="polite">
            {i + 1} / {n}
          </span>
          <button type="button" className="deck-btn" onClick={() => go(i + 1)} disabled={i === n - 1} aria-label="Келесі слайд">
            <ChevronRight size={20} />
          </button>
        </div>
        <div className="deck-right">
          <span className="deck-hint deck-hide-sm">← → пернелері</span>
          <button type="button" className="deck-btn" onClick={toggleFullscreen} aria-label="Толық экран" title="Толық экран (F)">
            <Maximize size={18} />
          </button>
        </div>
        <div className="deck-progress" style={{ width: `${((i + 1) / n) * 100}%` }} />
      </div>
    </div>
  );
}
