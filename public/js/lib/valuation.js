// C. Valutazione economica: ogni esemplare simile viene riportato alle condizioni dell'auto in esame
// (km, stato, originalità, proprietari, tipo di prezzo) e poi si calcola una mediana pesata.
import { rng, round100 } from './util.js';

const ORIG = { originale: 1, parziale: 0, modificata: -1, non_so: 0 };
const COEF = { km: -.18, cond: .11, orig: .07, owners: -.025 };
const COUNTRIES = ['Italia', 'Italia', 'Italia', 'Germania', 'Germania', 'Francia', 'Austria', 'Paesi Bassi'];
const factor = (c, v) => COEF.km * Math.log(Math.max(c.km, 1000) / v.refKm) + COEF.cond * ((c.cond || 3) - 3) + COEF.orig * (ORIG[c.orig] ?? 0) + COEF.owners * ((c.owners || 2) - 2);

// Mercato dimostrativo, sempre uguale per la stessa versione.
export function demoComparables(v) {
  const r = rng(v.id), out = [];
  for (let i = 0; i < 18; i++) {
    const c = { km: Math.round(v.refKm * (.45 + r() * 1.2) / 1000) * 1000, cond: 2 + Math.floor(r() * 4), orig: r() < .6 ? 'originale' : r() < .6 ? 'parziale' : 'modificata',
      owners: 1 + Math.floor(r() * 4), country: COUNTRIES[Math.floor(r() * COUNTRIES.length)], year: v.years[0] + Math.floor(r() * (v.years[1] - v.years[0] + 1)), kind: i % 5 < 2 ? 'venduto' : 'richiesto', demo: true };
    c.price = round100(v.base * Math.exp(factor(c, v) + (r() - .5) * .2) * (c.kind === 'richiesto' ? 1.08 : 1));
    out.push(c);
  }
  return out;
}

function wq(items, q) {
  const s = [...items].sort((a, b) => a.adj - b.adj), tot = s.reduce((t, x) => t + x.w, 0);
  let acc = 0;
  for (const x of s) { acc += x.w; if (acc >= tot * q) return x.adj; }
  return s.at(-1).adj;
}

export function valuation(car, version, extra = []) {
  if (!version) return null;
  const subject = factor(car, version);
  const comps = [...demoComparables(version), ...extra].map(c => {
    const k = c.kind === 'richiesto' ? .925 : 1; // sconto medio tra prezzo richiesto e vendita
    const dist = Math.abs(Math.log(Math.max(c.km, 1000) / Math.max(car.km, 1000))) + Math.abs((c.cond || 3) - (car.cond || 3)) * .35 + ((ORIG[c.orig] ?? 0) !== (ORIG[car.orig] ?? 0) ? .4 : 0) + (c.country !== car.country ? .25 : 0) + Math.abs((c.owners || 2) - (car.owners || 2)) * .08;
    return { ...c, adj: c.price * k * Math.exp(subject - factor(c, version)), w: Math.exp(-dist) * (c.kind === 'venduto' ? 1.6 : 1), sim: Math.round(100 * Math.exp(-dist * .6)) };
  }).sort((a, b) => b.sim - a.sim);
  const value = round100(wq(comps, .5)), low = round100(wq(comps, .15)), high = round100(wq(comps, .85));
  const mean = k => { const x = comps.filter(c => c.kind === k); return x.length ? round100(x.reduce((s, c) => s + c.price, 0) / x.length) : 0; };
  const diff = car.price ? Math.round((car.price / value - 1) * 100) : null;
  const verdict = diff === null ? null : car.price < low ? ['Sotto la fascia stimata', 'warn', 'Un prezzo basso può essere un affare o segnalare un problema: chiedi il perché.']
    : car.price > high ? ['Sopra la fascia stimata', 'bad', 'Chiedi che cosa giustifica la differenza: documenti, restauri, dotazioni rare.']
    : ['Nella fascia stimata', 'ok', 'Il prezzo richiesto è in linea con gli esemplari simili.'];
  const annual = version.own.bollo + version.own.assicurazione + version.own.manutenzione;
  return { value, low, high, comps, asked: mean('richiesto'), sold: mean('venduto'), nSold: comps.filter(c => c.kind === 'venduto').length, diff, verdict, own: { ...version.own, annual } };
}
