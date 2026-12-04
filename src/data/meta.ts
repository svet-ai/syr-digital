/**
 * Data provenance.
 * - Map, streets and buildings: OpenStreetMap (real, live vector tiles).
 * - City population: Bureau of National Statistics of Kazakhstan.
 * - Neighbourhood locations: 2GIS address listings.
 * - Per-neighbourhood transport, water, energy and infrastructure indicators:
 *   model estimates — no open per-district data is published for Kyzylorda.
 *   Replace modules in /src/data with verified sources when available.
 */
export const DATASET_META = {
  source: "estimate" as const,
  label: "Модельдік бағалау",
  notice:
    "Карта, көшелер мен ғимараттар — OpenStreetMap нақты деректері; қала халқы — ҰСБ ресми бағалауы. Аудандар бойынша көлік, су және энергия көрсеткіштері ашық дереккөз болмағандықтан модельдік бағалау ретінде есептелген.",
  zonesNotice:
    "Аудан атаулары мен орналасуы нақты (2ГИС мекенжайлары бойынша). Шекаралары шамамен көрсетілген, ресми шекара емес.",
};

export const CITY = {
  name: "Қызылорда қаласы",
  region: "Қызылорда облысы",
  center: [65.5, 44.83] as [number, number],
  zoom: 12,
  timeZone: "Asia/Qyzylorda",
};

/** Official statistics with sources. */
export const CITY_STATS = {
  population: 366_878,
  populationDate: "01.01.2026",
  populationSource: "ҰСБ бағалауы (citypopulation.de арқылы)",
  populationUrl: "https://citypopulation.de/en/kazakhstan/admin/qyzylorda/0901__qyzylorda/",
  census2021: 338_939,
};

export const DATA_SOURCES = [
  { name: "OpenStreetMap", what: "Көшелер, ғимараттар, өзен, жер пайдалану", url: "https://www.openstreetmap.org/copyright" },
  { name: "OpenFreeMap / OpenMapTiles", what: "Векторлық тайлдар және 3D ғимарат биіктігі", url: "https://openfreemap.org" },
  { name: "Қазақстан ҰСБ", what: "Қала халқының саны (2021 санақ, 2026 бағалау)", url: "https://stat.gov.kz/ru/region/kyzylorda/" },
  { name: "2ГИС", what: "Аудандар мен нысандардың орналасуы", url: "https://2gis.kz/kyzylorda" },
];
