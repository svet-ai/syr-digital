/** Scenario categories and their adjustable parameters for the AI simulator. */

export type ScenarioCategory = "new_road" | "water_upgrade" | "energy_saving" | "new_housing" | "public_transport";

export interface ScenarioParamDef {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  default: number;
}

export interface ScenarioCategoryDef {
  id: ScenarioCategory;
  title: string;
  description: string;
  defaultQuestion: string;
  params: ScenarioParamDef[];
}

const investment = (def: number, max = 50): ScenarioParamDef => ({
  key: "investmentBn",
  label: "Инвестиция көлемі",
  unit: "млрд ₸",
  min: 1,
  max,
  step: 1,
  default: def,
});

const horizon: ScenarioParamDef = {
  key: "horizonYears",
  label: "Іске асыру мерзімі",
  unit: "жыл",
  min: 1,
  max: 10,
  step: 1,
  default: 3,
};

export const SCENARIO_CATEGORIES: ScenarioCategoryDef[] = [
  {
    id: "new_road",
    title: "Жаңа жол салу",
    description: "Жаңа жол немесе жолақ қосу, қиылыстарды қайта жобалау.",
    defaultQuestion: "Егер осы ауданда жаңа жол салсақ, қалаға қандай әсер болады?",
    params: [
      investment(12),
      { key: "roadKm", label: "Жаңа жол ұзындығы", unit: "км", min: 1, max: 20, step: 1, default: 6 },
      { key: "lanes", label: "Қозғалыс жолақтары", unit: "жолақ", min: 2, max: 6, step: 2, default: 4 },
      horizon,
    ],
  },
  {
    id: "water_upgrade",
    title: "Су жүйесін жақсарту",
    description: "Тозған құбырларды ауыстыру және ақылды есептегіштер орнату.",
    defaultQuestion: "Қай ауданда су тұтыну деңгейін төмендетуге мүмкіндік бар?",
    params: [
      investment(8, 30),
      { key: "pipeReplacementPct", label: "Ауыстырылатын құбырлар үлесі", unit: "%", min: 5, max: 100, step: 5, default: 40 },
      { key: "smartMetersPct", label: "Ақылды есептегіштер қамтуы", unit: "%", min: 0, max: 100, step: 5, default: 50 },
      horizon,
    ],
  },
  {
    id: "energy_saving",
    title: "Энергия үнемдеу",
    description: "LED жарықтандыру, ғимараттарды жылыту және жаңартылатын энергия.",
    defaultQuestion: "Энергия шығынын қалай азайтуға болады?",
    params: [
      investment(6, 30),
      { key: "ledPct", label: "LED жарықтандыру үлесі (мақсат)", unit: "%", min: 0, max: 100, step: 5, default: 90 },
      { key: "retrofitPct", label: "Жылу оқшаулауы жаңартылған ғимараттар", unit: "%", min: 0, max: 60, step: 5, default: 20 },
      { key: "solarMw", label: "Күн электр станциясы қуаты", unit: "МВт", min: 0, max: 30, step: 1, default: 5 },
    ],
  },
  {
    id: "new_housing",
    title: "Жаңа тұрғын аудан",
    description: "Жаңа тұрғын кварталдың инфрақұрылымға жүктемесін бағалау.",
    defaultQuestion: "Жаңа тұрғын аудан салынса, қандай инфрақұрылым қажет болады?",
    params: [
      investment(20, 80),
      { key: "newResidentsK", label: "Жаңа тұрғындар саны", unit: "мың адам", min: 1, max: 40, step: 1, default: 12 },
      { key: "socialPct", label: "Әлеуметтік нысандармен қамту", unit: "%", min: 0, max: 100, step: 5, default: 60 },
      horizon,
    ],
  },
  {
    id: "public_transport",
    title: "Қоғамдық көлік дамыту",
    description: "Жаңа маршруттар, автобус паркін жаңарту, бөлінген жолақтар.",
    defaultQuestion: "Қала инфрақұрылымын қай бағытта дамыту керек?",
    params: [
      investment(5, 30),
      { key: "newRoutes", label: "Жаңа маршруттар", unit: "маршрут", min: 0, max: 15, step: 1, default: 4 },
      { key: "busFleet", label: "Жаңа автобустар", unit: "дана", min: 0, max: 150, step: 5, default: 40 },
      { key: "busLaneKm", label: "Бөлінген автобус жолағы", unit: "км", min: 0, max: 25, step: 1, default: 6 },
    ],
  },
];

export const SCENARIO_CATEGORY_IDS = SCENARIO_CATEGORIES.map((c) => c.id);

export function getCategory(id: ScenarioCategory): ScenarioCategoryDef {
  const c = SCENARIO_CATEGORIES.find((x) => x.id === id);
  if (!c) throw new Error(`Unknown category: ${id}`);
  return c;
}

export function defaultParams(id: ScenarioCategory): Record<string, number> {
  return Object.fromEntries(getCategory(id).params.map((p) => [p.key, p.default]));
}

export const EXAMPLE_QUESTIONS: { question: string; category: ScenarioCategory }[] = [
  { question: "Егер осы ауданда жаңа жол салсақ, көлік қозғалысына қалай әсер етеді?", category: "new_road" },
  { question: "Қай ауданда су тұтыну деңгейін төмендетуге мүмкіндік бар?", category: "water_upgrade" },
  { question: "Энергия шығынын қалай азайтуға болады?", category: "energy_saving" },
  { question: "Қала инфрақұрылымын қай бағытта дамыту керек?", category: "public_transport" },
  { question: "Жаңа тұрғын аудан салынса, қандай инфрақұрылым қажет болады?", category: "new_housing" },
];
