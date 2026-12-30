import { esc, eur, km, num, pct, ageClass, imgOk } from '../lib/util.js';
import { VERSIONS, versionById, versionName, issuesOf } from '../data/versions.js';
import { specs, describeFilters, runSearch, MISS_LABEL, OPTIONS, BODY_GROUPS } from '../lib/search.js';
import { demandScore } from '../lib/forecast.js';
import { valuation } from '../lib/valuation.js';
import { activeCars, allCars, carById, store } from '../lib/store.js';
import { aiReady } from '../lib/ai.js';
import { picture, versionPic, carCard, favBtn, reportSections, radarTable, signalBars, gauge } from './parts.js';
import { heroScene } from './art.js';
import { EXAMPLES } from './examples.js';
import { state } from '../state.js';

const opt = (list, cur, any) => (any ? `<option value="">${any}</option>` : '') + list.map(x => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}"${String(v) === String(cur ?? '') ? ' selected' : ''}>${esc(l)}</option>`; }).join('');
const uniq = a => [...new Set(a.filter(Boolean))].sort((x, y) => String(x).localeCompare(String(y), 'it'));
const scoreOf = c => versionById[c.versionId] ? demandScore(versionById[c.versionId]).score : 0;
const COUNTRIES = ['Italia', 'Germania', 'Francia', 'Austria', 'Svizzera', 'Spagna', 'Belgio', 'Paesi Bassi', 'San Marino', 'Altro'];

/* ---- home ---- */
export function home() {
  const ph = state.photos.hero, cars = activeCars(), pick = ['fiat-500-l-1970', 'alfa-147-gta-2004', 'mx5-na-1992', 'fulvia-coupe-1972', 'fiat-coupe-1998', 'lancia-delta-1990', 'panda-100hp-2008'];
  const fresh = [...cars.filter(c => !c.demo).slice(0, 4), ...pick.map(carById).filter(Boolean)].slice(0, 8);
  return `<div class="hero">${ph ? `<img src="${esc(ph.src)}" alt="Una Fiat 500 d'epoca parcheggiata"><span class="credit">Foto: <a href="${esc(ph.page)}">${esc(ph.author)}, ${esc(ph.license)}</a></span>` : heroScene()}
  <div class="wrap"><form class="ask" data-form="nl"><h1>Che auto stai cercando?</h1><label for="q">Descrivila a parole tue: modello, epoca, budget, chilometri, come la userai.</label>
  <textarea id="q" name="q" rows="3" maxlength="600" placeholder="Per esempio: ${esc(EXAMPLES[2])}">${esc(state.query)}</textarea>
  <div class="row" style="margin-top:14px"><button class="btn">Cerca l’auto</button><a class="link" href="#catalogo" data-act="all">Sfoglia tutto il catalogo</a></div>
  <div class="eg"><p>Un esempio di ricerca:</p><q>${esc(EXAMPLES[0])}</q><br><button type="button" class="link" data-act="example" data-i="0">Prova questo esempio</button></div></form></div></div>
  <section class="block wrap"><div class="head"><div><h2>In vetrina</h2><p>${cars.length} auto in catalogo, ognuna con il suo profilo e i lavori dichiarati.</p></div><a class="btn line" href="#catalogo" data-act="all">Vedi tutte</a></div><div class="slide" tabindex="0" aria-label="Auto in vetrina">${fresh.map(c => carCard(c)).join('')}</div></section>
  <div class="band"><div class="wrap"><div class="head"><div><h2>Sembrano uguali. Per un collezionista non lo sono.</h2><p>Stessa generazione E87, stesse cinque porte. Cambia il motore, e con lui l’interesse.</p></div></div>${compare(['bmw-118i-e87', 'bmw-130i-e87'])}<p style="margin-top:24px"><a class="btn dark" href="#versioni">Confronta altre versioni</a></p></div></div>
  <section class="block wrap"><div class="head"><div><h2>Versioni da tenere d’occhio</h2><p>Dove l’interesse sale più in fretta dei prezzi. Segnali dimostrativi a 12 mesi.</p></div></div>${radarTable(VERSIONS, 6)}</section>
  <div class="band d"><div class="wrap cols" style="align-items:center"><div><h2>Hai trovato un’auto su un altro portale?</h2><p>«Manutenzione completa» non basta per fare 700 km. Incolla l’annuncio e ottieni la lista di ciò che è dimostrato e di ciò che va chiesto.</p></div><p><a class="btn" href="#analizza">Analizza un annuncio</a></p></div></div>
  <section class="block wrap cols" style="align-items:center"><div><h2>Vendi la tua auto</h2><p>Pubblicare è gratuito. Ti chiediamo interventi, restauri e documenti: se qualcosa non lo sai, puoi dirlo. Poi vi contattate e concludete tra voi.</p></div><p><a class="btn" href="#vendi">Pubblica un annuncio</a></p></section>`;
}
function compare(ids) {
  const [a, b] = ids.map(i => versionById[i]), row = (l, f) => `<tr><th>${l}</th><td>${f(a)}</td><td>${f(b)}</td></tr>`, d = v => demandScore(v);
  return `<div class="vs">${[a, b].map(v => `<div><div class="pic">${versionPic(v)}</div><h3><a href="#versione-${v.id}">${esc(versionName(v))}</a></h3></div>`).join('')}</div>
  <div class="scroll"><table class="cmp"><thead><tr><th></th><th>${esc(a.name)}</th><th>${esc(b.name)}</th></tr></thead><tbody>${row('Carrozzeria', v => v.body)}${row('Motore', v => `${(v.engine.cc / 1000).toFixed(1).replace('.', ',')} litri, ${v.engine.cyl} cilindri`)}${row('Potenza', v => v.engine.cv + ' CV')}${row('Trazione', v => v.drive)}${row('Anni', v => v.years.join('–'))}${row('Rarità', v => v.rarity >= .7 ? 'Rara' : v.rarity >= .4 ? 'Poco diffusa' : 'Diffusa')}${row('Interesse a 12 mesi', v => pct(d(v).attention))}${row('Prezzi a 12 mesi', v => pct(v.signals.prezzi))}${row('Potenziale', v => `<b>${d(v).score} su 100</b>`)}</tbody></table></div>`;
}

