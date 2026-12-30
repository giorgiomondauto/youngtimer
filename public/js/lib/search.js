// A. Ricerca: trasforma una frase in filtri, poi filtra e ordina il catalogo.
import { VERSIONS, versionById, versionName } from '../data/versions.js';
import { norm, YEAR, ageClass, num } from './util.js';

const BRANDS = [...new Set(VERSIONS.map(v => v.brand))];
const BRAND_ALIAS = { mercedes: 'Mercedes-Benz', vw: 'Volkswagen', wolkswagen: 'Volkswagen', volkswagen: 'Volkswagen', citroen: 'Citroën', alfa: 'Alfa Romeo', maggiolino: 'Volkswagen' };
// Espressioni che identificano una versione precisa o un modello.
const MODEL_RE = [
  [/\b325 ?i?\b/, ['bmw-325i-e46']], [/\be46\b/, ['bmw-325i-e46']], [/\b118 ?i?\b/, ['bmw-118i-e87']], [/\b130 ?i\b|\bbmw 130\b/, ['bmw-130i-e87']],
  [/\be87\b|\bserie 1\b/, ['bmw-118i-e87', 'bmw-130i-e87']], [/\bserie 3\b/, ['bmw-325i-e46']],
  [/\b(695|tributo ferrari)\b/, ['abarth-695-tf']], [/\bcinquecento\b|\bfiat 500\b|\b500 ?l\b|(?<![\d.])\b500\b(?! ?(euro|€|km|mila|\.|cc))/, ['fiat-500-l']],
  [/\badam\b/, ['opel-adam-s']], [/\br ?32\b/, ['vw-golf-r32-mk4']], [/\bgolf gti\b|\bgolf (mk)?2\b|\bmk ?2\b/, ['vw-golf-gti-mk2']], [/\bgolf\b/, ['vw-golf-gti-mk2', 'vw-golf-r32-mk4']],
  [/\b147\b/, ['alfa-147-gta']], [/\balfa( romeo)? 75\b|\b75 twin\b/, ['alfa-75-ts']], [/\bduetto\b|\balfa( romeo)? spider\b/, ['alfa-spider-s4']],
  [/\bdelta\b|\bintegrale hf\b|\bhf integrale\b/, ['lancia-delta-16v']], [/\bmx ?-?5\b|\bmiata\b/, ['mazda-mx5-na']], [/\b944\b/, ['porsche-944']],
  [/\b190 ?e?\b(?! ?(cv|cavalli|mila))/, ['mercedes-190e-23-16']], [/\b205\b/, ['peugeot-205-gti-19']], [/\bfiat coupe\b/, ['fiat-coupe-20vt']], [/\b2 ?cv6?\b/, ['citroen-2cv6']],
  [/\bpanda\b/, ['fiat-panda-100hp']], [/\bclio\b|\bwilliams\b/, ['renault-clio-williams']], [/\bmini\b(?! ?(mo|ma))/, ['rover-mini-cooper']], [/\bfulvia\b/, ['lancia-fulvia-coupe']]
];
const COUNTRY_RE = [[/\bitalia\b|\bitalian[aoe] (vendit|targ)/, 'Italia'], [/\bgermania\b|\btedesc[oa] targ/, 'Germania'], [/\bfrancia\b/, 'Francia']];
const COLORS = ['rosso', 'blu', 'verde', 'giallo', 'nero', 'bianco', 'grigio', 'arancio'];
export const OPTIONS = ['Sedili in pelle', 'Tetto apribile', 'Climatizzatore', 'Fari allo xenon', 'Sedili sportivi', 'Cerchi in lega', 'Servosterzo', 'Alzacristalli elettrici', 'Impianto audio premium', 'Sedili riscaldati', 'Sensori di parcheggio', 'Tetto a contrasto'];
const OPT_RE = [[/\bpelle\b/, 'Sedili in pelle'], [/tett(o|uccio) apribile/, 'Tetto apribile'], [/\bclima(tizzat\w+)?\b|aria condizionata/, 'Climatizzatore'], [/xenon/, 'Fari allo xenon'], [/sedili sportivi/, 'Sedili sportivi'], [/cerchi in lega/, 'Cerchi in lega'], [/servosterzo/, 'Servosterzo']];
const CYL = { due: 2, quattro: 4, cinque: 5, sei: 6, otto: 8 };
export const BODY_GROUPS = { Cabrio: ['spider'], 'Coupé': ['coupe', 'coupe60'], Berlina: ['sedan', 'sedan80', 'bubble'], Compatta: ['hatch', 'hatchM'], Utilitaria: ['city', 'cityM', 'bubble'] };

