import { getCategory } from "@/data/scenarios";
import { zoneSnapshot, type ZoneSnapshot } from "@/lib/city";
import { clamp, round } from "@/lib/random";
import { formatNumber } from "@/lib/format";
import type { ImpactMetric, ScenarioRequest, ScenarioResult } from "./schema";

/**
 * Baseline metrics used for before/after comparison. The same four
 * metrics are used by both Gemini and the local simulation so results
 * are always comparable.
 */
export interface Baseline {
  traffic: { metric: string; unit: string; value: number };
  water: { metric: string; unit: string; value: number };
  energy: { metric: string; unit: string; value: number };
  infrastructure: { metric: string; unit: string; value: number };
}

export function baselineFor(s: ZoneSnapshot): Baseline {
  return {
    traffic: { metric: "Кептеліс индексі", unit: "/100", value: s.transport.congestionIndex },
    water: { metric: "Су тұтыну", unit: "м³/тәул.", value: s.water.dailyM3 },
    energy: { metric: "Энергия тұтыну", unit: "МВт·сағ/тәул.", value: s.energy.dailyMWh },
    infrastructure: { metric: "Инфрақұрылым индексі", unit: "/100", value: s.infrastructure.conditionIndex },
  };
}

function pct(before: number, after: number): number {
  if (before === 0) return 0;
  return round(((after - before) / before) * 100, 1);
}

function metric(b: Baseline[keyof Baseline], after: number, comment: string, digits = 0): ImpactMetric {
  const a = round(after, digits);
  return { metric: b.metric, unit: b.unit, before: b.value, after: a, changePct: pct(b.value, a), comment };
}

/**
 * Normalises any result (Gemini or local) against the true baseline:
 * "before" always equals the demo baseline, "after" is clamped to a
 * plausible range and changePct is recomputed server-side.
 */
export function normalizeResult(r: ScenarioResult, base: Baseline): ScenarioResult {
  const fix = (m: ImpactMetric, b: Baseline[keyof Baseline], isIndex: boolean, digits: number): ImpactMetric => {
    let after = clamp(m.after, b.value * 0.4, b.value * 1.8);
    if (isIndex) after = clamp(after, 0, 100);
    after = round(after, digits);
    return { ...m, metric: b.metric, unit: b.unit, before: b.value, after, changePct: pct(b.value, after) };
  };
  return {
    ...r,
    estimatedImpact: { ...r.estimatedImpact, score: Math.round(clamp(r.estimatedImpact.score, -100, 100)) },
    trafficImpact: fix(r.trafficImpact, base.traffic, true, 0),
    waterImpact: fix(r.waterImpact, base.water, false, 0),
    energyImpact: fix(r.energyImpact, base.energy, false, 1),
    infrastructureImpact: fix(r.infrastructureImpact, base.infrastructure, true, 0),
  };
}

function scoreFrom(t: ImpactMetric, w: ImpactMetric, e: ImpactMetric, i: ImpactMetric, growthScenario = false): number {
  // Lower congestion, water and energy are improvements; a higher infrastructure index is an improvement.
  // In growth scenarios (new housing) extra utility demand is expected, so it weighs less.
  const utilityWeight = growthScenario ? 0.25 : 1;
  const s = -t.changePct * 1.2 - (w.changePct + e.changePct) * utilityWeight + i.changePct * 1.5;
  return Math.round(clamp(growthScenario ? s : s * 2, -100, 100));
}

function direction(score: number): "positive" | "mixed" | "negative" {
  if (score >= 15) return "positive";
  if (score <= -15) return "negative";
  return "mixed";
}

const COMMON_LIMITATIONS = [
  "Нәтиже модельдік бағалауларға және жеңілдетілген формулаларға негізделген.",
  "Бағалау ғылыми тұрғыда расталған болжам емес; нақты шешім үшін инженерлік зерттеу қажет.",
];

