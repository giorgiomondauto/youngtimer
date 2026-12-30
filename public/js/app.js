import { initStore, store, refresh, carById } from './lib/store.js';
import { parseQuery, removeFilter, specs } from './lib/search.js';
import { aiParse, aiReadImages } from './lib/ai.js';
import { readAd } from './lib/adreader.js';
import { versionById, issuesOf } from './data/versions.js';
import { esc, eur, imgOk } from './lib/util.js';
import { logo } from './views/art.js';
import { EXAMPLES } from './views/examples.js';
import * as P from './views/pages.js';
import { state } from './state.js';

const $ = s => document.querySelector(s), main = $('#main'), dlg = $('#dlg');
const TITLES = { home: '', catalogo: 'Catalogo', versioni: 'Versioni', analizza: 'Analizza un annuncio', vendi: 'Vendi', prezzi: 'Prezzi', profilo: 'Profilo', metodo: 'Come calcoliamo', crediti: 'Crediti foto' };
const DAY = 864e5;

/* accesso ai report */
state.subscribed = () => state.purchases.some(p => (p.plan === 'mese' && Date.now() - p.at < 31 * DAY) || (p.plan === 'anno' && Date.now() - p.at < 366 * DAY));
state.credits = () => 5 * state.purchases.filter(p => p.plan === 'pack5').length - state.purchases.filter(p => p.plan === 'credito').length;
const levelFor = subject => subject === 'bmw-325i-2003' || state.subscribed() ? 3 : Math.max(0, ...state.purchases.filter(p => p.subject === subject).map(p => p.level || 0));