// "15.000", "15 mila", "15k", "15000" diventano 15000
const N = String.raw`(\d{1,3}(?:[. ]\d{3})+|\d+(?:,\d+)?) ?(mila|k\b)?`;
const val = (a, b) => { const n = /,/.test(a) ? parseFloat(a.replace(',', '.')) : +a.replace(/[. ]/g, ''); return b ? n * 1000 : n; };

export function parseQuery(text) {
  let t = ' ' + norm(text) + ' ';
  const f = {};
  const eat = (re, fn) => { const m = t.match(re); if (m && fn(m) !== false) { t = t.slice(0, m.index) + ' ; ' + t.slice(m.index + m[0].length); return true; } };

  // Chilometri: vanno letti prima dei prezzi, perché l'unità li distingue.
  eat(new RegExp(String.raw`(?:(?:con |a )?(?:meno|non piu) di|sotto (?:i|gli)?|max(?:imo|\.)?|massimo|entro (?:i|gli)?|fino a|al massimo) ?${N} ?(?:km|chilometri)`), m => { f.kmMax = val(m[1], m[2]); });
  if (!f.kmMax) eat(new RegExp(String.raw`${N} ?(?:km|chilometri)(?: max| massimo| al massimo)?`), m => { f.kmMax = val(m[1], m[2]); });
  if (!f.kmMax) eat(/\bpoch[ie] (?:km|chilometri)\b|\bpoco usata\b/, () => { f.kmMax = 90000; });
  // Potenza e cilindri
  eat(/(?:almeno|oltre|piu di|minimo|sopra i) (\d{2,3}) ?(?:cv|cavalli)/, m => { f.cvMin = +m[1]; });
  if (!f.cvMin) eat(/\b(\d{2,3}) (?:cv|cavalli)\b/, m => { f.cvMin = +m[1]; });
  eat(/\b(due|quattro|cinque|sei|otto|[24568]) cilindri\b/, m => { f.cyl = CYL[m[1]] || +m[1]; });
  if (!f.cyl) eat(/\bv6\b/, () => { f.cyl = 6; });
  // Anni
  eat(/\b(?:tra|fra|dal) (?:il |l')?((?:19|20)\d\d) (?:e|al|a) (?:il |l')?((?:19|20)\d\d)\b/, m => { f.yearMin = +m[1]; f.yearMax = +m[2]; })
  || eat(/(?:primi )?anni ?'?((?:19|20)?\d0)(?: ?(?:e|-|o) ?'?((?:19|20)?\d0))?\b/, m => { const y = s => s.length === 4 ? +s : (+s < 30 ? 2000 : 1900) + +s; f.yearMin = y(m[1]); f.yearMax = y(m[2] || m[1]) + 9; })
  || eat(/anni (sessanta|settanta|ottanta|novanta|duemila)/, m => { f.yearMin = { sessanta: 1960, settanta: 1970, ottanta: 1980, novanta: 1990, duemila: 2000 }[m[1]]; f.yearMax = f.yearMin + 9; });
  eat(/(?:dopo il|dal|successiv\w+ al|a partire dal|post) ?((?:19|20)\d\d)\b/, m => { f.yearMin = +m[1]; });
  eat(/(?:prima del|fino al|entro il|ante|precedent\w+ al) ?((?:19|20)\d\d)\b/, m => { f.yearMax = +m[1]; });
  if (!f.yearMin && !f.yearMax) eat(/\b(?:del |anno )((?:19|20)\d\d)\b/, m => { f.yearMin = f.yearMax = +m[1]; });
  if (!f.yearMin && !f.yearMax) eat(/\b(?:un |almeno )?(vent'?anni)\b/, () => { f.yearMax = YEAR - 20; });
  // Modelli: prima dei prezzi, così "500" e "190" non diventano euro
  for (const [re, ids] of MODEL_RE) if (eat(re, () => { f.versions = [...new Set([...(f.versions || []), ...ids])]; })) { if (ids.length === 1) for (const b of BRANDS) if (versionById[ids[0]].brand === b) t = t.replace(norm(b), ' '); }
  // Prezzo
  const E = String.raw`(?: ?(?:euro|eur|€))`;
  eat(new RegExp(String.raw`(?:tra|fra|da) (?:i |gli )?${N}${E}? (?:e|ai?) (?:i |gli )?${N}${E}?`), m => { let a = val(m[1], m[2]), b = val(m[3], m[4]); if (m[4] && !m[2] && a < 1000) a *= 1000; if (b < 1000) return false; f.priceMin = a; f.priceMax = b; })
  || eat(new RegExp(String.raw`(?:sotto (?:i|gli|ai)?|meno di|max(?:imo|\.)?|massimo|entro (?:i|gli)?|fino a|al massimo|budget(?: di| max| massimo)?(?: circa)?|spendere(?: al massimo| fino a| massimo)?|non piu di|non oltre (?:i|gli)?) ?${N}${E}?`), m => { const v = val(m[1], m[2]); if (v < 1000) return false; f.priceMax = v; })
  || eat(new RegExp(String.raw`${N}${E}`), m => { const v = val(m[1], m[2]); if (v < 1000) return false; f.priceMax = v; });
  eat(new RegExp(String.raw`(?:sopra (?:i|gli)?|almeno|oltre (?:i|gli)?|piu di) ?${N}${E}`), m => { f.priceMin = val(m[1], m[2]); });
  // Cambio, alimentazione, trazione
  eat(/cambio (manuale|automatico)|\b(manuale|automatic[oa])\b/, m => { f.gearbox = /auto/.test(m[0]) ? 'Automatico' : 'Manuale'; });
  eat(/\b(?:a )?(benzina|diesel|gasolio|gpl|elettrica)\b/, m => { f.fuel = { benzina: 'Benzina', gpl: 'GPL', elettrica: 'Elettrica' }[m[1]] || 'Diesel'; });
  eat(/trazione (posteriore|anteriore|integrale)|\b(4x4|quattro ruote motrici|awd|rwd)\b/, m => { f.drive = m[1] ? m[1][0].toUpperCase() + m[1].slice(1) : m[2] === 'rwd' ? 'Posteriore' : 'Integrale'; });
  // Carrozzeria
  eat(/\b(cabrio\w*|spider|scopert[ae]|decappottabil[ei]|roadster)\b/, () => { f.body = 'Cabrio'; })
  || eat(/\bcoupe\b/, () => { f.body = 'Coupé'; }) || eat(/\bberlin[ae]\b/, () => { f.body = 'Berlina'; })
  || eat(/\b(compatt[ae]|hatchback|hot hatch)\b/, () => { f.body = 'Compatta'; }) || eat(/\b(utilitari[ae]|citycar|da citta|piccol[ae])\b/, () => { f.body = 'Utilitaria'; });
  // Marca, paese, città
  for (const [a, b] of [...BRANDS.map(b => [norm(b), b]), ...Object.entries(BRAND_ALIAS)]) eat(new RegExp(`\\b${a}\\b`), () => { if (!f.versions?.some(id => versionById[id].brand === b)) f.brands = [...new Set([...(f.brands || []), b])]; });
  for (const [re, c] of COUNTRY_RE) eat(re, () => { f.country = c; });
  for (const c of COLORS) eat(new RegExp(`\\b${c.slice(0, -1)}[aoiehu]+\\b`), () => { f.color = c; });
  // Stato, documenti, proprietari
  eat(/unic[oa] propriet\w+|un solo propriet\w+/, () => { f.ownersMax = 1; }) || eat(/(?:max|massimo|al massimo) (?:due|2) propriet\w+/, () => { f.ownersMax = 2; });
  eat(/(?:tutt[ao] |completamente |rigorosamente |perfettamente )?original[ei]\b|mai (?:modificat|elaborat)[ao]|di serie\b/, () => { f.orig = 'originale'; });
  eat(/(?:manutenzione |interventi |tagliandi |storico |lavori )*(?:ben )?(?:documentat[aoie]|dimostrabil[ei]|certificat[aoie])|con (?:le )?fatture|storico completo/, () => { f.documented = true; });
  eat(/\b(asi|crs|targa oro)\b/, m => { f.cert = m[1] === 'targa oro' ? 'Targa oro ASI' : m[1].toUpperCase(); });
  for (const [re, o] of OPT_RE) eat(re, () => { f.options = [...(f.options || []), o]; });
  // Classe e obiettivo
  eat(/\byoungtimer\b/, () => { f.age = 'Youngtimer'; }) || eat(/\b(?:auto |macchina )?d'epoca\b|\bauto storic[ah]e?\b|\bstoric[ah]e?\b/, () => { f.age = "D'epoca"; });
  eat(/\binvestiment\w*|rivalut\w+|potenziale|salira|tenga (?:il )?(?:valore|prezzo)/, () => { f.sort = 'potenziale'; }) || eat(/economic[ah]e?|costi? bass[oi]|spendere poco/, () => { f.sort = 'prezzo'; });
  return f;
}

export function describeFilters(f) {
  const c = [], add = (k, l) => c.push({ key: k, label: l });
  f.versions?.forEach(id => versionById[id] && add('versions:' + id, versionName(versionById[id])));
  f.brands?.forEach(b => add('brands:' + b, b));
  if (f.model) add('model', f.model);
  if (f.age) add('age', f.age);
  if (f.body) add('body', f.body);
  if (f.gen) add('gen', `Generazione ${f.gen}`);
  if (f.yearMin && f.yearMax) add('yearMin,yearMax', f.yearMin === f.yearMax ? `Anno ${f.yearMin}` : `${f.yearMin}–${f.yearMax}`);
  else if (f.yearMin) add('yearMin', `Dal ${f.yearMin}`); else if (f.yearMax) add('yearMax', `Fino al ${f.yearMax}`);
  if (f.priceMin) add('priceMin', `Da ${num(f.priceMin)} €`);
  if (f.priceMax) add('priceMax', `Fino a ${num(f.priceMax)} €`);
  if (f.kmMax) add('kmMax', `Fino a ${num(f.kmMax)} km`);
  if (f.fuel) add('fuel', f.fuel);
  if (f.cyl) add('cyl', `${f.cyl} cilindri`);
  if (f.cvMin) add('cvMin', `Almeno ${f.cvMin} CV`);
  if (f.gearbox) add('gearbox', `Cambio ${f.gearbox.toLowerCase()}`);
  if (f.drive) add('drive', `Trazione ${f.drive.toLowerCase()}`);
  if (f.trim) add('trim', `Allestimento ${f.trim}`);
  if (f.country) add('country', f.country);
  if (f.color) add('color', f.color[0].toUpperCase() + f.color.slice(1));
  if (f.orig) add('orig', { originale: 'Originale', parziale: 'Parzialmente originale', modificata: 'Modificata' }[f.orig]);
  if (f.ownersMax) add('ownersMax', f.ownersMax === 1 ? 'Unico proprietario' : `Max ${f.ownersMax} proprietari`);
  if (f.documented) add('documented', 'Manutenzione documentata');
  if (f.cert) add('cert', `Certificazione ${f.cert}`);
  f.options?.forEach(o => add('options:' + o, o));
  return c;
}
export function removeFilter(f, key) {
  const n = structuredClone(f);
  if (key.includes(':')) { const [k, v] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)]; n[k] = n[k].filter(x => x !== v); if (!n[k].length) delete n[k]; }
  else key.split(',').forEach(k => delete n[k]);
  return n;
}

