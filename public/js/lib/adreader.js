// B. Lettura di un annuncio trovato altrove: ricava versione, anno, km, prezzo e interventi dal testo.
import { parseQuery } from './search.js';
import { versionById, issuesOf } from '../data/versions.js';
import { norm } from './util.js';

const PROOF = /fattur|ricevut|document(?!o d)|dimostrabil|tagliandi timbrati/i;
const NEG = /\b(da (fare|sostituire|rifare|cambiare|rivedere)|non (e |è )?(stat[ao] )?(mai )?(fatt|sostituit|rifatt)|mai (fatt|sostituit|cambiat))/i;

export function readAd(text) {
  const t = norm(text), out = { interventi: {}, documenti: [], options: [], certificazioni: [], cond: 3, owners: 2, country: 'Italia', orig: 'non_so', restauri: { tipo: 'non_so', testo: '' } };
  const f = parseQuery(text);
  if (f.versions?.length) out.versionId = f.versions[0];
  const y = t.match(/(?:anno|del|immatricolat\w*(?: nel)?|imm\.?)[: ]*((?:19[4-9]|20[0-2])\d)\b/) || t.match(/\b((?:19[4-9]|20[0-2])\d)\b(?! ?(?:km|€|euro|cc))/);
  if (y) out.year = +y[1];
  const n = s => +s.replace(/\D/g, '');
  const k = t.match(/(\d{1,3}(?:[. ]\d{3})+|\d{4,6}) ?(?:km|chilometri)/) || t.match(/(?:km|chilometr\w+)[: ]*(\d{1,3}(?:[. ]\d{3})+|\d{4,6})/) || t.match(/(\d{2,3}) ?(?:mila|k) ?(?:km|chilometri)/);
  if (k) out.km = n(k[1]) < 1000 ? n(k[1]) * 1000 : n(k[1]);
  const p = t.match(/(?:€|euro|prezzo|richiesta|chiedo)[: ]*€? ?(\d{1,3}(?:[. ]\d{3})+|\d{4,6})/) || t.match(/(\d{1,3}(?:[. ]\d{3})+|\d{4,6}) ?(?:€|euro|eur\b)/);
  if (p) out.price = n(p[1]);
  if (f.orig) out.orig = 'originale'; else if (/scarico sportivo|assetto|rimappat|elaborat|modificat/.test(t)) out.orig = 'modificata';
  if (f.ownersMax === 1) out.owners = 1; else { const o = t.match(/(secondo|terzo|quarto|2|3|4) propriet/); if (o) out.owners = { secondo: 2, terzo: 3, quarto: 4 }[o[1]] || +o[1]; }
  if (f.country) out.country = f.country;
  if (/fattur/.test(t)) out.documenti.push('Fatture');
  if (/libretto (dei )?tagliandi|libretto service|tagliandi (timbrati|certificati)/.test(t)) out.documenti.push('Libretto tagliandi');
  if (f.cert) out.certificazioni.push(f.cert);
  out.options = f.options || [];
  // Ogni frase viene letta da sola: la prova deve stare vicino all'intervento.
  const sentences = String(text).split(/(?<!\d)[.;\n!]+|[.;\n!]+(?!\d)/);
  for (const i of issuesOf(versionById[out.versionId])) for (const s of sentences) if (i.re.test(s)) {
    const st = NEG.test(s) ? 'non_fatto' : PROOF.test(s) && !/senza (fattur|document|ricevut)|non ho (la |il |le )?(fattur|document|ricevut)/i.test(s) ? 'documentato' : 'dichiarato';
    if (out.interventi[i.id] !== 'documentato') out.interventi[i.id] = st;
  }
  if (/restaur/.test(t)) out.restauri = { tipo: /restauro (totale|completo)|completamente restaurat/.test(t) ? 'completo' : 'parziale', testo: '' };
  out.vague = /manutenzione (completa|regolare|maniacale|perfetta)|tagliandata|sempre tagliand/.test(t);
  return out;
}