async function loadUser() {
  try { [state.favs, state.purchases] = [new Set(await store.favorites()), await store.purchases()]; } catch (e) { console.error(e); state.favs = new Set(); state.purchases = []; }
  $('#me').textContent = store.user ? 'Profilo' : 'Accedi';
}
const route = () => { const h = location.hash.slice(1) || 'home'; return h.startsWith('auto-') ? ['auto', h.slice(5)] : h.startsWith('versione-') ? ['versione', h.slice(9)] : [TITLES[h] !== undefined ? h : 'home', '']; };
let seq = 0;
async function render(keep = false) {
  const n = ++seq, [r, id] = route(), y = scrollY;
  let html;
  if (r === 'auto') html = P.auto(id, levelFor(id));
  else if (r === 'versione') html = P.versione(id);
  else if (r === 'analizza') html = P.analizza(state.external ? levelFor(state.external.id) : 0);
  else if (r === 'profilo') { let m = { sent: [], received: [] }; try { if (store.user) m = await store.messages(); } catch (e) { console.error(e); } if (n !== seq) return; html = P.profilo(m); }
  else html = P[r]();
  main.innerHTML = html;
  const car = r === 'auto' && carById(id);
  document.title = (car ? specs(car).title : r === 'versione' ? 'Scheda versione' : TITLES[r]) ? `${car ? specs(car).title : r === 'versione' ? 'Scheda versione' : TITLES[r]} | youngtimer` : 'youngtimer';
  document.querySelectorAll('.top a,.tabs a').forEach(a => { if (a.getAttribute('href') === '#' + ({ auto: 'catalogo', versione: 'versioni' }[r] || r) && !a.classList.contains('brand')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (keep) scrollTo(0, y); else { scrollTo(0, 0); main.focus({ preventScroll: true }); }
  if (r === 'vendi' && store.user) drawThumbs();
  if (car && !car.demo) { store.photos(id).then(ps => { const ok = ps.map(imgOk).filter(Boolean); if (ok.length && n === seq) $('#gallery').innerHTML = `<div class="gallery" tabindex="0" aria-label="Foto dell’auto">${ok.map((p, i) => `<div class="shot"><img src="${p}" alt="Foto ${i + 1} di ${ok.length}"></div>`).join('')}</div>${ok.length > 1 ? `<p class="note">${ok.length} foto: scorri di lato per vederle.</p>` : ''}`; }).catch(console.error); }
  if (car && !keep) store.log('view', car.versionId);
}
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3200); }
function dialog(html) { dlg.innerHTML = `<button class="x" data-act="close" aria-label="Chiudi">×</button>${html}`; if (!dlg.open) dlg.showModal(); }
const go = h => { if (location.hash === '#' + h) render(); else location.hash = h; };

/* accesso */
let after = null;
function login(next) {
  after = next || null;
  if (store.mode === 'demo') dialog(`<h2>Entra nella demo</h2><p>Qui non servono password: i dati restano solo in questo browser.</p><form data-form="demo-login"><div class="f"><label for="dn">Come ti chiami?</label><input id="dn" name="name" maxlength="40" required></div><button class="btn">Entra</button></form>`);
  else dialog(`<h2>Accedi</h2><button class="btn dark" data-act="google" style="width:100%">Continua con Google</button><p>Oppure con email e password:</p><form data-form="login"><div class="f"><label for="ln">Nome (solo se ti registri)</label><input id="ln" name="name" maxlength="60" autocomplete="name"></div><div class="f"><label for="le">Email</label><input id="le" name="email" type="email" required autocomplete="email"></div><div class="f"><label for="lp">Password</label><input id="lp" name="password" type="password" required minlength="8" autocomplete="current-password"></div><p class="err" id="login-err" role="alert"></p><div class="row"><button class="btn" name="do" value="in">Accedi</button><button class="btn line" name="do" value="up">Registrati</button></div><button type="button" class="link" data-act="reset">Ho dimenticato la password</button></form>`);
}
const needUser = f => store.user ? f() : login(f);
async function logged() { dlg.close(); await loadUser(); const f = after; after = null; await render(true); if (f) f(); }
const AUTH_ERR = { 'auth/invalid-credential': 'Email o password non corrette.', 'auth/email-already-in-use': 'Questa email è già registrata: premi Accedi.', 'auth/weak-password': 'Scegli una password di almeno 8 caratteri.', 'auth/invalid-email': 'Controlla l’indirizzo email.', 'auth/too-many-requests': 'Troppi tentativi. Riprova tra qualche minuto.', 'auth/operation-not-allowed': 'Questo metodo di accesso non è ancora attivo.', 'auth/unauthorized-domain': 'Questo indirizzo non è autorizzato per l’accesso.' };
const authErr = e => { const el = $('#login-err'); if (el) el.textContent = e.code === 'auth/popup-closed-by-user' ? '' : AUTH_ERR[e.code] || 'Accesso non riuscito. Controlla la connessione e riprova.'; };

/* acquisti simulati */
const PLAN = { tecnico: ['Report tecnico', '4,99 €', 1], economico: ['Report tecnico ed economico', '9,99 €', 2], completo: ['Report completo', '14,99 €', 3], pack5: ['Cinque report completi', '39,99 €', 0], mese: ['Abbonamento mensile', '12,99 €', 0], anno: ['Abbonamento annuale', '99,99 €', 0] };
function unlock(level, subject) {
  const c = state.credits(), list = Object.entries(PLAN).filter(([, p]) => p[2] >= level);
  dialog(`<h2>Scegli il report</h2><p>I pagamenti non sono ancora attivi: l’acquisto è simulato e non ti costa nulla.</p><div style="display:grid;gap:10px">${c > 0 ? `<button class="btn dark" data-act="credit" data-id="${esc(subject)}">Usa 1 dei tuoi ${c} report completi</button>` : ''}${list.map(([k, p], i) => `<button class="btn ${i || c > 0 ? 'line' : ''}" data-act="buy" data-plan="${k}" data-id="${esc(subject)}">${p[0]}, ${p[1]}</button>`).join('')}</div><p><a href="#prezzi" data-act="close">Pacchetti e abbonamenti</a></p>`);
}
async function buy(plan, subject = '') {
  await store.addPurchase(plan === 'credito' ? { plan, level: 3, subject } : { plan, level: PLAN[plan][2], subject: PLAN[plan][2] ? subject : '' });
  await loadUser(); if (dlg.open) dlg.close(); toast('Sbloccato. Nessun addebito.'); render(true);
}

/* foto */
async function resize(file, max, limit) {
  const bmp = await createImageBitmap(file); let k = Math.min(1, max / Math.max(bmp.width, bmp.height)), q = .82, out;
  for (let i = 0; i < 8; i++) { const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); out = c.toDataURL('image/jpeg', q); if (out.length < limit) break; k *= .85; q -= .05; }
  if (out.length >= limit) throw new Error('foto troppo grande'); return out;
}
const toBlob = u => new Blob([Uint8Array.from(atob(u.slice(u.indexOf(',') + 1)), x => x.charCodeAt(0))], { type: u.slice(5, u.indexOf(';')) });
function drawThumbs() { const t = $('#thumbs'); if (t) t.innerHTML = (state.sell.photos || []).map((p, i) => `<figure><img src="${imgOk(p)}" alt="Foto ${i + 1}"><button type="button" data-act="rmphoto" data-i="${i}" aria-label="Togli la foto ${i + 1}">×</button></figure>`).join(''); }
const HEX = { ross: '#c4242b', blu: '#2a4a7f', azzurr: '#6ba6cf', verd: '#2b5f49', giall: '#efc22b', ner: '#25282c', bianc: '#eef0ef', grig: '#7d868a', argent: '#aab1b5', aranc: '#df651f', marron: '#6a4a35', beig: '#d6c7a5' };
const ART = { Cabrio: 'spider', 'Coupé': 'coupe', Berlina: 'sedan', Compatta: 'hatch', Utilitaria: 'city' };

