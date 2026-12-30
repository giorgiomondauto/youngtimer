// D. Previsione della domanda. Punteggio trasparente: quanto l'interesse cresce PIÙ dei prezzi,
// quanto l'offerta si riduce e quanto la versione è rara. NON è ancora un modello validato.
import { round100 } from './util.js';

export function demandScore(v) {
  const s = v.signals;
  const attention = (s.ricerche + s.discussioni + s.social) / 3;
  const gap = attention - s.prezzi;
  const scarcity = (-s.offerta - s.tempo) / 2;
  const score = Math.round(Math.min(95, Math.max(5, 50 + .5 * gap + .45 * scarcity + 10 * (v.rarity - .5))));
  // Regola semplice con cui confrontare il modello (sezione 11): solo prezzi passati e rarità.
  const baseline = Math.round(Math.min(95, Math.max(5, 50 + 2 * s.prezzi + 40 * (v.rarity - .5))));
  const agree = [s.ricerche, s.discussioni, s.social, -s.offerta, -s.tempo].filter(x => Math.sign(x) === Math.sign(score - 50)).length;
  // "Alta" non è disponibile finché il metodo non è validato su dati storici.
  return { score, baseline, attention: Math.round(attention), gap: Math.round(gap), scarcity: Math.round(scarcity), confidence: agree >= 4 ? 'Media' : 'Bassa' };
}
export function forecast(value, v) {
  const d = demandScore(v), x = d.score - 50;
  const y3 = value * (1 + x * .002034) ** 3, y5 = value * (1 + x * .00225) ** 5;
  const band = d.confidence === 'Media' ? [.12, .2] : [.18, .28];
  return { ...d, y3: round100(y3), y5: round100(y5), r3: [round100(y3 * (1 - band[0])), round100(y3 * (1 + band[0]))], r5: [round100(y5 * (1 - band[1])), round100(y5 * (1 + band[1]))] };
}