/* ---- catalogo ---- */
export function catalogo() {
  const f = state.filters, cars = activeCars(), sp = cars.map(specs), { exact, near } = runSearch(cars, f, scoreOf), chips = describeFilters(f);
  const inScope = cars.filter(c => !f.brands?.length || f.brands.includes(specs(c).brand));
  const sel = (id, label, list, cur, any = 'Tutti') => `<div class="f"><label for="f-${id}">${label}</label><select id="f-${id}" data-filter="${id}">${opt(list, cur, any)}</select></div>`;
  const nf = (id, label, cur, ph) => `<div class="f"><label for="f-${id}">${label}</label><input id="f-${id}" data-filter="${id}" type="number" inputmode="numeric" min="0" value="${esc(cur ?? '')}" placeholder="${ph}"></div>`;
  return `<div class="searchbar"><div class="wrap"><h1>Catalogo</h1><form data-form="nl"><label for="q" class="skip">Descrivi l’auto che cerchi</label><textarea id="q" name="q" maxlength="600" placeholder="Per esempio: ${esc(EXAMPLES[1])}">${esc(state.query)}</textarea><button class="btn dark">Cerca l’auto</button></form>
  ${chips.length ? `<div class="chips" aria-label="Filtri attivi">${chips.map(c => `<button class="chip" data-act="unfilter" data-key="${esc(c.key)}" aria-label="Togli ${esc(c.label)}">${esc(c.label)}</button>`).join('')}<button class="link" data-act="all">Azzera</button></div>` : state.query ? '<p>Non ho riconosciuto criteri precisi in questa frase. Prova con un modello, un’epoca, un prezzo o i chilometri.</p>' : `<p class="row" style="gap:0 20px">${EXAMPLES.slice(1, 4).map((e, i) => `<button class="link" data-act="example" data-i="${i + 1}">${esc(e)}</button>`).join('')}</p>`}</div></div>
  <div class="wrap catalog"><details class="filters" id="filters"${matchMedia('(min-width:821px)').matches ? ' open' : ''}><summary>Filtri</summary><div class="filters">
  ${sel('sort', 'Ordina per', [['potenziale', 'Potenziale'], ['prezzo', 'Prezzo crescente'], ['prezzoDesc', 'Prezzo decrescente'], ['km', 'Chilometri'], ['anno', 'Anno']], f.sort, 'Più recenti')}
  ${sel('country', 'Paese', uniq(cars.map(c => c.country)), f.country)}${sel('brand', 'Marca', uniq(sp.map(s => s.brand)), f.brands?.length === 1 ? f.brands[0] : '', 'Tutte')}
  ${sel('gen', 'Generazione', uniq(inScope.map(c => specs(c).gen)), f.gen, 'Tutte')}${sel('trim', 'Allestimento', uniq(inScope.map(c => c.trim)), f.trim)}
  ${sel('age', 'Epoca', ["D'epoca", 'Youngtimer', 'Recente'], f.age, 'Tutte')}${sel('body', 'Carrozzeria', Object.keys(BODY_GROUPS), f.body, 'Tutte')}
  ${sel('cyl', 'Motore', uniq(sp.map(s => s.engine.cyl)).map(n => [n, `${n} cilindri`]), f.cyl)}${sel('fuel', 'Alimentazione', uniq(sp.map(s => s.engine.fuel)), f.fuel, 'Tutte')}${sel('gearbox', 'Cambio', ['Manuale', 'Automatico'], f.gearbox)}
  <div class="grid2" style="grid-template-columns:1fr 1fr;gap:12px">${nf('yearMin', 'Anno da', f.yearMin, '1960')}${nf('yearMax', 'Anno a', f.yearMax, '2010')}${nf('priceMin', 'Prezzo da', f.priceMin, '€')}${nf('priceMax', 'Prezzo a', f.priceMax, '€')}</div>${nf('kmMax', 'Chilometri fino a', f.kmMax, 'Per esempio 120000')}
  ${sel('orig', 'Originalità', [['originale', 'Originale'], ['parziale', 'Parzialmente originale'], ['modificata', 'Modificata']], f.orig, 'Tutte')}
  <div class="checks"><label><input type="checkbox" data-filter="documented"${f.documented ? ' checked' : ''}>Manutenzione documentata</label></div>
  <div><span class="lab">Optional</span><div class="checks">${OPTIONS.slice(0, 8).map(o => `<label><input type="checkbox" data-filter="option" value="${esc(o)}"${f.options?.includes(o) ? ' checked' : ''}>${o}</label>`).join('')}</div></div></div></details>
  <div><p aria-live="polite" id="count"><b>${exact.length === 1 ? '1 auto trovata' : exact.length + ' auto trovate'}</b></p>${exact.length ? `<div class="cars">${exact.map(c => carCard(c)).join('')}</div>` : '<div class="empty"><h3>Nessuna auto rispetta tutti i criteri</h3><p>Togli un filtro qui sopra, oppure guarda le auto a cui manca un solo criterio.</p></div>'}
  ${near.length ? `<h2 style="margin:52px 0 20px">Ci vanno vicino</h2><div class="cars">${near.map(n => carCard(n.car, MISS_LABEL[n.miss])).join('')}</div>` : ''}</div></div>`;
}