/* vendita */
function readSell(form) {
  const d = new FormData(form), g = k => String(d.get(k) ?? '').trim(), c = state.sell, n = k => g(k) === '' ? undefined : Math.round(+g(k));
  Object.assign(c, { versionId: g('versionId'), year: n('year'), km: n('km'), price: n('price'), country: g('country'), city: g('city'), owners: n('owners'), cond: n('cond'), orig: g('orig'), color: g('color'), gearbox: g('gearbox'), trim: d.has('trim') ? g('trim') : c.trim || '', options: d.getAll('options'), description: g('description'), restauri: { tipo: g('restauro'), testo: g('restauroTesto') }, contact: { phone: g('phone'), email: g('email') } });
  c.interventi = Object.fromEntries([...d.entries()].filter(([k]) => k.startsWith('w-')).map(([k, v]) => [k.slice(2), v]));
  c.none = {}; for (const k of ['certificazioni', 'documenti']) { const a = d.getAll(k); c.none[k] = a.find(x => x === 'nessuna' || x === 'non_so') || ''; c[k] = a.filter(x => x !== 'nessuna' && x !== 'non_so'); }
  if (c.versionId === 'altra') c.custom = Object.fromEntries(['brand', 'model', 'name', 'gen', 'cc', 'cyl', 'cv', 'fuel', 'body'].map(k => [k, g('c-' + k)]));
  return c;
}
async function publish(form) {
  const c = readSell(form), err = $('#sell-err'); form.querySelectorAll('.invalid').forEach(e => e.classList.remove('invalid')); err.textContent = '';
  const bad = [];
  for (const e of form.elements) if (e.willValidate && !e.checkValidity()) bad.push(e.closest('.work,.seg,.f') || e);
  for (const k of ['certificazioni', 'documenti']) if (!c[k].length && !c.none[k]) bad.push(form.querySelector(`[data-group=${k}]`));
  if (bad.length) { bad.forEach(e => e.classList.add('invalid')); err.textContent = `Completa i campi evidenziati (${new Set(bad).size}). Se non conosci una risposta, scegli «Non lo so».`; bad.sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1)[0].scrollIntoView({ block: 'center' }); return; }
  const btn = form.querySelector('.btn'); btn.disabled = true; btn.textContent = 'Salvo…';
  try {
    const hex = Object.entries(HEX).find(([k]) => c.color.toLowerCase().includes(k))?.[1] || '#7b8a8a', other = c.versionId === 'altra';
    let cover = '';
    if (c.photos.length) cover = await resize(toBlob(c.photos[0]), 640, 110000);
    const rec = { versionId: other ? null : c.versionId, custom: other ? { ...c.custom, art: ART[c.custom.body] || 'sedan' } : null, year: c.year, km: c.km, price: c.price, country: c.country, city: c.city, owners: c.owners, cond: c.cond, orig: c.orig, color: c.color, hex, trim: c.trim || '', gearbox: c.gearbox, options: c.options, interventi: c.interventi, restauri: c.restauri, certificazioni: c.certificazioni, documenti: c.documenti, description: c.description, cover };
    if (c.id) rec.id = c.id;
    const id = await store.saveListing(rec, c.photos, c.contact);
    const was = c.id; state.sell = null; await refresh(); toast(was ? 'Modifiche salvate' : 'Annuncio pubblicato'); go('auto-' + id);
  } catch (e) { console.error(e); err.textContent = 'Non sono riuscito a salvare l’annuncio. Quello che hai scritto è ancora qui: controlla la connessione e riprova.'; btn.disabled = false; btn.textContent = c.id ? 'Salva le modifiche' : 'Pubblica l’annuncio'; }
}
function analyze(text) {
  const a = readAd(text); let h = 0; for (const ch of text) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
  state.adText = text; state.external = { ...a, id: 'esterno-' + (h >>> 0).toString(36), external: true };
}