// Dati tecnici dell'annuncio: dalla scheda versione, oppure inseriti a mano dal venditore.
export function specs(car) {
  const v = versionById[car.versionId];
  if (v) return { ...v, title: versionName(v), gearbox: car.gearbox || v.gearbox };
  const c = car.custom || {};
  return { brand: c.brand || '', model: c.model || '', name: c.name || '', gen: c.gen || '', body: c.body || '', art: c.art || 'sedan', drive: c.drive || '', gearbox: car.gearbox || '', engine: { cc: +c.cc || 0, cyl: +c.cyl || 0, cv: +c.cv || 0, fuel: c.fuel || '' }, title: [c.brand, c.model, c.name].filter(Boolean).join(' ') };
}
const documentedCount = c => Object.values(c.interventi || {}).filter(x => x === 'documentato').length;

const TESTS = {
  versions: (c, s, x) => x.includes(c.versionId), brands: (c, s, x) => x.includes(s.brand), model: (c, s, x) => s.model === x,
  age: (c, s, x) => ageClass(c.year) === x, body: (c, s, x) => (BODY_GROUPS[x] || []).includes(s.art), gen: (c, s, x) => s.gen === x,
  yearMin: (c, s, x) => c.year >= x, yearMax: (c, s, x) => c.year <= x, priceMin: (c, s, x) => c.price >= x, priceMax: (c, s, x) => c.price <= x,
  kmMax: (c, s, x) => c.km <= x, fuel: (c, s, x) => s.engine.fuel === x, cyl: (c, s, x) => s.engine.cyl === x, cvMin: (c, s, x) => s.engine.cv >= x,
  gearbox: (c, s, x) => s.gearbox === x, drive: (c, s, x) => s.drive === x, trim: (c, s, x) => c.trim === x, country: (c, s, x) => c.country === x,
  color: (c, s, x) => norm(c.color).includes(x) || (x === 'grigio' && /argento/i.test(c.color)), orig: (c, s, x) => c.orig === x, ownersMax: (c, s, x) => c.owners <= x,
  documented: c => documentedCount(c) >= 2 && (c.documenti || []).includes('Fatture'), cert: (c, s, x) => (c.certificazioni || []).includes(x),
  options: (c, s, x) => x.every(o => (c.options || []).includes(o))
};
const SORTS = { potenziale: null, prezzo: (a, b) => a.price - b.price, prezzoDesc: (a, b) => b.price - a.price, km: (a, b) => a.km - b.km, anno: (a, b) => a.year - b.year };

