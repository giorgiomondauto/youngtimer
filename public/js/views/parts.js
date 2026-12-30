import { esc, eur, km, num, pct, ageClass, imgOk } from '../lib/util.js';
import { specs } from '../lib/search.js';
import { versionById, versionName } from '../data/versions.js';
import { technicalReport, STATUS } from '../lib/analysis.js';
import { valuation } from '../lib/valuation.js';
import { forecast, demandScore } from '../lib/forecast.js';
import { realComparables } from '../lib/store.js';
import { carArt } from './art.js';
import { state } from '../state.js';

// Foto: quella del venditore, poi la foto libera del modello, infine l'illustrazione.
export function picture(car) {
  const s = specs(car), own = imgOk(car.cover), ph = state.photos[car.versionId];
  if (own) return `<img src="${own}" alt="${esc(s.title)}" loading="lazy">`;
  if (ph && car.demo) return `<img src="${esc(ph.src)}" alt="${esc(s.title)}, foto illustrativa del modello" loading="lazy">`;
  return carArt(s.art, car.hex, car.id, esc(`${s.title}, illustrazione`));
}
export const versionPic = v => state.photos[v.id] ? `<img src="${esc(state.photos[v.id].src)}" alt="${esc(versionName(v))}" loading="lazy">` : carArt(v.art, { 'bmw-118i-e87': '#a9b0b5', 'bmw-130i-e87': '#23262b' }[v.id] || '#1a5256', v.id, esc(versionName(v)));
const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15.4 3.5 9.2A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.4c0 6.2-8.5 11.3-8.5 11.3Z"/></svg>';
export const favBtn = id => `<button class="fav" data-act="fav" data-id="${esc(id)}" aria-pressed="${state.favs.has(id)}" aria-label="Salva tra i preferiti">${heart}</button>`;
export function carCard(car, why = '') {
  const s = specs(car), d = Object.values(car.interventi || {}), n = d.filter(x => x === 'documentato').length;
  return `<article class="car"><div class="pic">${picture(car)}<span class="tag">${car.status === 'venduto' ? 'Venduta' : ageClass(car.year)}</span></div>${favBtn(car.id)}
  <h3><a href="#auto-${esc(car.id)}">${esc(s.title)}</a></h3><p class="meta">${esc(car.year)}, ${km(car.km)}, ${esc(car.city)}</p><p class="price">${eur(car.price)}</p>
  <p class="docs">${n ? `${n} interventi documentati su ${d.length}` : 'Nessun intervento documentato'}</p>${why ? `<p class="why">Quasi: ${esc(why)}</p>` : ''}</article>`;
}
export function gauge(score) {
  const pt = (a, r) => [150 + Math.cos(a) * r, 150 + Math.sin(a) * r].map(x => x.toFixed(1)), A = x => (135 + x * 2.7) * Math.PI / 180;
  const arc = (a, b, r) => `M${pt(A(a), r)} A${r},${r} 0 ${(b - a) * 2.7 > 180 ? 1 : 0} 1 ${pt(A(b), r)}`;
  return `<svg class="gauge" viewBox="0 0 300 300" role="img" aria-label="Potenziale ${score} su 100"><circle cx="150" cy="150" r="146" fill="#cdd6d5"/><circle cx="150" cy="150" r="138" fill="#10393c"/>
  <path d="${arc(70, 100, 118)}" stroke="#f5c21b" stroke-width="8" fill="none"/>
  ${Array.from({ length: 21 }, (_, i) => { const v = i * 5, big = i % 4 === 0; return `<path d="M${pt(A(v), 124)} L${pt(A(v), big ? 106 : 114)}" stroke="#fff" stroke-width="${big ? 4 : 2}"/>${big ? `<text x="${pt(A(v), 88)[0]}" y="${+pt(A(v), 88)[1] + 6}" fill="#fff" font-size="17" font-weight="600" text-anchor="middle">${v}</text>` : ''}`; }).join('')}
  <path d="M${pt(A(score) + Math.PI / 2, 6)} L${pt(A(score), 108)} L${pt(A(score) - Math.PI / 2, 6)} L${pt(A(score) + Math.PI, 26)}Z" fill="#e2503f"/><circle cx="150" cy="150" r="13" fill="#dfe6e5"/>
  <text x="150" y="222" fill="#fff" font-size="40" font-weight="700" text-anchor="middle">${score}</text><text x="150" y="246" fill="#bfe3da" font-size="14" text-anchor="middle">potenziale su 100</text></svg>`;
}
const SIG = [['prezzi', 'Prezzi'], ['ricerche', 'Ricerche'], ['discussioni', 'Discussioni positive'], ['social', 'Interesse social'], ['offerta', 'Esemplari disponibili'], ['tempo', 'Tempo di vendita']];
export const signalBars = v => `<div class="bars" role="list">${SIG.map(([k, l]) => { const x = v.signals[k], w = Math.min(50, Math.abs(x) * .75); return `<div class="bar" role="listitem"><span>${l}</span><span class="tr"><i class="${x < 0 ? 'neg' : ''}" style="width:${w}%;${x < 0 ? 'right' : 'left'}:50%"></i></span><b>${pct(x)}</b></div>`; }).join('')}</div>`;

