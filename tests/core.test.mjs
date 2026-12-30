import test from 'node:test';
import assert from 'node:assert/strict';
import { VERSIONS, versionById, versionName, issuesOf } from '../public/js/data/versions.js';
import { DEMO_LISTINGS } from '../public/js/data/listings.js';
import { parseQuery, runSearch, describeFilters, removeFilter, OPTIONS } from '../public/js/lib/search.js';
import { technicalReport } from '../public/js/lib/analysis.js';
import { valuation } from '../public/js/lib/valuation.js';
import { forecast, demandScore } from '../public/js/lib/forecast.js';
import { readAd } from '../public/js/lib/adreader.js';
const car = id => DEMO_LISTINGS.find(c => c.id === id);
const has = (q, o) => { const f = parseQuery(q); for (const k in o) assert.deepEqual(f[k], o[k], `${q} -> ${k}: ${JSON.stringify(f)}`); };

test('catalogo coerente con le schede', () => {
  for (const c of DEMO_LISTINGS) {
    const v = versionById[c.versionId]; assert.ok(v, c.id);
    assert.ok(c.year >= v.years[0] && c.year <= v.years[1], c.id + ' anno');
    assert.ok(v.trims.includes(c.trim), c.id + ' allestimento');
    assert.deepEqual(Object.keys(c.interventi).sort(), issuesOf(v).map(i => i.id).sort(), c.id);
    c.options.forEach(o => assert.ok(OPTIONS.includes(o), o));
  }
  assert.equal(new Set(DEMO_LISTINGS.map(c => c.id)).size, DEMO_LISTINGS.length);
  console.log(VERSIONS.map(versionName).join(' | '));
});
test('ricerca in linguaggio naturale', () => {
  has("Cerco una cabrio anni '90 a benzina, cambio manuale, sotto i 20.000 €, con meno di 120.000 km e manutenzione documentata", { body: 'Cabrio', yearMin: 1990, yearMax: 1999, fuel: 'Benzina', gearbox: 'Manuale', priceMax: 20000, kmMax: 120000, documented: true });
  has('fiat 500 gialla del 1970 sotto i 10 mila euro', { versions: ['fiat-500-l'], color: 'giallo', yearMin: 1970, yearMax: 1970, priceMax: 10000, brands: undefined });
  has('BMW sei cilindri trazione posteriore con meno di 150.000 km', { brands: ['BMW'], cyl: 6, drive: 'Posteriore', kmMax: 150000, priceMax: undefined });
  has('youngtimer da investimento, budget 15k', { age: 'Youngtimer', sort: 'potenziale', priceMax: 15000 });
  has('Alfa Romeo in Italia originale tra 10.000 e 25.000 euro', { brands: ['Alfa Romeo'], country: 'Italia', orig: 'originale', priceMin: 10000, priceMax: 25000 });
  has('tra il 1985 e il 1995 massimo 20000 euro', { yearMin: 1985, yearMax: 1995, priceMax: 20000 });
  has('golf gti', { versions: ['vw-golf-gti-mk2'] });
  has('bmw 130i unico proprietario con tetto apribile', { versions: ['bmw-130i-e87'], ownersMax: 1, options: ['Tetto apribile'] });
  has('coupé dopo il 1995 con almeno 200 cavalli', { body: 'Coupé', yearMin: 1995, cvMin: 200, priceMax: undefined });
  has('citroen 2cv', { versions: ['citroen-2cv6'], brands: undefined, cvMin: undefined });
  has('mazda mx-5 massimo 12.500 euro', { versions: ['mazda-mx5-na'], priceMax: 12500 });
  has('auto rossa con 500 euro', { versions: undefined });
  has('mercedes 190', { versions: ['mercedes-190e-23-16'], brands: undefined });
  has("auto d'epoca con certificazione ASI", { age: "D'epoca", cert: 'ASI' });
});
test('gli esempi proposti trovano auto', async () => {
  const { EXAMPLES } = await import('../public/js/views/examples.js');
  for (const q of EXAMPLES) { const r = runSearch(DEMO_LISTINGS, parseQuery(q)); console.log(r.exact.length, q, describeFilters(parseQuery(q)).map(x => x.label).join(', ')); assert.ok(r.exact.length, q); }
});
test('filtri rimovibili', () => { const f = parseQuery('bmw tra il 2000 e il 2005'); assert.deepEqual(removeFilter(removeFilter(f, 'yearMin,yearMax'), 'brands:BMW'), {}); });
test('esempio 325i del progetto: controlli e costi', () => {
  const c = car('bmw-325i-2003'), r = technicalReport(c, versionById[c.versionId]);
  assert.deepEqual(r.rows.map(x => x.open), [false, false, true, true, false, true]);
  assert.equal(r.total, 1250);
});
test('esempio 325i del progetto: valore e scenari', () => {
  const c = car('bmw-325i-2003'), v = versionById[c.versionId], val = valuation(c, v), f = forecast(val.value, v);
  assert.equal(f.score, 82); assert.equal(f.confidence, 'Media');
  assert.deepEqual([val.value, f.y3, f.y5], [12000, 14500, 17000]);
});
test('valutazioni plausibili per tutto il catalogo', () => {
  for (const c of DEMO_LISTINGS) { const v = versionById[c.versionId], x = valuation(c, v), d = demandScore(v); console.log(c.id.padEnd(24), c.price, x.value, `[${x.low}-${x.high}]`, x.diff + '%', d.score, d.baseline, x.verdict[1]); assert.ok(x.low <= x.value && x.value <= x.high); }
});
test('versioni con segnali negativi perdono valore', () => { assert.ok(forecast(5000, versionById['bmw-118i-e87']).y5 < 5000); });
test('lettura di un annuncio esterno', () => {
  const a = readAd('BMW 325i E46 del 2003, 145.000 km, 12.500 €. Manutenzione completa. Pompa dell\'acqua sostituita con fattura. Frizione nuova. Sospensioni da rifare. Secondo proprietario.');
  assert.equal(a.versionId, 'bmw-325i-e46'); assert.equal(a.year, 2003); assert.equal(a.km, 145000); assert.equal(a.price, 12500); assert.equal(a.owners, 2);
  assert.equal(a.interventi.pompa, 'documentato'); assert.equal(a.interventi.frizione, 'dichiarato'); assert.equal(a.interventi.sospensioni, 'non_fatto'); assert.ok(a.vague);
});
