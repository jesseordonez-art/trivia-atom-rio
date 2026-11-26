// Avatares: muñequito de cabeza redonda con la camiseta (bandera) de su país.
// id del avatar = "<país>-<cara>", por ejemplo "pe-1".

const Hs = (x, y, w, h, cols, weights) => {
  const ws = weights || cols.map(() => 1);
  const tot = ws.reduce((a, b) => a + b, 0);
  let yy = y;
  return cols.map((c, i) => { const hh = (h * ws[i]) / tot; const r = `<rect x="${x}" y="${yy}" width="${w}" height="${hh + 0.4}" fill="${c}"/>`; yy += hh; return r; }).join('');
};
const Vs = (x, y, w, h, cols) => cols.map((c, i) => `<rect x="${x + (w * i) / cols.length}" y="${y}" width="${w / cols.length + 0.4}" height="${h}" fill="${c}"/>`).join('');
function star(cx, cy, r, fill) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.42 : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
}
const dot = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;

export const COUNTRIES = [
  { code: 'mx', name: 'México', draw: (x, y, w, h) => Vs(x, y, w, h, ['#006847', '#fff', '#ce1126']) + dot(x + w / 2, y + h / 2, h * 0.13, '#8c5a2b') },
  { code: 'gt', name: 'Guatemala', draw: (x, y, w, h) => Vs(x, y, w, h, ['#4997d0', '#fff', '#4997d0']) + dot(x + w / 2, y + h / 2, h * 0.12, '#6aa84f') },
  { code: 'bz', name: 'Belice', draw: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#171696"/>${Hs(x, y, w, h * 0.12, ['#ce1126'])}${Hs(x, y + h * 0.88, w, h * 0.12, ['#ce1126'])}${dot(x + w / 2, y + h / 2, h * 0.27, '#fff')}` },
  { code: 'hn', name: 'Honduras', draw: (x, y, w, h) => Hs(x, y, w, h, ['#0073cf', '#fff', '#0073cf']) + [[0, 0], [-1, -0.5], [1, -0.5], [-1, 0.5], [1, 0.5]].map(([dx, dy]) => star(x + w / 2 + dx * h * 0.16, y + h / 2 + dy * h * 0.16, h * 0.06, '#0073cf')).join('') },
  { code: 'sv', name: 'El Salvador', draw: (x, y, w, h) => Hs(x, y, w, h, ['#0047ab', '#fff', '#0047ab']) + dot(x + w / 2, y + h / 2, h * 0.1, '#d4a017') },
  { code: 'ni', name: 'Nicaragua', draw: (x, y, w, h) => Hs(x, y, w, h, ['#0067c6', '#fff', '#0067c6']) + `<polygon points="${x + w / 2},${y + h * 0.38} ${x + w / 2 - h * 0.12},${y + h * 0.6} ${x + w / 2 + h * 0.12},${y + h * 0.6}" fill="#d4a017"/>` },
  { code: 'cr', name: 'Costa Rica', draw: (x, y, w, h) => Hs(x, y, w, h, ['#002b7f', '#fff', '#ce1126', '#fff', '#002b7f'], [1, 1, 2, 1, 1]) },
  { code: 'pa', name: 'Panamá', draw: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/><rect x="${x + w / 2}" y="${y}" width="${w / 2}" height="${h / 2}" fill="#d21034"/><rect x="${x}" y="${y + h / 2}" width="${w / 2}" height="${h / 2}" fill="#005293"/>${star(x + w / 4, y + h / 4, h * 0.13, '#005293')}${star(x + (3 * w) / 4, y + (3 * h) / 4, h * 0.13, '#d21034')}` },
  { code: 'co', name: 'Colombia', draw: (x, y, w, h) => Hs(x, y, w, h, ['#fcd116', '#003893', '#ce1126'], [2, 1, 1]) },
  { code: 've', name: 'Venezuela', draw: (x, y, w, h) => Hs(x, y, w, h, ['#ffcc00', '#00247d', '#cf142b']) + Array.from({ length: 8 }, (_, i) => { const a = Math.PI * (0.15 + (0.7 * i) / 7); return star(x + w / 2 - Math.cos(a) * h * 0.3, y + h * 0.66 - Math.sin(a) * h * 0.2, h * 0.04, '#fff'); }).join('') },
  { code: 'ec', name: 'Ecuador', draw: (x, y, w, h) => Hs(x, y, w, h, ['#ffdd00', '#034ea2', '#ed1c24'], [2, 1, 1]) + dot(x + w / 2, y + h / 2, h * 0.13, '#7a5c2e') },
  { code: 'pe', name: 'Perú', draw: (x, y, w, h) => Vs(x, y, w, h, ['#d91023', '#fff', '#d91023']) },
  { code: 'bo', name: 'Bolivia', draw: (x, y, w, h) => Hs(x, y, w, h, ['#d52b1e', '#f9e300', '#007934']) },
  { code: 'br', name: 'Brasil', draw: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#009c3b"/><polygon points="${x + w / 2},${y + h * 0.1} ${x + w * 0.92},${y + h / 2} ${x + w / 2},${y + h * 0.9} ${x + w * 0.08},${y + h / 2}" fill="#ffdf00"/>${dot(x + w / 2, y + h / 2, h * 0.24, '#002776')}<path d="M${x + w / 2 - h * 0.24} ${y + h * 0.47} Q ${x + w / 2} ${y + h * 0.4} ${x + w / 2 + h * 0.24} ${y + h * 0.53}" stroke="#fff" stroke-width="${h * 0.05}" fill="none"/>` },
  { code: 'py', name: 'Paraguay', draw: (x, y, w, h) => Hs(x, y, w, h, ['#d52b1e', '#fff', '#0038a8']) + dot(x + w / 2, y + h / 2, h * 0.1, '#3a7d44') },
  { code: 'uy', name: 'Uruguay', draw: (x, y, w, h) => Hs(x, y, w, h, ['#fff', '#0038a8', '#fff', '#0038a8', '#fff', '#0038a8', '#fff', '#0038a8', '#fff']) + `<rect x="${x}" y="${y}" width="${w * 0.4}" height="${(h * 5) / 9}" fill="#fff"/>` + dot(x + w * 0.2, y + h * 0.27, h * 0.15, '#fcd116') },
  { code: 'cl', name: 'Chile', draw: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h / 2}" fill="#fff"/><rect x="${x}" y="${y + h / 2}" width="${w}" height="${h / 2}" fill="#d52b1e"/><rect x="${x}" y="${y}" width="${h / 2}" height="${h / 2}" fill="#0039a6"/>${star(x + h / 4, y + h / 4, h * 0.13, '#fff')}` },
  { code: 'ar', name: 'Argentina', draw: (x, y, w, h) => Hs(x, y, w, h, ['#74acdf', '#fff', '#74acdf']) + dot(x + w / 2, y + h / 2, h * 0.11, '#f6b40e') },
  { code: 'gy', name: 'Guyana', draw: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#009e49"/><polygon points="${x},${y} ${x + w},${y + h / 2} ${x},${y + h}" fill="#fff"/><polygon points="${x},${y + h * 0.05} ${x + w * 0.93},${y + h / 2} ${x},${y + h * 0.95}" fill="#fcd116"/><polygon points="${x},${y} ${x + w / 2},${y + h / 2} ${x},${y + h}" fill="#000"/><polygon points="${x},${y + h * 0.07} ${x + w * 0.44},${y + h / 2} ${x},${y + h * 0.93}" fill="#ce1126"/>` },
  { code: 'sr', name: 'Surinam', draw: (x, y, w, h) => Hs(x, y, w, h, ['#377e3f', '#fff', '#b40a2d', '#fff', '#377e3f'], [2, 1, 4, 1, 2]) + star(x + w / 2, y + h / 2, h * 0.16, '#ecc81d') },
  { code: 'xx', name: 'Otro', draw: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ff6600"/>${dot(x + w / 2, y + h / 2, h * 0.22, '#ffd230')}${dot(x + w / 2, y + h / 2, h * 0.12, '#fff')}` },
];

export const FACES = ['feliz', 'gafas', 'guiño', 'enamorado'];

let uid = 0;

export function parseAvatar(id) {
  const [code, f] = String(id || '').split('-');
  const country = COUNTRIES.find((c) => c.code === code) || COUNTRIES[COUNTRIES.length - 1];
  const face = Math.min(FACES.length - 1, Math.max(0, parseInt(f, 10) || 0));
  return { country, face };
}

function faceSVG(face) {
  const ink = '#2a1a0a';
  const smile = `<path d="M40.5 51 Q50 59.5 59.5 51" stroke="${ink}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  switch (face) {
    case 1: // gafas de sol
      return `<path d="M33 40 h13 a1 1 0 0 1 1 1 v3 a6 6 0 0 1 -6 6 h-2 a6 6 0 0 1 -6 -6 v-3 a1 1 0 0 1 0 -1 z M53 40 h13 a1 1 0 0 1 1 1 v3 a6 6 0 0 1 -6 6 h-2 a6 6 0 0 1 -6 -6 z" fill="#111"/><path d="M46 42 h8" stroke="#111" stroke-width="2"/><path d="M36 42.5 l4 -1.5" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>${smile}`;
    case 2: // guiño
      return `${dot(42, 42, 2.8, ink)}<path d="M54.5 42.5 Q58 39.5 61.5 42.5" stroke="${ink}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M40 50 Q50 61 60 50 Z" fill="${ink}"/><path d="M45 54.5 Q50 58 55 54.5" fill="#ff6b6b"/>`;
    case 3: // enamorado
      return ['M42 46 l-4.5 -4.5 a2.7 2.7 0 0 1 4.5 -3 a2.7 2.7 0 0 1 4.5 3 z', 'M58 46 l-4.5 -4.5 a2.7 2.7 0 0 1 4.5 -3 a2.7 2.7 0 0 1 4.5 3 z'].map((d) => `<path d="${d}" fill="#ff2d55"/>`).join('') + smile;
    default:
      return `${dot(42, 42, 2.8, ink)}${dot(58, 42, 2.8, ink)}${smile}`;
  }
}

export function avatarSVG(id, size = 48) {
  const { country, face } = parseAvatar(id);
  const n = ++uid;
  return `<svg class="avatar-svg" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${country.name}">
  <defs><clipPath id="av-c${n}"><circle cx="50" cy="50" r="50"/></clipPath>
  <clipPath id="av-b${n}"><path d="M12 104 C 12 80 28 69 50 69 C 72 69 88 80 88 104 Z"/></clipPath>
  <radialGradient id="av-g${n}" cx=".5" cy=".75" r=".8"><stop offset="0" stop-color="#ff9d5b"/><stop offset=".6" stop-color="#7a2a12"/><stop offset="1" stop-color="#1b0f2c"/></radialGradient></defs>
  <g clip-path="url(#av-c${n})">
    <rect width="100" height="100" fill="url(#av-g${n})"/>
    <g clip-path="url(#av-b${n})">${country.draw(12, 68, 76, 36)}</g>
    <path d="M12 104 C 12 80 28 69 50 69 C 72 69 88 80 88 104" fill="none" stroke="rgb(0 0 0 / .25)" stroke-width="1.5"/>
    <circle cx="50" cy="44" r="21" fill="#ffd230" stroke="#e5a800" stroke-width="1.6"/>
    <ellipse cx="44" cy="35" rx="7" ry="4" fill="#fff" opacity=".35"/>
    ${faceSVG(face)}
  </g></svg>`;
}

export function flagSVG(code, w = 36, h = 24) {
  const c = COUNTRIES.find((x) => x.code === code) || COUNTRIES[COUNTRIES.length - 1];
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" style="border-radius:4px;display:block;box-shadow:0 0 0 1px rgb(255 255 255 / .25)">${c.draw(0, 0, w, h)}</svg>`;
}