const ACT = {
  close: () => dlg.close(), login: () => login(), all: () => { state.filters = {}; state.query = ''; if (route()[0] === 'catalogo') render(); },
  example: e => search(EXAMPLES[+e.dataset.i]), unfilter: e => { state.filters = removeFilter(state.filters, e.dataset.key); render(true); },
  fav: e => needUser(async () => { const id = e.dataset.id, on = !state.favs.has(id); on ? state.favs.add(id) : state.favs.delete(id); document.querySelectorAll(`.fav[data-id="${CSS.escape(id)}"]`).forEach(b => b.setAttribute('aria-pressed', on)); try { await store.setFavorite(id, on); if (on) store.log('favorite', carById(id)?.versionId); toast(on ? 'Salvata tra i preferiti' : 'Tolta dai preferiti'); } catch { on ? state.favs.delete(id) : state.favs.add(id); toast('Non sono riuscito a salvare. Riprova.'); render(true); } }),
  unlock: e => needUser(() => unlock(+e.dataset.level, e.dataset.id)), buy: e => { const { plan, id } = e.dataset; return needUser(() => buy(plan, id)); }, credit: e => buy('credito', e.dataset.id),
  contact: e => needUser(async () => {
    const c = carById(e.dataset.id), s = specs(c); let k = null; if (!c.demo) try { k = await store.contact(c.id); } catch (x) { console.error(x); }
    if (c.demo) return dialog(`<h2>Annuncio dimostrativo</h2><p>Dietro questa ${esc(s.title)} non c’è un venditore reale, quindi il messaggio non può partire. Sugli annunci veri qui trovi il modulo e i recapiti di chi vende.</p><button class="btn" data-act="close">Ho capito</button>`);
    dialog(`<h2>Scrivi a ${esc(c.sellerName)}</h2><p>${esc(s.title)}, ${eur(c.price)}</p><form data-form="message" data-id="${esc(c.id)}"><div class="f"><label for="mt">Messaggio</label><textarea id="mt" name="text" rows="5" maxlength="2000" required>Buongiorno, l’auto è ancora disponibile? Vorrei sapere quali interventi può documentare.</textarea><p class="hint">Il venditore vedrà il tuo nome e la tua email (${esc(store.user.email)}).</p></div><p class="err" id="msg-err" role="alert"></p><button class="btn">Invia il messaggio</button></form>${k ? `<p>Oppure: ${k.phone ? `telefono <b>${esc(k.phone)}</b>, ` : ''}email <b>${esc(k.email)}</b></p>` : ''}`);
  }),
  google: async () => { try { await store.signInGoogle(); await logged(); } catch (e) { authErr(e); } },
  reset: async () => { const m = $('#le').value; if (!m) { $('#login-err').textContent = 'Scrivi prima la tua email.'; return; } try { await store.resetPassword(m); } catch (e) { if (e.code !== 'auth/user-not-found') return authErr(e); } $('#login-err').textContent = 'Se l’indirizzo è registrato, riceverai un’email per scegliere una nuova password.'; },
  logout: async () => { await store.signOut(); state.sell = null; await loadUser(); render(); },
  sample: () => { analyze(P.SAMPLE_AD); render().then(() => $('#result')?.scrollIntoView()); },
  'sell-new': () => { state.sell = null; }, 'sell-cancel': () => { state.sell = null; go('profilo'); },
  rmphoto: e => { state.sell.photos.splice(+e.dataset.i, 1); drawThumbs(); },
  edit: async e => { const c = carById(e.dataset.id); try { const [photos, contact] = await Promise.all([store.photos(c.id), store.contact(c.id)]); state.sell = { ...structuredClone(c), versionId: c.versionId || 'altra', photos, contact, none: { certificazioni: c.certificazioni.length ? '' : 'nessuna', documenti: c.documenti.length ? '' : 'nessuna' } }; go('vendi'); } catch (x) { console.error(x); toast('Non riesco ad aprire l’annuncio. Riprova.'); } },
  sold: e => { const c = carById(e.dataset.id); dialog(`<h2>A quanto l’hai venduta?</h2><p>Il prezzo di vendita reale rende più precise le valutazioni di tutti.</p><form data-form="sold" data-id="${esc(c.id)}"><div class="f"><label for="sp">Prezzo finale (€)</label><input id="sp" name="price" type="number" min="1" max="50000000" required value="${c.price}"></div><button class="btn">Segna come venduta</button></form>`); },
  delete: e => { const c = carById(e.dataset.id); dialog(`<h2>Eliminare l’annuncio?</h2><p>${esc(specs(c).title)} sparirà dal catalogo con le sue foto. Non si può annullare.</p><div class="row"><button class="btn red" data-act="delete-yes" data-id="${esc(c.id)}">Elimina l’annuncio</button><button class="btn line" data-act="close">Tienilo</button></div>`); },
  'delete-yes': async e => { try { await store.removeListing(e.dataset.id); await refresh(); dlg.close(); toast('Annuncio eliminato'); render(true); } catch (x) { console.error(x); toast('Non sono riuscito a eliminarlo. Riprova.'); } }
};
async function search(text) {
  state.query = text; const local = parseQuery(text); state.filters = local; go('catalogo');
  const better = await aiParse(text, local); if (better !== local && state.query === text) { state.filters = better; render(true); }
  for (const v of better.versions || []) store.log('search', v);
}
const FORM = {
  nl: f => { const t = f.q.value.trim(); if (t) return search(t); state.query = ''; state.filters = {}; go('catalogo'); },
  'demo-login': async f => { await store.signInDemo(f.elements.name.value.trim()); await logged(); },
  login: async (f, sub) => { const e = f.elements.email.value.trim(), p = f.elements.password.value; try { if (sub?.value === 'up') await store.signUpEmail(f.elements.name.value.trim() || e.split('@')[0], e, p); else await store.signInEmail(e, p); await logged(); } catch (x) { authErr(x); } },
  message: async f => { const c = carById(f.dataset.id); try { await store.sendMessage({ listingId: c.id, title: `${specs(c).title} ${c.year}`.slice(0, 160), sellerId: c.sellerId, text: f.text.value.trim() }); store.log('contact', c.versionId); dlg.close(); toast('Messaggio inviato'); } catch (x) { console.error(x); $('#msg-err').textContent = 'Messaggio non inviato. Riprova.'; } },
  sold: async f => { try { await store.markSold(f.dataset.id, Math.round(+f.price.value)); await refresh(); dlg.close(); toast('Segnata come venduta'); render(true); } catch (x) { console.error(x); toast('Non sono riuscito a salvare. Riprova.'); } },
  sell: publish,
  analyze: async f => {
    const err = $('#ad-err'); let text = f.ad.value.trim(); const files = [...(f.img.files || [])].slice(0, 4);
    if (files.length) { err.textContent = 'Leggo le immagini…'; try { text = `${text}\n${await aiReadImages(await Promise.all(files.map(x => resize(x, 1600, 1500000))))}`.trim(); } catch (x) { console.error(x); if (!text) { err.textContent = 'Non sono riuscito a leggere le immagini. Incolla il testo dell’annuncio.'; return; } } }
    if (text.length < 15) { err.textContent = 'Incolla almeno modello, anno e chilometri.'; return; }
    analyze(text); await render(); $('#result')?.scrollIntoView();
  }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) { if (b.tagName === 'BUTTON') e.preventDefault(); Promise.resolve(ACT[b.dataset.act]?.(b)).catch(x => { console.error(x); toast('Qualcosa non ha funzionato. Riprova.'); }); } else if (e.target === dlg) dlg.close(); });
