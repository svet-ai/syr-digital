/**
 * Dataset provenance. Everything in /src/data is simulated demonstration data.
 * When a verified source is connected, add it here with source: "verified"
 * and keep it in a separate module so demo and real data never mix.
 */
export const DATASET_META = {
  source: "demo" as const,
  label: "Демо деректер",
  notice:
    "Барлық көрсеткіштер — көрсетуге арналған симуляцияланған деректер. Олар Қызылорда қаласы әкімдігінің немесе коммуналдық қызметтердің ресми өлшемдері емес.",
  zonesNotice:
    "Аймақтар — шартты демонстрациялық аймақтар, ресми әкімшілік шекаралар емес.",
  generatedFor: "SYR DIGITAL MVP",
};

export const CITY = {
  name: "Қызылорда қаласы",
  region: "Қызылорда облысы",
  center: [65.5, 44.85] as [number, number],
  zoom: 12,
  timeZone: "Asia/Qyzylorda",
};
