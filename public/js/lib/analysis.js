// B. Analisi tecnica: confronta i problemi ricorrenti della versione con età, km e interventi.
import { issuesOf } from '../data/versions.js';
import { YEAR } from './util.js';

export const STATUS = {
  documentato: { label: 'Documentato', cls: 'ok' },
  dichiarato: { label: 'Dichiarato, senza prova', cls: 'warn' },
  verificare: { label: 'Da verificare', cls: 'warn' },
  non_so: { label: 'Il venditore non lo sa', cls: 'warn' },
  non_dovuto: { label: 'Non ancora previsto', cls: 'mute' }
};

export function technicalReport(car, version) {
  const age = Math.max(0, YEAR - car.year);
  const rows = issuesOf(version).map(i => {
    const said = car.interventi?.[i.id];
    // Sotto l'80% della soglia di km e di età l'intervento non è ancora atteso.
    const due = (i.km > 0 && car.km >= i.km * .8) || age >= i.years * .8;
    let status = 'verificare';
    if (said === 'documentato') status = 'documentato';
    else if (!due) status = 'non_dovuto';
    else if (said === 'dichiarato') status = 'dichiarato';
    else if (said === 'non_so') status = 'non_so';
    const open = !['documentato', 'non_dovuto'].includes(status);
    return { ...i, status, open, cost: open ? i.cost : 0, declared: said === 'dichiarato' };
  });
  const open = rows.filter(r => r.open);
  const checklist = open.map(r => ({ title: r.name, text: r.check, ask: r.declared ? 'Chiedi una prova del lavoro: fattura, foto o contatto dell’officina.' : '' }));
  const docs = car.documenti || [];
  if (!docs.includes('Fatture')) checklist.push({ title: 'Fatture', text: 'L’annuncio non le cita: chiedi se esistono, anche parziali.', ask: '' });
  if (!docs.includes('Libretto tagliandi')) checklist.push({ title: 'Chilometraggio', text: 'Senza libretto tagliandi confronta i km con le revisioni sul Portale dell’Automobilista (auto italiane).', ask: '' });
  if (!car.restauri || car.restauri.tipo === 'non_so') checklist.push({ title: 'Restauri precedenti', text: 'Il venditore non li conosce: misura lo spessore della vernice in più punti.', ask: '' });
  return { rows, open, checklist, total: open.reduce((s, r) => s + r.cost, 0), documented: rows.filter(r => r.status === 'documentato').length };
}