document.addEventListener('submit', e => { const f = e.target; if (!f.dataset.form) return; e.preventDefault(); Promise.resolve(FORM[f.dataset.form](f, e.submitter)).catch(x => { console.error(x); toast('Qualcosa non ha funzionato. Riprova.'); }); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'q') { e.preventDefault(); e.target.form.requestSubmit(); } });
document.addEventListener('change', async e => {
  const t = e.target, d = t.dataset;
  if (d.filter) {
    const f = state.filters, k = d.filter, set = (key, v) => { if (v === '' || v === undefined || v === false || (Array.isArray(v) && !v.length)) delete f[key]; else f[key] = v; };
    if (k === 'brand') { set('brands', t.value ? [t.value] : []); delete f.versions; delete f.gen; delete f.trim; } else if (k === 'documented') set(k, t.checked);
    else if (k === 'option') set('options', t.checked ? [...(f.options || []), t.value] : (f.options || []).filter(o => o !== t.value));
    else set(k, t.type === 'number' || k === 'cyl' ? (t.value === '' ? '' : +t.value) : t.value);
    const open = $('#filters').open, id = t.id; await render(true); $('#filters').open = open; if (id) document.getElementById(id)?.focus({ preventScroll: true });
  } else if (d.cmp) { state.cmp[+d.cmp] = t.value; const id = t.id; await render(true); document.getElementById(id).focus({ preventScroll: true }); }
  else if (d.ext) { state.external[d.ext] = d.ext === 'versionId' ? t.value : t.value === '' ? undefined : +t.value; const id = t.id; if (d.ext === 'versionId') { const o = state.external, re = readAd(state.adText); o.interventi = {}; for (const i of issuesOf(versionById[t.value])) for (const s of state.adText.split(/(?<!\d)[.;\n!]+|[.;\n!]+(?!\d)/)) if (i.re.test(s)) o.interventi[i.id] = re.interventi[i.id] || (/fattur|ricevut/i.test(s) ? 'documentato' : 'dichiarato'); } await render(true); document.getElementById(id)?.focus({ preventScroll: true }); }
  else if (t.id === 's-versionId') { readSell(t.form); state.sell.year = undefined; await render(true); $('#s-versionId').focus({ preventScroll: true }); }
  else if (t.id === 's-photos') { const files = [...t.files].slice(0, 8 - state.sell.photos.length); for (const f of files) try { state.sell.photos.push(await resize(f, 1400, 650000)); } catch { toast('Una foto non è leggibile: usa JPG o PNG.'); } t.value = ''; drawThumbs(); }
  else if (t.closest('[data-group]') && t.checked) t.closest('[data-group]').querySelectorAll('input').forEach(i => { if (i !== t && (d.none !== undefined || i.dataset.none !== undefined)) i.checked = false; });
});
// Prima di lasciare il modulo di vendita conserva ciò che è stato scritto.
addEventListener('hashchange', () => { const f = $('form[data-form=sell]'); if (f && state.sell) readSell(f); if (dlg.open) dlg.close(); render(); });

$('#logo').innerHTML = logo;
await Promise.all([initStore(), fetch('img/foto/manifest.json').then(r => r.ok ? r.json() : {}).then(m => { state.photos = m; }).catch(() => {})]);
$('#modeline').textContent = store.mode === 'demo' ? 'Versione dimostrativa: auto, prezzi e segnali sono inventati e ciò che inserisci resta in questo browser.' : 'Le auto indicate come dimostrative, i segnali di mercato e i costi sono inventati a scopo di prova.';
await loadUser();
store.onChange(async () => { await loadUser(); if (store.mode === 'firebase') render(true); });
await render();
