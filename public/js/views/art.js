// Illustrazioni generiche per tipo di carrozzeria: si usano quando manca una foto.
// Non riproducono un modello preciso.
import { hexOk, rng } from '../lib/util.js';

// b: contorno [x, y, raggio]; g: vetri; p: montanti; w: ruote [posteriore, anteriore, raggio]
const SHAPES = {
  sedan80: { b: [[28,146,4],[22,112,6],[28,95,6],[104,91,8],[134,59,10],[218,58,14],[254,91,10],[352,97,8],[372,106,6],[376,146,4]], g: [[112,90],[138,65],[215,64],[246,90]], p: [178], w: [92,308,23], lamp: 'rect', chrome: 1, doors: [106,178,250] },
  sedan: { b: [[30,146,10],[20,116,14],[32,94,14],[98,88,20],[142,56,26],[212,55,30],[262,88,24],[348,97,28],[378,116,14],[376,146,8]], g: [[108,87],[146,62],[210,61],[252,88]], p: [178], w: [94,306,26], lamp: 'swept', doors: [110,178,252] },
  hatch: { b: [[60,146,4],[52,112,6],[58,90,6],[84,58,10],[206,56,14],[244,90,10],[330,96,8],[348,106,6],[352,146,4]], g: [[70,89],[90,63],[203,62],[236,89]], p: [128], w: [104,298,23], lamp: 'rect', doors: [130,240] },
  hatchM: { b: [[58,146,10],[46,114,14],[58,88,16],[90,53,22],[196,50,34],[258,87,24],[336,98,26],[360,118,12],[358,146,8]], g: [[72,87],[98,59],[195,57],[248,87]], p: [138,186], w: [104,300,27], lamp: 'swept', doors: [136,250] },
  city: { b: [[98,146,6],[88,122,22],[104,92,26],[136,54,30],[204,53,26],[232,90,14],[290,96,26],[312,124,14],[308,146,6]], g: [[124,88],[144,60],[202,59],[226,88]], p: [166], w: [132,272,20], lamp: 'round', chrome: 1, doors: [164,232], small: 1 },
  cityM: { b: [[84,146,8],[74,116,16],[86,84,18],[112,48,24],[204,46,30],[252,86,22],[312,98,24],[330,122,12],[328,146,6]], g: [[98,83],[120,54],[203,52],[243,86]], p: [152], w: [122,284,25], lamp: 'swept', doors: [152,246] },
  spider: { b: [[44,146,6],[32,120,14],[48,98,18],[150,94,10],[232,94,6],[338,100,26],[366,122,12],[362,146,6]], g: [[210,94],[196,66],[202,65],[236,94]], open: 1, w: [102,302,24], lamp: 'low', chrome: 1, doors: [156,234] },
  coupe: { b: [[36,146,6],[26,118,10],[40,92,12],[152,57,34],[210,56,22],[256,92,14],[346,102,22],[372,120,10],[370,146,6]], g: [[84,90],[154,63],[208,62],[247,91]], p: [146], w: [98,306,25], lamp: 'low', doors: [146,254] },
  coupe60: { b: [[40,146,6],[28,114,8],[40,94,8],[112,90,10],[148,58,12],[214,57,14],[248,90,8],[350,96,12],[366,110,8],[368,146,5]], g: [[120,89],[152,63],[212,62],[240,89]], p: [148], w: [100,304,22], lamp: 'round', chrome: 1, doors: [146,246] },
  bubble: { b: [[76,146,8],[62,118,26],[80,88,34],[124,52,46],[190,46,40],[238,90,12],[320,104,34],[338,124,10],[334,146,6]], g: [[98,88],[128,60],[190,54],[228,89]], p: [160], w: [106,306,22], lamp: 'round', chrome: 1, doors: [100,160,232], small: 1 }
};
const mix = (hex, to, a) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - a) + to * a).toString(16).padStart(2, '0')).join('');
function rounded(pts, close = true) {
  const n = pts.length, out = [];
  pts.forEach(([x, y, r = 3], i) => {
    const a = pts[(i - 1 + n) % n], c = pts[(i + 1) % n];
    const step = q => { const d = Math.hypot(q[0] - x, q[1] - y), k = Math.min(r, d / 2) / d; return [(x + (q[0] - x) * k).toFixed(1), (y + (q[1] - y) * k).toFixed(1)]; };
    const p = step(a), q = step(c);
    out.push(`${i ? 'L' : 'M'}${p} Q${x},${y} ${q}`);
  });
  return out.join(' ') + (close ? 'Z' : '');
}
function wheel(x, r, s, spokes) {
  const y = 146, ri = r * .66;
  const rim = s.chrome ? `<circle cx="${x}" cy="${y}" r="${ri}" fill="#d9dedf"/><circle cx="${x}" cy="${y}" r="${ri * .72}" fill="#aeb7b9"/><circle cx="${x}" cy="${y}" r="${ri * .42}" fill="#eef1f1"/>`
    : `<circle cx="${x}" cy="${y}" r="${ri}" fill="#59646a"/>${Array.from({ length: spokes }, (_, i) => { const a = i / spokes * 6.283 + .3; return `<line x1="${x}" y1="${y}" x2="${(x + Math.cos(a) * ri * .96).toFixed(1)}" y2="${(y + Math.sin(a) * ri * .96).toFixed(1)}" stroke="#dfe4e5" stroke-width="${(r * .15).toFixed(1)}"/>`; }).join('')}<circle cx="${x}" cy="${y}" r="${ri}" fill="none" stroke="#dfe4e5" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${ri * .24}" fill="#dfe4e5"/>`;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#1d2326"/>${rim}`;
}
let uid = 0;
export function carGroup(kind, hex) {
  const s = SHAPES[kind] || SHAPES.sedan, c = hexOk(hex), id = 'c' + (++uid), dark = mix(c, 0, .28), light = mix(c, 255, .32);
  const [wr, wf, r] = s.w, xs = s.b.map(p => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), body = rounded(s.b);
  const belt = Math.max(...s.g.map(p => p[1]));
  const lampX = x1 - (s.lamp === 'round' ? 17 : 22), lamp = { round: `<circle cx="${lampX}" cy="112" r="8" fill="#fff6d2" stroke="#e8eced" stroke-width="2.5"/>`, rect: `<rect x="${x1 - 14}" y="106" width="10" height="11" rx="1.5" fill="#fff6d2"/><rect x="${x1 - 22}" y="107" width="7" height="9" rx="1" fill="#f0a13a"/>`, swept: `<path d="M${x1 - 40},105 L${x1 - 8},112 L${x1 - 6},120 L${x1 - 26},118 Z" fill="#eaf3f6"/>`, low: `<path d="M${x1 - 26},112 L${x1 - 7},115 L${x1 - 6},122 L${x1 - 24},121 Z" fill="#f0a13a"/>` }[s.lamp];
  return `<defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs>
  <ellipse cx="${(x0 + x1) / 2}" cy="169" rx="${(x1 - x0) / 2 + 6}" ry="5" fill="#000" opacity=".22"/>
  <path d="${body}" fill="${c}"/>
  <g clip-path="url(#${id})"><rect x="0" y="122" width="400" height="40" fill="${dark}"/><path d="M0,${belt + 7} H400 V${belt + 10} H0Z" fill="${light}" opacity=".75"/>
  <circle cx="${wr}" cy="146" r="${r + 5}" fill="#14191b"/><circle cx="${wf}" cy="146" r="${r + 5}" fill="#14191b"/></g>
  ${s.open ? `<path d="M150,95 Q152,80 166,80 L170,95Z M182,95 Q184,82 195,82 L198,95Z" fill="#2a3134"/>` : ''}
  <path d="${rounded(s.g.map(p => [...p, s.open ? 1 : 5]))}" fill="${s.open ? '#c9dde0' : '#26363b'}"/>
  ${s.open ? '' : `<path d="M${s.g[1][0] + 14},${s.g[1][1]} L${s.g[1][0] + 34},${s.g[1][1]} L${s.g[1][0] + 14},${belt} L${s.g[1][0] - 6},${belt}Z" fill="#fff" opacity=".14"/>`}
  ${(s.p || []).map(x => `<rect x="${x - 2.5}" y="${s.g[1][1] - 3}" width="5" height="${belt - s.g[1][1] + 4}" fill="${c}"/>`).join('')}
  ${s.doors.map(x => `<path d="M${x},${belt + 2} V${Math.abs(x - wr) < r + 6 || Math.abs(x - wf) < r + 6 ? 116 : 142}" stroke="${dark}" stroke-width="1.6"/>`).join('')}
  ${s.doors.slice(0, -1).map((x, i) => `<rect x="${s.doors[i + 1] - (s.doors.length > 2 ? 62 : 0) < x ? x + 6 : x + 7}" y="${belt + 13}" width="13" height="3" rx="1.5" fill="${s.chrome ? '#e8eced' : dark}"/>`).join('')}
  ${lamp}<rect x="${x0 + (s.b[1][0] - x0) + 2}" y="107" width="7" height="13" rx="2" fill="#c5262c"/>
  ${s.chrome || s.lamp === 'rect' ? `<rect x="${x0 - 3}" y="127" width="26" height="6" rx="3" fill="${s.chrome ? '#e3e8e9' : '#2a3033'}"/><rect x="${x1 - 23}" y="127" width="26" height="6" rx="3" fill="${s.chrome ? '#e3e8e9' : '#2a3033'}"/>` : ''}
  ${wheel(wr, r, s, 5 + (kind.length % 3) * 2)}${wheel(wf, r, s, 5 + (kind.length % 3) * 2)}`;
}
const GROUNDS = ['#bfe0d8', '#f7d774', '#cfdbe6', '#f3c7bd', '#d9e3c8'];
export function carArt(kind, hex, seed = '', label = '') {
  const r = rng(seed)(), bg = GROUNDS[Math.floor(r * GROUNDS.length)];
  return `<svg class="art" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}"><rect width="400" height="250" fill="${bg}"/><rect y="188" width="400" height="62" fill="#33474a"/><rect y="188" width="400" height="5" fill="#fff" opacity=".55"/><path d="M20,226 h70 M150,226 h70 M280,226 h70" stroke="#fff" stroke-width="4" opacity=".5"/><g transform="translate(0 32)">${carGroup(kind, hex)}</g></svg>`;
}
export const logo = `<svg viewBox="56 40 292 134" aria-hidden="true"><g>${carGroup('bubble', '#f5c21b').replace(/<ellipse[^>]*\/>/, '')}</g></svg>`;