/* ---- profilo auto ---- */
const ORIG = { originale: 'Originale', parziale: 'Parzialmente originale', modificata: 'Modificata', non_so: 'Il venditore non lo sa' };
const REST = { nessuno: 'Nessun restauro', parziale: 'Restauro parziale', completo: 'Restauro completo', non_so: 'Il venditore non lo sa' };
const SAID = { documentato: ['Fatto, con documento', 'ok'], dichiarato: ['Fatto, senza documento', 'warn'], non_fatto: ['Non fatto', 'mute'], non_so: ['Il venditore non lo sa', 'warn'] };
export function auto(id, level) {
  const c = carById(id);
  if (!c) return `<div class="wrap page"><div class="empty"><h1>Annuncio non trovato</h1><p>Potrebbe essere stato rimosso dal venditore.</p><a class="btn" href="#catalogo">Vai al catalogo</a></div></div>`;
  const s = specs(c), v = versionById[c.versionId], issues = issuesOf(v), mine = store.user && c.sellerId === store.user.uid, ph = !c.cover && c.demo && state.photos[c.versionId];
  const list = (a, none) => a?.length ? `<ul class="plain">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p class="mute">${none}</p>`;
  const others = activeCars().filter(x => x.id !== id && (x.versionId === c.versionId || specs(x).art === s.art)).slice(0, 4);
  return `<div class="wrap"><a class="crumb" href="#catalogo">Torna al catalogo</a><div class="car-top"><div style="position:relative"><div id="gallery"><div class="shot">${picture(c)}</div></div>${favBtn(c.id)}${c.demo ? `<p class="note">${ph ? `Foto illustrativa del modello: <a href="${esc(ph.page)}">${esc(ph.author)}, ${esc(ph.license)}</a>.` : 'Illustrazione.'} Annuncio dimostrativo.</p>` : ''}</div>
  <div><h1>${esc(s.title)}</h1><p class="mute">${esc([s.gen && 'Generazione ' + s.gen, c.trim && 'allestimento ' + c.trim].filter(Boolean).join(', '))}</p><p class="bigprice">${eur(c.price)}</p>${c.status === 'venduto' ? `<p class="st bad">Venduta${c.soldPrice ? ' a ' + eur(c.soldPrice) : ''}</p>` : ''}
  <dl class="specs" style="grid-template-columns:1fr 1fr"><div><dt>Anno</dt><dd>${esc(c.year)}, ${ageClass(c.year).toLowerCase()}</dd></div><div><dt>Chilometri</dt><dd>${km(c.km)}</dd></div><div><dt>Dove si trova</dt><dd>${esc(c.city)}, ${esc(c.country)}</dd></div><div><dt>Venditore</dt><dd>${esc(c.sellerName)}</dd></div></dl>
  ${mine ? `<a class="btn" href="#profilo">Gestisci l’annuncio</a>` : c.status === 'venduto' ? '' : `<button class="btn" data-act="contact" data-id="${esc(c.id)}">Contatta il venditore</button>`}<p class="note">Vi accordate e concludete la vendita tra voi. youngtimer non interviene nel pagamento dell’auto.</p></div></div>
  <section class="block" style="padding-top:36px"><div class="cols"><div><h2>Racconto del venditore</h2><p>${esc(c.description).replace(/\n/g, '<br>')}</p></div>
  <div><h2>Scheda</h2><dl class="specs">${[['Motore', s.engine.cc ? `${num(s.engine.cc)} cc, ${s.engine.cyl} cilindri` : ''], ['Potenza', s.engine.cv ? s.engine.cv + ' CV' : ''], ['Alimentazione', s.engine.fuel], ['Cambio', s.gearbox], ['Trazione', s.drive], ['Carrozzeria', s.body], ['Colore', c.color], ['Proprietari', c.owners], ['Condizioni', `${c.cond} su 5`], ['Originalità', ORIG[c.orig]]].filter(x => x[1]).map(([k, x]) => `<div><dt>${k}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl></div></div></section>
  <section class="block"><h2>Che cosa può dimostrare il venditore</h2><div class="cols" style="margin-top:18px"><div><h3>Interventi</h3><ul class="plain">${issues.map(i => { const x = SAID[c.interventi?.[i.id]] || ['Non indicato', 'mute']; return `<li class="row between"><span>${i.name}</span><span class="st ${x[1]}">${x[0]}</span></li>`; }).join('')}</ul></div>
  <div><h3>Restauri</h3><p>${REST[c.restauri?.tipo] || REST.non_so}${c.restauri?.testo ? `. ${esc(c.restauri.testo)}` : ''}</p><h3 style="margin-top:24px">Certificazioni</h3>${list(c.certificazioni, 'Nessuna certificazione indicata.')}<h3 style="margin-top:24px">Documenti</h3>${list(c.documenti, 'Nessun documento indicato.')}</div>
  <div><h3>Optional</h3>${list(c.options, 'Nessun optional indicato.')}</div></div></section>
  ${c.id === 'bmw-325i-2003' ? '<p class="note" style="margin-top:40px">Questo è il nostro report di esempio: puoi leggerlo per intero senza sbloccarlo.</p>' : ''}${reportSections(c, level)}
  ${others.length ? `<section class="block"><h2 style="margin-bottom:22px">Auto simili in vendita</h2><div class="cars">${others.map(x => carCard(x)).join('')}</div></section>` : ''}</div>`;
}

/* ---- versioni ---- */
export function versioni() {
  const o = VERSIONS.map(v => [v.id, `${versionName(v)} (${v.gen})`]);
  return `<div class="wrap page"><h1>La versione conta</h1><p>Due auto quasi identiche possono avere un futuro diverso. Metti a confronto due versioni e guarda dove l’interesse cresce prima dei prezzi.</p>
  <section class="block" style="padding-top:28px"><h2>Confronta</h2><div class="grid2" style="margin:16px 0 26px"><div class="f"><label for="cmp0">Prima versione</label><select id="cmp0" data-cmp="0">${opt(o, state.cmp[0])}</select></div><div class="f"><label for="cmp1">Seconda versione</label><select id="cmp1" data-cmp="1">${opt(o, state.cmp[1])}</select></div></div>${compare(state.cmp)}</section>
  <section class="block"><h2>Tutte le versioni, per potenziale</h2><p class="mute">Interesse è la media di ricerche, discussioni positive e social. Dati dimostrativi a 12 mesi.</p>${radarTable(VERSIONS)}</section></div>`;
}
export function versione(id) {
  const v = versionById[id]; if (!v) return versioni();
  const cars = activeCars().filter(c => c.versionId === id), d = demandScore(v), val = valuation({ km: v.refKm, cond: 3, orig: 'originale', owners: 2, country: 'Italia' }, v);
  return `<div class="wrap"><a class="crumb" href="#versioni">Tutte le versioni</a><div class="car-top"><div class="shot">${versionPic(v)}</div><div><h1>${esc(versionName(v))}</h1><p>${esc(v.note)}</p><dl class="specs" style="grid-template-columns:1fr 1fr">${[['Generazione', v.gen], ['Anni', v.years.join('–')], ['Motore', `${num(v.engine.cc)} cc, ${v.engine.cyl} cilindri`], ['Potenza', v.engine.cv + ' CV'], ['Trazione', v.drive], ['Carrozzeria', v.body], ['Allestimenti', v.trims.join(', ')], ['Valore di riferimento', eur(val.value)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div></div>
  <section class="block"><div class="cols"><div><h2>Problemi ricorrenti</h2><ul class="plain">${issuesOf(v).map(i => `<li><b>${i.name}</b>, circa ${eur(i.cost)}<br><span class="mute">${i.km ? `Ogni ${km(i.km)} o ${i.years} anni.` : `Da controllare oltre i ${i.years} anni.`} ${i.check}</span></li>`).join('')}</ul></div><div><h2>Domanda</h2>${gauge(d.score)}<div style="margin-top:20px">${signalBars(v)}</div><p class="note">Scheda redazionale e segnali dimostrativi, da verificare con dati reali.</p></div></div></section>
  <section class="block"><h2 style="margin-bottom:22px">In vendita ora</h2>${cars.length ? `<div class="cars">${cars.map(c => carCard(c)).join('')}</div>` : '<div class="empty"><p>Nessun esemplare in vendita al momento.</p><a class="btn" href="#vendi">Hai questa auto? Pubblicala</a></div>'}</section></div>`;
}

/* ---- analizza ---- */
export const SAMPLE_AD = `BMW 325i E46 berlina, anno 2003, 145.000 km. Prezzo 12.500 €.
Manutenzione completa, auto sempre in garage. Secondo proprietario, tutta originale.
Pompa dell'acqua sostituita con fattura. Radiatore e termostato nuovi, ho la ricevuta.
Frizione rifatta a 120.000 km, fattura disponibile. Ammortizzatori cambiati.
Libretto tagliandi presente.`;
export function analizza(level) {
  const x = state.external;
  return `<div class="wrap page"><h1>Analizza un annuncio trovato altrove</h1><p>Incolla il testo. Leggiamo versione, chilometri e lavori dichiarati, poi ti diciamo che cosa è dimostrato e che cosa va chiesto prima di partire.</p>
  <form data-form="analyze" style="margin-top:22px;display:grid;gap:16px;max-width:820px"><div class="f"><label for="ad">Testo dell’annuncio</label><textarea id="ad" name="ad" rows="8" maxlength="8000" placeholder="Incolla qui la descrizione completa">${esc(state.adText || '')}</textarea></div>
  <div class="f"><label for="adimg">Oppure carica le schermate dell’annuncio</label><input id="adimg" name="img" type="file" accept="image/*" multiple${aiReady() ? '' : ' disabled'}><p class="hint">${aiReady() ? 'Fino a 4 immagini. Le leggiamo con l’AI e non le conserviamo.' : 'La lettura delle immagini si attiva insieme all’AI di Firebase. Per ora usa il testo.'}</p></div>
  <div class="row"><button class="btn">Analizza l’annuncio</button><button type="button" class="link" data-act="sample">Usa un annuncio di esempio</button></div><p class="err" id="ad-err" role="alert"></p></form>
  ${x ? `<section class="block" id="result"><h2>Che cosa abbiamo letto</h2><p>Correggi i dati se qualcosa non torna: il report si aggiorna.</p><div class="grid2" style="margin-top:16px"><div class="f"><label for="x-v">Versione</label><select id="x-v" data-ext="versionId">${opt(VERSIONS.map(v => [v.id, `${versionName(v)} (${v.gen})`]), x.versionId, 'Non riconosciuta')}</select></div>
  <div class="f"><label for="x-y">Anno</label><input id="x-y" type="number" data-ext="year" value="${esc(x.year || '')}"></div><div class="f"><label for="x-k">Chilometri</label><input id="x-k" type="number" data-ext="km" value="${esc(x.km ?? '')}"></div><div class="f"><label for="x-p">Prezzo richiesto</label><input id="x-p" type="number" data-ext="price" value="${esc(x.price || '')}"></div>
  <div class="f"><label for="x-c">Condizioni</label><select id="x-c" data-ext="cond">${opt([[1, '1, da restaurare'], [2, '2, sufficiente'], [3, '3, buono'], [4, '4, molto buono'], [5, '5, eccellente']], x.cond)}</select></div><div class="f"><label for="x-o">Proprietari</label><input id="x-o" type="number" min="1" max="20" data-ext="owners" value="${esc(x.owners)}"></div></div>
  ${x.vague ? '<p class="lock" style="margin-top:22px">L’annuncio promette una manutenzione completa, ma questa frase da sola non dimostra nulla. Contano solo i lavori elencati qui sotto.</p>' : ''}
  ${x.year && x.km ? reportSections(x, level) : '<p class="err" style="margin-top:20px">Inserisci anno e chilometri per vedere il report.</p>'}</section>` : ''}</div>`;
}

/* ---- vendi ---- */
const CERTS = ['ASI', 'Targa oro ASI', 'CRS', 'Certificato di autenticità del costruttore'];
const DOCS = ['Libretto di circolazione', 'Certificato di proprietà', 'Libretto tagliandi', 'Fatture', 'Manuale d’uso'];
export function vendi() {
  if (!store.user) return `<div class="wrap page"><h1>Vendi la tua auto</h1><p>Pubblicare è gratuito. Accedi per iniziare: così chi è interessato può scriverti.</p><button class="btn" data-act="login">Accedi e pubblica</button></div>`;
  const c = state.sell ||= { interventi: {}, options: [], photos: [] }, v = versionById[c.versionId], other = c.versionId === 'altra', w = issuesOf(v), cu = c.custom || {};
  const i = (n, l, val, attr = '', h = '') => `<div class="f"><label for="s-${n}">${l}</label><input id="s-${n}" name="${n}" value="${esc(val ?? '')}" ${attr}>${h ? `<p class="hint">${h}</p>` : ''}</div>`;
  const s = (n, l, list, cur) => `<div class="f"><label for="s-${n}">${l}</label><select id="s-${n}" name="${n}" required>${opt(list, cur, 'Scegli')}</select></div>`;
  const seg = (n, list, cur) => `<div class="seg" role="radiogroup">${list.map(([a, l]) => `<label><input type="radio" name="${n}" value="${a}" required${cur === a ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
  const checks = (n, list, cur, none) => `<div class="checks" data-group="${n}">${list.map(o => `<label><input type="checkbox" name="${n}" value="${esc(o)}"${cur?.includes(o) ? ' checked' : ''}>${o}</label>`).join('')}${none.map(([a, l]) => `<label><input type="checkbox" name="${n}" value="${a}" data-none${c.none?.[n] === a ? ' checked' : ''}>${l}</label>`).join('')}</div>`;
  return `<div class="wrap page" style="max-width:920px"><h1>${c.id ? 'Modifica l’annuncio' : 'Vendi la tua auto'}</h1><p>Le sezioni su interventi, restauri, certificazioni e documenti sono obbligatorie. Se non conosci una risposta, scegli «Non lo so»: chi compra lo apprezza più di un silenzio.</p>
  <form data-form="sell" novalidate><fieldset><legend>L’auto</legend><div class="grid2">${s('versionId', 'Versione', [...VERSIONS.map(x => [x.id, `${versionName(x)} (${x.gen})`]), ['altra', 'Un’altra versione']], c.versionId)}
  ${other ? i('c-brand', 'Marca', cu.brand, 'required maxlength="40"') + i('c-model', 'Modello', cu.model, 'required maxlength="40"') + i('c-name', 'Versione esatta', cu.name, 'maxlength="60"') + i('c-gen', 'Generazione', cu.gen, 'maxlength="40"') + i('c-cc', 'Cilindrata (cc)', cu.cc, 'type="number" min="50" max="12000"') + i('c-cyl', 'Cilindri', cu.cyl, 'type="number" min="1" max="16"') + i('c-cv', 'Potenza (CV)', cu.cv, 'type="number" min="1" max="2000"') + s('c-fuel', 'Alimentazione', ['Benzina', 'Diesel', 'GPL', 'Elettrica'], cu.fuel) + s('c-body', 'Carrozzeria', Object.keys(BODY_GROUPS), cu.body) : s('trim', 'Allestimento', [...(v?.trims || []), 'Non lo so'], c.trim)}
  ${i('year', 'Anno', c.year, `type="number" required min="${v ? v.years[0] : 1900}" max="${v ? v.years[1] : new Date().getFullYear()}"`, v ? `Prodotta dal ${v.years[0]} al ${v.years[1]}.` : '')}${i('km', 'Chilometri', c.km, 'type="number" required min="0" max="2000000"')}${i('price', 'Prezzo richiesto (€)', c.price, 'type="number" required min="100" max="50000000"')}
  ${s('gearbox', 'Cambio', ['Manuale', 'Automatico'], c.gearbox || v?.gearbox)}${s('country', 'Paese', COUNTRIES, c.country || 'Italia')}${i('city', 'Città', c.city, 'required maxlength="80"')}${i('owners', 'Numero di proprietari', c.owners, 'type="number" required min="1" max="30"')}
  ${s('cond', 'Condizioni', [[1, '1, da restaurare'], [2, '2, sufficiente'], [3, '3, buono'], [4, '4, molto buono'], [5, '5, eccellente']], c.cond)}${s('orig', 'Originalità', [['originale', 'Originale'], ['parziale', 'Parzialmente originale'], ['modificata', 'Modificata'], ['non_so', 'Non lo so']], c.orig)}${i('color', 'Colore', c.color, 'required maxlength="40"')}</div>
  <p class="lab" style="margin-top:20px">Optional</p>${checks('options', OPTIONS, c.options, [])}</fieldset>
  <fieldset><legend>Interventi eseguiti</legend><p class="hint">${v ? `Sono i lavori ricorrenti per la ${esc(versionName(v))}.` : 'Scegli prima la versione: l’elenco si adatta ai suoi problemi ricorrenti.'}</p>${w.map(x => `<div class="work" data-work><span><b>${x.name}</b></span>${seg('w-' + x.id, [['documentato', 'Fatto, ho il documento'], ['dichiarato', 'Fatto, senza documento'], ['non_fatto', 'Non fatto'], ['non_so', 'Non lo so']], c.interventi[x.id])}</div>`).join('')}</fieldset>
  <fieldset><legend>Restauri</legend>${seg('restauro', [['nessuno', 'Nessuno'], ['parziale', 'Parziale'], ['completo', 'Completo'], ['non_so', 'Non lo so']], c.restauri?.tipo)}<div class="f" style="margin-top:14px"><label for="s-restauroTesto">Che cosa è stato fatto e quando</label><textarea id="s-restauroTesto" name="restauroTesto" maxlength="800" rows="2">${esc(c.restauri?.testo)}</textarea></div></fieldset>
  <fieldset><legend>Certificazioni</legend>${checks('certificazioni', CERTS, c.certificazioni, [['nessuna', 'Nessuna'], ['non_so', 'Non lo so']])}</fieldset>
  <fieldset><legend>Documenti</legend>${checks('documenti', DOCS, c.documenti, [['nessuna', 'Nessuno'], ['non_so', 'Non lo so']])}</fieldset>
  <fieldset><legend>Foto e racconto</legend><div class="f"><label for="s-photos">Foto (fino a 8)</label><input id="s-photos" type="file" accept="image/*" multiple><p class="hint">La prima è la copertina. Le ridimensioniamo e togliamo i dati di posizione.</p></div><div class="thumbs" id="thumbs" style="margin:12px 0 18px"></div>
  <div class="f"><label for="s-description">Racconta l’auto</label><textarea id="s-description" name="description" required minlength="30" maxlength="4000" rows="6">${esc(c.description)}</textarea><p class="hint">Almeno 30 caratteri: da quanto la possiedi, come l’hai usata, perché la vendi.</p></div></fieldset>
  <fieldset><legend>Come contattarti</legend><p class="hint">Li vede solo chi ha fatto l’accesso.</p><div class="grid2">${i('phone', 'Telefono (facoltativo)', c.contact?.phone, 'type="tel" maxlength="30" autocomplete="tel"')}${i('email', 'Email', c.contact?.email || store.user.email, 'type="email" required maxlength="120" autocomplete="email"')}</div></fieldset>
  <p class="err" id="sell-err" role="alert"></p><div class="row" style="margin-top:22px"><button class="btn">${c.id ? 'Salva le modifiche' : 'Pubblica l’annuncio'}</button>${c.id ? '<button type="button" class="link" data-act="sell-cancel">Annulla</button>' : ''}</div></form></div>`;
}

/* ---- prezzi, metodo, crediti ---- */
export function prezzi() {
  const plans = [['tecnico', 'Report tecnico', '4,99 €', 'un’auto', ['Stato di ogni intervento ricorrente', 'Costi ipotetici di ciò che è aperto', 'Lista di controlli per la visita']], ['economico', 'Report tecnico ed economico', '9,99 €', 'un’auto', ['Tutto il report tecnico', 'Valore stimato e fascia di prezzo', 'Esemplari simili: richieste e vendite', 'Costo di possesso annuo']], ['completo', 'Report completo', '14,99 €', 'un’auto', ['Tutto il report economico', 'Segnali di domanda a 12 mesi', 'Scenari a 3 e 5 anni']], ['pack5', 'Cinque report completi', '39,99 €', '8 € l’uno, li usi quando vuoi', ['Per confrontare più esemplari', 'Validi anche per annunci esterni']], ['mese', 'Abbonamento mensile', '12,99 €', 'al mese', ['Report completi senza limite', 'Anche per annunci esterni']], ['anno', 'Abbonamento annuale', '99,99 €', 'all’anno, 8,33 € al mese', ['Report completi senza limite', 'Anche per annunci esterni']]];
  return `<div class="wrap page"><h1>Cercare e vendere è gratuito</h1><p>Registrazione, ricerca e annunci non costano nulla. Paghi solo i report che ti servono per decidere.</p><p class="lock" style="max-width:68ch">I pagamenti non sono ancora attivi: in questa versione ogni acquisto è simulato e non ti viene addebitato nulla. I prezzi sono indicativi.</p>
  <div class="plans" style="margin-top:44px">${plans.map(([id, n, p, u, li]) => `<div class="plan${id === 'completo' ? ' hot' : ''}"><h2 style="font-size:1.35rem">${n}</h2><p class="bigprice">${p}</p><p class="mute" style="margin:0">${u}</p><ul>${li.map(x => `<li>${x}</li>`).join('')}</ul>${['pack5', 'mese', 'anno'].includes(id) ? `<button class="btn" data-act="buy" data-plan="${id}">Prova senza pagare</button>` : '<a class="btn line" href="#catalogo" data-act="all">Scegli un’auto</a>'}</div>`).join('')}</div>
  <p style="margin-top:44px">Vuoi vedere prima un report? <a href="#auto-bmw-325i-2003">Leggi l’esempio completo della BMW 325i</a>.</p></div>`;
}
export const metodo = () => `<div class="wrap page"><h1>Come calcoliamo</h1><p>Spieghiamo ogni passaggio, compresi i limiti. Oggi mercato, segnali e costi sono dimostrativi.</p><div class="cols" style="margin-top:34px">
  <section><h2>Report tecnico</h2><p>Ogni versione ha una scheda con i problemi ricorrenti e gli intervalli attesi. Confrontiamo età e chilometri dell’auto con i lavori indicati: un lavoro documentato chiude il dubbio, uno solo dichiarato lo lascia aperto.</p></section>
  <section><h2>Valutazione economica</h2><p>Riportiamo il prezzo di ogni esemplare simile alle condizioni dell’auto in esame: chilometri, stato, originalità, proprietari. Gli esemplari più vicini pesano di più, e le vendite confermate più dei prezzi richiesti. Il valore è la mediana pesata.</p></section>
  <section><h2>Previsione della domanda</h2><p>Il potenziale sale quando ricerche, discussioni e social crescono più dei prezzi, quando gli esemplari disponibili calano e si vendono più in fretta, e quando la versione è rara. Accanto mostriamo sempre una regola semplice, basata solo su prezzi passati e rarità.</p></section>
  <section><h2>La prova che manca</h2><p>Con i soli dati disponibili al 31 dicembre 2019, avremmo individuato le versioni che si sono rivalutate di più entro il 31 dicembre 2025? Finché il metodo non supera questa prova contro la regola semplice, contando anche le auto svalutate e l’inflazione, l’affidabilità non sarà mai indicata come alta.</p></section>
  <section><h2>Fonti previste</h2><ul><li>Google Trends, forum, social e YouTube: interesse e intenzione d’acquisto</li><li>Annunci e risultati delle aste: offerta, richieste e vendite</li><li>Immatricolazioni e dati di produzione: diffusione e rarità</li><li>Schede tecniche e fatture: problemi e lavori eseguiti</li><li>Ricerche e preferiti su youngtimer: domanda per singola versione</li></ul></section></div></div>`;
export function crediti() {
  const p = Object.values(state.photos);
  return `<div class="wrap page"><h1>Crediti delle foto</h1>${p.length ? `<p>Le foto dei modelli arrivano da Wikimedia Commons e sono state ridimensionate.</p><ul class="plain">${p.map(x => `<li><a href="${esc(x.page)}">${esc(x.title)}</a>, ${esc(x.author)}, ${x.licenseUrl ? `<a href="${esc(x.licenseUrl)}">${esc(x.license)}</a>` : esc(x.license)}</li>`).join('')}</ul>` : '<p>In questa versione tutte le immagini sono illustrazioni originali. Le foto dei modelli vengono aggiunte alla pubblicazione del sito.</p>'}</div>`;
}

/* ---- profilo utente ---- */
export function profilo(msgs) {
  const u = store.user;
  if (!u) return `<div class="wrap page"><h1>Il tuo profilo</h1><p>Accedi per salvare le auto, scrivere ai venditori e pubblicare annunci.</p><button class="btn" data-act="login">Accedi</button></div>`;
  const mine = allCars().filter(c => c.sellerId === u.uid), favs = [...state.favs].map(carById).filter(Boolean), when = t => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
  const cr = state.credits();
  return `<div class="wrap page"><div class="row between"><div><h1>Ciao, ${esc(u.name)}</h1><p class="mute">${esc(u.email)}</p></div><button class="btn line" data-act="logout">Esci</button></div>
  <section class="block"><div class="head"><h2>I tuoi annunci</h2><a class="btn" href="#vendi" data-act="sell-new">Pubblica un annuncio</a></div>${mine.length ? `<ul class="plain">${mine.map(c => `<li class="row between"><span><a href="#auto-${esc(c.id)}"><b>${esc(specs(c).title)}</b></a>, ${esc(c.year)}, ${eur(c.price)}${c.status === 'venduto' ? `<br><span class="st ok">Venduta a ${eur(c.soldPrice)}</span>` : ''}</span><span class="row">${c.status === 'venduto' ? '' : `<button class="btn line small" data-act="edit" data-id="${esc(c.id)}">Modifica</button><button class="btn line small" data-act="sold" data-id="${esc(c.id)}">Segna come venduta</button>`}<button class="btn red small" data-act="delete" data-id="${esc(c.id)}">Elimina</button></span></li>`).join('')}</ul>` : '<p>Non hai ancora pubblicato annunci.</p>'}</section>
  <section class="block"><h2>Messaggi ricevuti</h2>${msgs.received.length ? `<ul class="plain">${msgs.received.map(m => `<li><b>${esc(m.title)}</b>, ${when(m.at)}<br>${esc(m.text)}<br><span class="mute">Da ${esc(m.buyerName)}, <a href="mailto:${esc(encodeURIComponent(m.buyerEmail).replace('%40', '@'))}">${esc(m.buyerEmail)}</a></span></li>`).join('')}</ul>` : '<p>Quando qualcuno ti scrive per un annuncio, lo trovi qui.</p>'}</section>
  <section class="block"><h2>Messaggi inviati</h2>${msgs.sent.length ? `<ul class="plain">${msgs.sent.map(m => `<li><a href="#auto-${esc(m.listingId)}"><b>${esc(m.title)}</b></a>, ${when(m.at)}<br>${esc(m.text)}</li>`).join('')}</ul>` : '<p>Non hai ancora contattato venditori.</p>'}</section>
  <section class="block"><h2>Report</h2><p>${state.subscribed() ? 'Abbonamento simulato attivo: tutti i report sono aperti.' : cr ? `Hai ${cr} report completi da usare.` : 'Nessun abbonamento o pacchetto attivo.'} <a href="#prezzi">Vedi i prezzi</a></p></section>
  <section class="block"><h2 style="margin-bottom:20px">Preferiti</h2>${favs.length ? `<div class="cars">${favs.map(c => carCard(c)).join('')}</div>` : '<p>Tocca il cuore su un’auto per ritrovarla qui.</p>'}</section></div>`;
}
