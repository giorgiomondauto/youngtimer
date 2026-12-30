export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const eur = n => `${num(n)} €`;
export const km = n => `${num(n)} km`;
export const pct = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}%`;
export const round100 = n => Math.round(n / 100) * 100;
export const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'");
export const hexOk = h => /^#[0-9a-f]{6}$/i.test(h) ? h : '#7b8a8a';
export const imgOk = s => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s || '') ? s : '';
export const YEAR = new Date().getFullYear();
// Classe d'età: d'epoca oltre 30 anni, youngtimer 20-30 anni, moderna sotto i 20.
export const ageClass = year => YEAR - year > 30 ? "D'epoca" : YEAR - year >= 20 ? 'Youngtimer' : 'Recente';
// Generatore casuale ripetibile, per i dati dimostrativi.
export function rng(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