/** Deterministic local simulation. Used when Gemini is not configured or unavailable. */
export function simulateLocally(req: ScenarioRequest): ScenarioResult {
  const s = zoneSnapshot(req.zoneId);
  const base = baselineFor(s);
  const p = req.parameters;
  const cat = getCategory(req.category);
  const I = p.investmentBn ?? 0;
  const H = p.horizonYears ?? 2;
  const timeframe = `${H} жыл ішінде (шартты)`;
  const costNote = `${formatNumber(I)} млрд ₸ инвестиция (сценарий параметрі)`;

  let t: ImpactMetric, w: ImpactMetric, e: ImpactMetric, i: ImpactMetric;
  let summary = "";
  let recommendations: string[] = [];
  let assumptions: string[] = [];
  let growthScenario = false;

  switch (req.category) {
    case "new_road": {
      const km = p.roadKm, lanes = p.lanes;
      const capacityGainPct = (km * lanes * 0.9 * 60) / Math.max(30, s.transport.peakIntensity / 50);
      const congestionFactor = s.transport.congestionIndex / 70;
      const reduction = clamp(capacityGainPct * 0.55 * congestionFactor, 3, 32); // induced demand dampens the effect
      t = metric(base.traffic, base.traffic.value * (1 - reduction / 100), `Өткізу қабілеті артады; индукцияланған сұраныс ескеріліп, кептеліс шамамен ${round(reduction, 0)}%-ға төмендейді.`);
      w = metric(base.water, base.water.value * 1.002, "Жол құрылысы су тұтынуға айтарлықтай әсер етпейді (жасыл белдеуді суару ескерілді).");
      e = metric(base.energy, base.energy.value + km * 0.28, `Жаңа ${km} км жолдың көше жарығы мен бағдаршамдары қосымша энергия тұтынады.`, 1);
      i = metric(base.infrastructure, base.infrastructure.value + clamp(I * 0.3 + km * 0.35, 1, 14), "Жол желісінің тығыздығы мен байланыстылығы жақсарады.");
      summary = `${s.name} аймағында ${km} км, ${lanes} жолақты жаңа жол салу сценарийі шыңдық сағаттардағы кептелісті азайтады, бірақ уақыт өте келе жаңа көлік ағынын тартуы мүмкін.`;
      recommendations = [
        "Жолмен бірге бағдаршамдарды бейімделгіш басқару жүйесін енгізу.",
        "Қоғамдық көлік аялдамалары мен велосипед жолағын жобаға қосу.",
        "Құрылыс кезеңінде уақытша айналма бағыттарды алдын ала жоспарлау.",
        "LED көше жарығын пайдаланып, қосымша энергия жүктемесін азайту.",
      ];
      assumptions = [
        `Бір жолақтың өткізу қабілеті ~900 көлік/сағ деп алынды.`,
        "Индукцияланған сұраныс әсері шамамен 45% деп бағаланды.",
        `Жаңа жолдың 1 км жарықтандыруы ~0,28 МВт·сағ/тәул. тұтынады.`,
      ];
      break;
    }
    case "water_upgrade": {
      const pipes = p.pipeReplacementPct / 100, meters = p.smartMetersPct / 100;
      const lossCut = (s.water.lossPct / 100) * pipes * 0.65;
      const demandCut = meters * 0.07;
      const after = base.water.value * (1 - lossCut - demandCut);
      const saved = base.water.value - after;
      t = metric(base.traffic, base.traffic.value * 1.0, "Ұзақ мерзімде көлікке әсері жоқ; жұмыс кезеңінде уақытша шектеулер болуы мүмкін.");
      w = metric(base.water, after, `Шығын мен артық тұтыну азаяды: тәулігіне ~${formatNumber(saved)} м³ үнемделеді.`);
      e = metric(base.energy, base.energy.value - saved * 0.0006, "Сорғыларға жұмсалатын электр энергиясы азаяды (~0,6 кВт·сағ/м³).", 1);
      i = metric(base.infrastructure, base.infrastructure.value + clamp(p.pipeReplacementPct * 0.12 + I * 0.15, 1, 15), "Су желісінің тозу деңгейі төмендейді.");
      summary = `${s.name} аймағында құбырлардың ${p.pipeReplacementPct}%-ын ауыстыру және ${p.smartMetersPct}% ақылды есептегіш орнату су шығынын азайтып, тәулігіне ~${formatNumber(saved)} м³ су үнемдеуге мүмкіндік береді.`;
      recommendations = [
        "Алдымен шығыны жоғары учаскелерде акустикалық ақау іздеу жүргізу.",
        "Ақылды есептегіш деректерін SCADA жүйесімен біріктіру.",
        "Қысымды аймақтарға бөліп басқару (DMA) тәсілін енгізу.",
        "Тұрғындарға тұтынуды бақылау қосымшасын ұсыну.",
      ];
      assumptions = [
        `Қазіргі шығын деңгейі ${s.water.lossPct}% (бағалау).`,
        "Құбырды ауыстыру сол учаскедегі шығынның ~65%-ын жояды.",
        "Ақылды есептегіштер тұтынуды шамамен 7%-ға азайтады.",
      ];
      break;
    }
    case "energy_saving": {
      const ledGain = Math.max(0, p.ledPct - s.energy.ledSharePct) / 100;
      const ledSave = base.energy.value * 0.04 * 0.5 * ledGain;
      const retrofitSave = base.energy.value * 0.35 * (p.retrofitPct / 100) * 0.25;
      const solar = p.solarMw * 4.5; // ~4.5 MWh per MW per day in a sunny climate
      const after = Math.max(base.energy.value * 0.4, base.energy.value - ledSave - retrofitSave - solar);
      t = metric(base.traffic, base.traffic.value, "Көлік қозғалысына тікелей әсер етпейді.");
      w = metric(base.water, base.water.value * (p.solarMw > 0 ? 1.001 : 1), "Күн панельдерін тазалау үшін аз мөлшерде су қажет.");
      e = metric(base.energy, after, `Желіден тұтыну азаяды: LED ~${round(ledSave, 1)}, оқшаулау ~${round(retrofitSave, 1)}, күн станциясы ~${round(solar, 1)} МВт·сағ/тәул.`, 1);
      i = metric(base.infrastructure, base.infrastructure.value + clamp(I * 0.4 + p.retrofitPct * 0.08, 1, 12), "Ғимараттар мен жарықтандыру желісі жаңарады.");
      summary = `${s.name} аймағында энергия үнемдеу шаралары желіден тұтынуды ~${formatNumber(base.energy.value - after, 1)} МВт·сағ/тәул.-ге азайтуы мүмкін. Ең үлкен үлес — ${solar >= retrofitSave && solar >= ledSave ? "күн электр станциясы" : retrofitSave >= ledSave ? "ғимараттарды жылу оқшаулау" : "LED жарықтандыру"}.`;
      recommendations = [
        "Көше жарығын LED-ке ауыстырып, түнгі уақытта жарықты автоматты реттеу.",
        "Бюджеттік ғимараттарда энергия аудитін жүргізу.",
        "Күн станциясын ірі тұтынушыларға жақын орналастыру.",
        "Шыңдық жүктемені азайту үшін ақылды есептеу жүйесін енгізу.",
      ];
      assumptions = [
        "Көше жарығы аймақ тұтынуының ~4%-ын құрайды.",
        "Ғимараттар тұтынудың ~35%-ын құрайды, оқшаулау 25% үнемдейді.",
        "1 МВт күн станциясы тәулігіне орта есеппен ~4,5 МВт·сағ өндіреді.",
      ];
      break;
    }
    case "new_housing": {
      const n = p.newResidentsK;
      const perCapitaWater = base.water.value / (s.populationK * 1000);
      const perCapitaEnergy = base.energy.value / (s.populationK * 1000);
      const social = p.socialPct / 100;
      const trafficGrowth = (n / s.populationK) * 45 * (1 - social * 0.35);
      growthScenario = true;
      t = metric(base.traffic, base.traffic.value * (1 + trafficGrowth / 100), `${n} мың жаңа тұрғын қосымша сапарлар тудырады; жергілікті әлеуметтік нысандар оны ішінара азайтады.`);
      w = metric(base.water, base.water.value + n * 1000 * perCapitaWater * 0.9, "Жаңа үйлер су үнемдейтін жабдықпен салынады деп есептелді.");
      e = metric(base.energy, base.energy.value + n * 1000 * perCapitaEnergy * 0.85, "Жаңа ғимараттар энергия тиімділігі жоғары класта деп алынды.", 1);
      const infraDelta = social >= 0.6 ? clamp(I * 0.15, 1, 10) : -clamp((1 - social) * 12, 1, 12);
      i = metric(base.infrastructure, base.infrastructure.value + infraDelta, social >= 0.6 ? "Әлеуметтік нысандармен жеткілікті қамту инфрақұрылым индексін көтереді." : "Әлеуметтік нысандар жеткіліксіз болса, қолданыстағы инфрақұрылымға жүктеме артады.");
      const pupils = Math.round(n * 1000 * 0.18);
      summary = `${s.name} аймағында ${n} мың тұрғынға арналған жаңа аудан қосымша ~${formatNumber(w.after - w.before)} м³/тәул. су және ~${formatNumber(e.after - e.before, 1)} МВт·сағ/тәул. энергияны қажет етеді. Шамамен ${formatNumber(pupils)} оқушы орны қажет болады.`;
      recommendations = [
        `Шамамен ${Math.max(1, Math.ceil(pupils / 1200))} мектеп (1200 орындық) және ${Math.max(1, Math.ceil(n / 20))} емхана жоспарлау.`,
        "Су және кәріз желілерін тұрғын үй құрылысынан бұрын тарту.",
        "Қосалқы станция қуатын жаңа жүктемеге сай арттыру.",
        "Қоғамдық көлік маршрутын аудан пайдалануға берілгенге дейін ашу.",
      ];
      assumptions = [
        `Бір тұрғынның су тұтынуы аймақтың қазіргі орташа деңгейінің 90%-ы (~${formatNumber(perCapitaWater * 900)} л/тәул.).`,
        "Мектеп жасындағы балалар үлесі ~18%.",
        `Әлеуметтік нысандармен қамту: ${p.socialPct}%.`,
      ];
      break;
    }
    case "public_transport": {
      const shift = clamp(p.newRoutes * 0.8 + p.busFleet * 0.06 + p.busLaneKm * 0.45, 0, 20);
      t = metric(base.traffic, base.traffic.value * (1 - (shift * 1.1) / 100), `Жеке көліктен қоғамдық көлікке ~${round(shift, 0)}% сапар ауысады деп бағаланды.`);
      w = metric(base.water, base.water.value, "Су тұтынуына әсері жоқ.");
      e = metric(base.energy, base.energy.value + p.busLaneKm * 0.05, "Аялдамалар мен бағдаршамдардың жарығы аздап энергия қосады (автобустар газ/дизельмен жүреді деп алынды).", 1);
      i = metric(base.infrastructure, base.infrastructure.value + clamp(I * 0.35 + p.newRoutes * 0.6, 1, 12), "Көлікпен қамту және қолжетімділік жақсарады.");
      summary = `${s.name} аймағында ${p.newRoutes} жаңа маршрут, ${p.busFleet} жаңа автобус және ${p.busLaneKm} км бөлінген жолақ кептелісті азайтып, тұрғындардың қозғалғыштығын арттырады.`;
      recommendations = [
        "Бөлінген жолақты ең жүктелген дәлізден бастау.",
        "Аялдамаларда келу уақытын көрсететін электронды табло орнату.",
        "Электронды төлем мен ауысып отыру тарифін енгізу.",
        "Болашақта электр автобустарға кезең-кезеңімен көшуді қарастыру.",
      ];
      assumptions = [
        "Бір жаңа маршрут сапарлардың ~0,8%-ын қоғамдық көлікке ауыстырады.",
        "1 км бөлінген жолақ автобус жылдамдығын арттырып, ~0,45% ауысу береді.",
        "Ауысу үлесі 20%-дан аспайды деп шектелді.",
      ];
      break;
    }
  }

  const score = scoreFrom(t, w, e, i, growthScenario);
  return {
    scenarioTitle: `${cat.title}: ${s.name}`,
    summary,
    estimatedImpact: { score, direction: direction(score), timeframe, costNote },
    trafficImpact: t,
    waterImpact: w,
    energyImpact: e,
    infrastructureImpact: i,
    recommendations,
    assumptions: [...assumptions, "Бастапқы көрсеткіштер — SYR DIGITAL модельдік бағалаулары."],
    limitations: [...COMMON_LIMITATIONS, "Маусымдық ауытқулар мен аймақтар арасындағы өзара әсер толық ескерілмеген."],
  };
}