// Scena della home, visibile finché la foto della Fiat 500 non è disponibile.
export function heroScene() {
  const win = (x, y, c) => `<g transform="translate(${x} ${y})"><rect width="54" height="92" rx="2" fill="#3b5a55"/><rect x="-24" width="24" height="92" fill="${c}"/><rect x="54" width="24" height="92" fill="${c}"/>${[12, 26, 40, 54, 68, 82].map(h => `<path d="M-21,${h}h18M57,${h}h18" stroke="#000" opacity=".18" stroke-width="3"/>`).join('')}<rect x="-28" y="94" width="110" height="7" fill="#fff" opacity=".7"/></g>`;
  return `<svg class="hero-art" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <rect width="1600" height="900" fill="#f2b632"/><rect x="0" width="520" height="700" fill="#e2784f"/><rect x="1240" width="360" height="700" fill="#e9d3a4"/>
  <rect x="512" width="10" height="700" fill="#000" opacity=".12"/><rect x="1236" width="8" height="700" fill="#000" opacity=".12"/>
  ${[80, 270].map(x => win(x + 30, 70, '#2f6b5c')).join('')}${[80, 270].map(x => win(x + 30, 290, '#2f6b5c')).join('')}
  ${[610, 800, 990].map(x => win(x + 30, 60, '#23575a')).join('')}${[1310, 1470].map(x => win(x + 24, 80, '#7a3f2c')).join('')}${[1310, 1470].map(x => win(x + 24, 300, '#7a3f2c')).join('')}
  <path d="M640,700 V430 a80,80 0 0 1 160,0 V700Z" fill="#17474a"/><path d="M720,352 V700 M640,470 H800" stroke="#0f3437" stroke-width="6"/><rect x="926" y="380" width="220" height="190" fill="#17474a"/><path d="M906,372 h260 l-24,52 h-212z" fill="#fff"/><path d="M948,372 h42 l-4,52 h-42z M1032,372 h42 l4,52 h-42z M1116,372 h50 l-24,52 h-24z" fill="#c33b2f"/>
  <rect y="690" width="1600" height="26" fill="#cbbfa6"/><rect y="712" width="1600" height="188" fill="#4a5557"/>${Array.from({ length: 22 }, (_, i) => `<path d="M${i * 80 - 20},716 q36,-10 72,0" stroke="#fff" opacity=".06" stroke-width="3" fill="none"/><path d="M${i * 80 - 60},770 q40,-12 80,0" stroke="#fff" opacity=".07" stroke-width="4" fill="none"/>`).join('')}
  <g class="hero-car" transform="translate(690 360) scale(2.75)">${carGroup('city', '#bfe3da')}</g></svg>`;
}