// Restituisce le corrispondenze esatte e, se sono poche, quelle a cui manca un solo criterio.
export function runSearch(cars, f, scoreOf = () => 0) {
  const keys = Object.keys(f).filter(k => TESTS[k] && f[k] !== undefined && f[k] !== '');
  const exact = [], near = [];
  for (const c of cars) {
    const s = specs(c), miss = keys.filter(k => !TESTS[k](c, s, f[k]));
    if (!miss.length) exact.push(c); else if (miss.length === 1 && keys.length > 1) near.push({ car: c, miss: miss[0] });
  }
  const cmp = f.sort === 'potenziale' ? (a, b) => scoreOf(b) - scoreOf(a) : SORTS[f.sort] || (() => 0);
  exact.sort(cmp);
  return { exact, near: exact.length < 3 ? near.slice(0, 6) : [] };
}
export const MISS_LABEL = { priceMax: 'supera il prezzo', priceMin: 'costa meno del minimo', kmMax: 'ha più chilometri', yearMin: 'è più vecchia', yearMax: 'è più recente', documented: 'documenti incompleti', orig: 'originalità diversa', country: 'è in un altro Paese', ownersMax: 'ha avuto più proprietari', color: 'è di un altro colore', body: 'ha un’altra carrozzeria', cyl: 'ha un altro motore', cvMin: 'ha meno cavalli', options: 'manca un optional', cert: 'manca la certificazione', age: 'è di un’altra epoca', drive: 'ha un’altra trazione', fuel: 'ha un’altra alimentazione', gearbox: 'ha un altro cambio', versions: 'è un altro modello', brands: 'è di un’altra marca', trim: 'altro allestimento', gen: 'altra generazione', model: 'altro modello' };
export const NEAR_KEYS = new Set(Object.keys(MISS_LABEL));
export { TESTS };