/* ---- report ---- */
const LEVEL = { 1: ['Report tecnico', '4,99 €'], 2: ['Report tecnico ed economico', '9,99 €'], 3: ['Report completo', '14,99 €'] };
const lock = (lvl, car, teaser) => `<div class="lock"><p>${teaser}</p><button class="btn" data-act="unlock" data-level="${lvl}" data-id="${esc(car.id)}">Sblocca il ${LEVEL[lvl][0].toLowerCase()}, ${LEVEL[lvl][1]}</button></div>`;

export function reportSections(car, level) {
  const v = versionById[car.versionId], t = technicalReport(car, v), val = valuation(car, v, v ? realComparables(v.id, car.id) : []);
  const tech = `<section class="report" id="r-tecnico"><h2>Report tecnico</h2><p class="mute">Problemi ricorrenti ${v ? `della ${esc(versionName(v))}` : 'per auto di questa età'}, confrontati con età, chilometri e interventi dichiarati.</p>
  ${level >= 1 ? `<div class="scroll"><table><thead><tr><th>Intervento</th><th>Stato</th><th class="n">Costo ipotetico</th></tr></thead><tbody>${t.rows.map(r => `<tr><td>${r.name}</td><td class="st ${STATUS[r.status].cls}">${STATUS[r.status].label}</td><td class="n">${r.open ? eur(r.cost) : '0 €'}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="2">Se tutto ciò che è aperto fosse da fare</td><td class="n">${eur(t.total)}</td></tr></tfoot></table></div>
  <p class="note">Una fattura che manca lascia un dubbio aperto: da sola non dimostra un guasto. Costi dimostrativi.</p>
  <h3 style="margin-top:30px">Da controllare durante la visita</h3><ul class="checklist">${t.checklist.map(c => `<li><label><input type="checkbox"><span><b>${c.title}</b>${c.text} ${c.ask}</span></label></li>`).join('')}</ul>`
  : lock(1, car, t.open.length ? `${t.open.length} interventi su ${t.rows.length} da chiarire prima di partire, a cominciare da: ${t.open[0].name.toLowerCase()}.` : 'Tutti gli interventi attesi risultano documentati. Il report include la lista per la visita.')}</section>`;
  if (!v) return tech + `<section class="report"><h2>Valutazione e previsione</h2><p>Per questa versione non abbiamo ancora una scheda tecnica né abbastanza esemplari simili. Preferiamo non mostrare una stima.</p></section>`;
  const lo = Math.min(val.low, car.price || val.low) * .93, hi = Math.max(val.high, car.price || val.high) * 1.07, x = n => ((n - lo) / (hi - lo) * 100).toFixed(1), clamp = p => Math.max(12, Math.min(88, p));
  const eco = `<section class="report" id="r-economico"><h2>Valutazione economica</h2>${level >= 2 ? `
  <div class="cols"><div><p class="bigprice">${eur(val.value)}</p><p>Valore stimato, con fascia probabile tra ${eur(val.low)} e ${eur(val.high)}.</p>
  <div class="range"><i></i><i class="in" style="left:${x(val.low)}%;right:${(100 - x(val.high)).toFixed(1)}%"></i>${car.price ? `<b style="left:${x(car.price)}%"></b><span class="t" style="left:${clamp(x(car.price))}%">Richiesti ${eur(car.price)}</span>` : ''}<span class="l" style="left:${clamp(x(val.low))}%">${eur(val.low)}</span><span class="l" style="left:${clamp(x(val.high))}%">${eur(val.high)}</span></div>
  ${val.verdict ? `<p><b class="st ${val.verdict[1]}">${val.verdict[0]}.</b> ${val.verdict[2]}</p>` : ''}</div>
  <div><h3>Costo di possesso annuo</h3><table><tbody><tr><td>Bollo</td><td class="n">${eur(val.own.bollo)}</td></tr><tr><td>Assicurazione</td><td class="n">${eur(val.own.assicurazione)}</td></tr><tr><td>Manutenzione ordinaria</td><td class="n">${eur(val.own.manutenzione)}</td></tr></tbody><tfoot><tr><td>Totale all’anno</td><td class="n">${eur(val.own.annual)}</td></tr></tfoot></table>${level >= 1 ? `<p>Più ${eur(t.total)} una tantum, se tutti gli interventi aperti fossero da fare.</p>` : ''}</div></div>
  <h3 style="margin-top:34px">Esemplari simili</h3><p>Prezzo medio richiesto ${eur(val.asked)}, prezzo medio delle vendite confermate ${eur(val.sold)} (${val.nSold} vendite).</p>
  <div class="scroll"><table><thead><tr><th>Anno</th><th>Chilometri</th><th class="hide-s">Stato</th><th class="hide-s">Originalità</th><th class="hide-s">Proprietari</th><th class="hide-s">Paese</th><th>Tipo</th><th class="n">Prezzo</th></tr></thead><tbody>${val.comps.slice(0, 8).map(c => `<tr><td>${esc(c.year)}</td><td>${num(c.km)}</td><td class="hide-s">${esc(c.cond)} su 5</td><td class="hide-s">${esc(c.orig)}</td><td class="hide-s">${esc(c.owners)}</td><td class="hide-s">${esc(c.country)}</td><td>${c.kind === 'venduto' ? 'Vendita' : 'Richiesta'}</td><td class="n">${eur(c.price)}</td></tr>`).join('')}</tbody></table></div>
  <p class="note">Mercato dimostrativo. Ogni prezzo viene riportato alle condizioni di quest’auto prima del confronto. <a href="#metodo">Come calcoliamo</a></p>`
  : lock(2, car, `Il prezzo richiesto è giusto? Confrontiamo ${val.comps.length} esemplari simili e distinguiamo richieste e vendite confermate.`)}</section>`;
  const f = forecast(val.value, v);
  const fut = `<section class="report" id="r-previsione"><h2>Previsione della domanda</h2>${level >= 3 ? `<div class="cols"><div>${gauge(f.score)}<p style="text-align:center;margin-inline:auto">Affidabilità <b>${f.confidence.toLowerCase()}</b></p></div><div><h3>Segnali degli ultimi 12 mesi</h3>${signalBars(v)}<p>L’interesse cresce di ${num(Math.abs(f.gap))} punti ${f.gap >= 0 ? 'più' : 'meno'} dei prezzi. Una regola semplice, basata solo su prezzi passati e rarità, darebbe ${f.baseline} su 100.</p></div></div>
  <div class="scen"><div><span>Valore attuale</span><b>${eur(val.value)}</b></div><div><span>Scenario a 3 anni</span><b>${eur(f.y3)}</b><span>da ${eur(f.r3[0])} a ${eur(f.r3[1])}</span></div><div><span>Scenario a 5 anni</span><b>${eur(f.y5)}</b><span>da ${eur(f.r5[0])} a ${eur(f.r5[1])}</span></div></div>
  <p class="note">Numeri dimostrativi. Il metodo non è ancora stato validato su dati storici e non è un consiglio d’investimento: il valore può anche scendere.</p>`
  : lock(3, car, 'Gli acquirenti stanno iniziando a cercare questa versione? Segnali di domanda e scenari a 3 e 5 anni.')}</section>`;
  return tech + eco + fut;
}
export const radarRows = (vs, n) => vs.map(v => ({ v, d: demandScore(v) })).sort((a, b) => b.d.score - a.d.score).slice(0, n)
  .map(({ v, d }) => `<tr><td><a href="#versione-${v.id}">${esc(versionName(v))}</a></td><td><div class="meter"><i style="width:${d.score}%"></i></div></td><td class="n"><b>${d.score}</b></td><td class="n">${pct(d.attention)}</td><td class="n">${pct(v.signals.prezzi)}</td><td class="n hide-s">${pct(v.signals.offerta)}</td></tr>`).join('');
export const radarTable = (vs, n = 99) => `<div class="scroll"><table class="radar"><thead><tr><th>Versione</th><th>Potenziale</th><th class="n"></th><th class="n">Interesse</th><th class="n">Prezzi</th><th class="n hide-s">Disponibili</th></tr></thead><tbody>${radarRows(vs, n)}</tbody></table></div>`;
