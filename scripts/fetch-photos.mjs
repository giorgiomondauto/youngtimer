// Scarica foto con licenza libera da Wikimedia Commons, con autore e licenza.
// Gira nel workflow di deploy. Se una foto manca, il sito mostra l'illustrazione: il deploy non si ferma.
import { mkdir, writeFile, readFile, access } from 'node:fs/promises';
import { VERSIONS } from '../public/js/data/versions.js';

const OUT = new URL('../public/img/foto/', import.meta.url);
const UA = { 'User-Agent': 'youngtimer-site/0.1 (https://github.com/giorgiomondauto/youngtimer)' };
// Per usare una foto precisa indica il nome del file su Commons. Altrimenti si usa la foto principale della voce Wikipedia.
const FILES = { hero: '0 Fiat 500 - Rome.JPG', 'fiat-500-l': '' };

const wait = ms => new Promise(r => setTimeout(r, ms));
export async function api(host, params, get = fetch) {
  const u = `https://${host}/w/api.php?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`;
  for (let i = 0; ; i++) { const r = await get(u, { headers: UA, signal: AbortSignal.timeout(20000) }); if (r.ok) return r.json(); if (i === 2) throw new Error(`HTTP ${r.status}`); await wait(1500 * (i + 1)); }
}
const strip = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
export const freeLicense = l => /^(cc0|cc[ -]by(-sa)?[ -]\d|public domain|pd\b)/i.test(l || '');

export async function resolve(key, article, file, width, get = fetch) {
  if (!file) { const j = await api('en.wikipedia.org', { action: 'query', titles: article, prop: 'pageimages', piprop: 'name', redirects: '1' }, get); file = j.query?.pages?.[0]?.pageimage; if (!file) throw new Error('voce senza foto'); }
  const j = await api('commons.wikimedia.org', { action: 'query', titles: 'File:' + file, prop: 'imageinfo', iiprop: 'url|extmetadata|mime', iiurlwidth: String(width) }, get);
  const p = j.query?.pages?.[0], i = p?.imageinfo?.[0]; if (!i) throw new Error('file non trovato: ' + file);
  const m = i.extmetadata || {}, license = strip(m.LicenseShortName?.value);
  if (!freeLicense(license)) throw new Error('licenza non utilizzabile: ' + license);
  if (!/^image\/(jpeg|png|webp)$/.test(i.mime)) throw new Error('formato non supportato');
  const https = u => /^https:\/\//.test(u || '') ? u : /^http:\/\//.test(u || '') ? u.replace('http:', 'https:') : '';
  return { url: i.thumburl || i.url, meta: { src: `img/foto/${key}.${i.mime.slice(6).replace('jpeg', 'jpg')}`, title: p.title.replace(/^File:/, ''), author: strip(m.Artist?.value) || 'Autore indicato su Commons', license, licenseUrl: https(m.LicenseUrl?.value), page: https(i.descriptionurl) } };
}
async function main() {
  await mkdir(OUT, { recursive: true });
  let man = {}; try { man = JSON.parse(await readFile(new URL('manifest.json', OUT), 'utf8')); } catch { /* prima volta */ }
  const jobs = [['hero', 'Fiat 500', FILES.hero, 1920], ...VERSIONS.map(v => [v.id, v.photo, FILES[v.id], 960])];
  let ok = 0;
  for (const [key, article, file, width] of jobs) {
    try {
      if (man[key]) { try { await access(new URL('../../' + man[key].src, OUT)); ok++; continue; } catch { delete man[key]; } }
      const { url, meta } = await resolve(key, article, file, width);
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(`download HTTP ${r.status}`);
      await writeFile(new URL('../../' + meta.src, OUT), Buffer.from(await r.arrayBuffer()));
      man[key] = meta; ok++; console.log(`ok    ${key}: ${meta.title} (${meta.license})`); await wait(600);
    } catch (e) { delete man[key]; console.log(`::warning::${key}: ${e.message}`); }
  }
  await writeFile(new URL('manifest.json', OUT), JSON.stringify(man, null, 1));
  console.log(`${ok} foto su ${jobs.length}`);
}
if (process.argv[1] && import.meta.url.endsWith('/scripts/fetch-photos.mjs') && process.argv[1].endsWith('fetch-photos.mjs')) await main();
