// Piezas visuales compartidas: escena de Río, logo, avatares, temporizador, barras, nube, podio, confeti.
import { layoutCloud, wordKey } from './logic/wordcloud.js?v=mwy5wlpp';
import { OPTION_LETTERS } from './logic/questions.js?v=mwy5wlpp';
import { avatarSVG } from './avatars.js?v=mwy5wlpp';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const fmt = (n) => Number(n || 0).toLocaleString('es-CO');

// ---------- escena ----------
export function mountScene() {
  const el = document.createElement('div');
  el.className = 'scene';
  el.innerHTML = `
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1b0f2c"/><stop offset=".38" stop-color="#7a2a12"/>
      <stop offset=".62" stop-color="#ff6600"/><stop offset=".72" stop-color="#ffae3d"/>
    </linearGradient>
    <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b8510f"/><stop offset=".5" stop-color="#3a1a14"/><stop offset="1" stop-color="#0b0a16"/>
    </linearGradient>
    <radialGradient id="sun" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#ffe27a"/><stop offset=".55" stop-color="#ffb02e"/><stop offset="1" stop-color="#ff6600" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1600" height="1000" fill="url(#sky)"/>
  <circle cx="860" cy="600" r="230" fill="url(#sun)" opacity=".9"/>
  <g fill="#fff" opacity=".28">
    <g class="cloud-puff"><ellipse cx="200" cy="180" rx="120" ry="22"/><ellipse cx="240" cy="166" rx="60" ry="22"/></g>
    <g class="cloud-puff slow"><ellipse cx="900" cy="120" rx="150" ry="24"/><ellipse cx="860" cy="104" rx="70" ry="24"/></g>
    <g class="cloud-puff"><ellipse cx="600" cy="300" rx="90" ry="16"/></g>
  </g>
  <path d="M0 640 C 160 560 260 590 360 560 C 470 530 560 600 700 590 L 1600 600 L 1600 700 L 0 700 Z" fill="#5a2312" opacity=".75"/>
  <path d="M1080 640 C 1180 470 1260 430 1330 470 C 1420 520 1500 600 1600 620 L1600 700 L1060 700 Z" fill="#4a1d10" opacity=".85"/>
  <path d="M470 680 L 600 390 C 615 360 640 360 655 392 L 760 680 Z" fill="#2b120c"/>
  <rect x="620" y="352" width="6" height="34" fill="#2b120c"/><rect x="608" y="362" width="30" height="6" fill="#2b120c"/>
  <path d="M760 690 C 790 560 840 470 900 470 C 960 470 1000 560 1010 690 Z" fill="#24100b"/>
  <path d="M880 690 C 900 600 950 540 1000 520 C 1060 500 1110 560 1130 690 Z" fill="#2e130d"/>
  <path d="M960 520 L 1035 470" stroke="#24100b" stroke-width="2"/>
  <rect x="992" y="480" width="16" height="10" rx="3" fill="#ff7c24"/>
  <rect x="0" y="680" width="1600" height="320" fill="url(#sea)"/>
  <ellipse cx="860" cy="760" rx="38" ry="90" fill="#ffb02e" opacity=".35"/>
  <g stroke="#ffd9a8" stroke-opacity=".35" stroke-width="3" stroke-linecap="round">
    <path d="M300 740h60M1180 770h80M520 820h50M980 850h70M160 880h60M1380 900h60"/>
  </g>
  <path d="M0 905 C 200 885 400 915 600 900 C 800 885 1000 915 1200 898 C 1400 884 1500 905 1600 900 L1600 1000 L0 1000 Z" fill="#e8d7bf" opacity=".22"/>
  <g fill="#0b0a12">
    <path d="M110 1000 C 116 900 124 840 140 780" stroke="#0b0a12" stroke-width="9" fill="none"/>
    <path d="M140 780 C 100 760 70 770 40 800 C 80 780 110 785 140 790 Z M140 780 C 180 750 220 755 250 780 C 210 770 175 775 142 790 Z M140 780 C 130 740 105 720 80 715 C 110 740 125 760 138 786 Z M140 780 C 160 740 190 725 215 725 C 185 745 165 765 144 788 Z"/>
    <path d="M1490 1000 C 1484 910 1476 860 1462 810" stroke="#0b0a12" stroke-width="8" fill="none"/>
    <path d="M1462 810 C 1500 790 1530 800 1560 828 C 1520 810 1490 815 1462 820 Z M1462 810 C 1425 785 1390 790 1362 812 C 1400 800 1432 805 1460 820 Z M1462 810 C 1472 775 1495 760 1520 756 C 1495 776 1480 795 1465 818 Z"/>
  </g>
  <g>
    <rect x="0" y="960" width="1600" height="40" fill="#0b0a12"/>
    <path d="M0 975 q 25 -14 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0" stroke="#f4efe6" stroke-width="7" fill="none" opacity=".85"/>
  </g>
</svg><div class="veil"></div>`;
  document.body.prepend(el);
  return { dim: (on) => el.classList.toggle('dim', !!on) };
}

// ---------- logo (versión clara del logo oficial para fondo oscuro) ----------
let logoUrlPromise = null;
export function lightLogoUrl() {
  if (!logoUrlPromise) {
    logoUrlPromise = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = img.naturalWidth; c.height = img.naturalHeight;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const d = ctx.getImageData(0, 0, c.width, c.height);
          for (let i = 0; i < d.data.length; i += 4) {
            const r = d.data[i], g = d.data[i + 1], b = d.data[i + 2];
            if (r < 90 && g < 90 && b < 90 && d.data[i + 3] > 0) { d.data[i] = 250; d.data[i + 1] = 250; d.data[i + 2] = 250; }
          }
          ctx.putImageData(d, 0, 0);
          resolve(c.toDataURL('image/png'));
        } catch { resolve('img/logo-atom.png'); }
      };
      img.onerror = () => resolve('img/logo-atom.png');
      img.src = 'img/logo-atom.png';
    });
  }
  return logoUrlPromise;
}
export async function mountLogo(el) {
  el.innerHTML = '<img alt="ATOM">';
  el.querySelector('img').src = await lightLogoUrl();
}

// ---------- avatares ----------
export function avatarHTML(id, size = 44) {
  return `<span class="avatar" style="width:${size}px;height:${size}px">${avatarSVG(id, size)}</span>`;
}

// ---------- temporizador circular ----------
export function timerHTML() {
  return `<div class="timer"><svg viewBox="0 0 100 100"><defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stop-color="#ff7c24"/><stop offset="1" stop-color="#ffd230"/></linearGradient></defs>
    <circle class="track" cx="50" cy="50" r="44"/><circle class="bar" cx="50" cy="50" r="44" stroke-dasharray="276.46" stroke-dashoffset="0"/></svg><div class="num">–</div></div>`;
}
export function updateTimer(root, leftMs, totalMs) {
  const t = root.querySelector('.timer');
  if (!t) return;
  const secs = Math.ceil(leftMs / 1000);
  t.querySelector('.num').textContent = String(Math.max(0, secs));
  const frac = totalMs > 0 ? Math.max(0, Math.min(1, leftMs / totalMs)) : 0;
  t.querySelector('.bar').setAttribute('stroke-dashoffset', String(276.46 * (1 - frac)));
  t.classList.toggle('low', secs <= 5);
}

// ---------- opciones ----------
export function optionsHTML(options, { buttons = false, correctIndex = null, picked = null } = {}) {
  return `<div class="options">${options.map((o, i) => {
    const cls = ['opt', `o${i}`];
    if (correctIndex !== null && correctIndex !== undefined && i !== correctIndex) cls.push('dimmed');
    if (picked === i) cls.push('picked');
    const tag = buttons ? 'button' : 'div';
    return `<${tag} class="${cls.join(' ')}" data-i="${i}"><span class="letter">${OPTION_LETTERS[i]}</span><span>${esc(o)}</span></${tag}>`;
  }).join('')}</div>`;
}

// ---------- barras de votos ----------
export function barsHTML(options, counts, correctIndex) {
  const max = Math.max(1, ...counts);
  return `<div class="bars">${options.map((o, i) => {
    const win = correctIndex === i;
    const dim = correctIndex !== null && correctIndex !== undefined && !win;
    const h = Math.max(3, Math.round((counts[i] || 0) / max * 100));
    return `<div class="bar-col ${win ? 'win' : ''} ${dim ? 'dimmed' : ''}">
      <div class="c">${counts[i] || 0}${win ? ' ✓' : ''}</div>
      <div class="b o${i}" style="height:0%" data-h="${h}"></div>
      <div class="l">${OPTION_LETTERS[i]} · ${esc(o)}</div></div>`;
  }).join('')}</div>`;
}
export function animateBars(root) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    root.querySelectorAll('.bar-col .b').forEach((b) => { b.style.height = `${b.dataset.h}%`; });
  }));
}

// ---------- nube de palabras ----------
const CLOUD_COLORS = ['#ffd230', '#ff7c24', '#ffffff', '#75d4ff', '#47ecd5', '#ffc8a4', '#ffba00'];
let measureCtx = null;
function measure(text, size) {
  if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
  measureCtx.font = `800 ${size}px Inter, system-ui, sans-serif`;
  return measureCtx.measureText(text).width + 4;
}
// Nube en vivo: cada palabra nueva llega "acercándose" a la pantalla y después queda quieta.
// Un renderer por pregunta recuerda qué palabras ya se mostraron y en qué orden.
function colorFor(key) {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return CLOUD_COLORS[h % CLOUD_COLORS.length];
}
export function createCloudRenderer() {
  const order = new Map(); // key -> posición de llegada
  const prev = new Map(); // key -> {cx, cy, fontSize} de la última vez
  return function render(box, words) {
    if (!box) return;
    words.forEach((w) => { const k = w.key ?? wordKey(w.text); if (!order.has(k)) order.set(k, order.size); });
    const list = words.map((w) => ({ ...w, key: w.key ?? wordKey(w.text) })).sort((x, y) => order.get(x.key) - order.get(y.key));
    const width = box.clientWidth || 800;
    const height = box.clientHeight || 400;
    let minFont = width < 500 ? 16 : 24;
    let maxFont = width < 500 ? 44 : 84;
    if (list.length > 18) { minFont *= 0.9; maxFont *= 0.8; }
    if (list.length > 32) { minFont *= 0.85; maxFont *= 0.8; }
    let placed = [];
    for (let k = 0; k < 6; k++) {
      placed = layoutCloud(list, { width, height, minFont, maxFont, measure, keepOrder: true, prev, steps: 6 });
      if (placed.length >= list.length) break;
      minFont *= 0.86; maxFont *= 0.86;
    }
    const empty = box.querySelector(".cloud-empty");
    if (empty && placed.length) empty.remove();
    if (!placed.length && !empty) box.innerHTML = "<div class=\"cloud-empty sub center\">Esperando palabras…</div>";
    const existing = new Map([...box.querySelectorAll("span[data-k]")].map((el) => [el.dataset.k, el]));
    for (const w of placed) {
      let el = existing.get(w.key);
      if (el) existing.delete(w.key);
      else {
        el = document.createElement("span");
        el.dataset.k = w.key;
        el.style.color = colorFor(w.key);
        if (box.dataset.ready === "1") el.className = "fly";
        box.appendChild(el);
      }
      el.textContent = w.text;
      el.style.left = w.x + "px";
      el.style.top = w.y + "px";
      el.style.fontSize = w.fontSize + "px";
    }
    existing.forEach((el) => el.remove());
    prev.clear();
    placed.forEach((w) => prev.set(w.key, { cx: w.cx, cy: w.cy, fontSize: w.fontSize }));
    box.dataset.ready = "1";
  };
}
export function renderCloud(box, words) { createCloudRenderer()(box, words); }

// ---------- podio ----------
export function podiumHTML(leaderboard, { small = false } = {}) {
  const byPos = [leaderboard[1], leaderboard[0], leaderboard[2]];
  const cls = ['p2', 'p1', 'p3'];
  const size = small ? 46 : 78;
  return `<div class="podium ${small ? 'small' : ''}">${byPos.map((p, k) => `
    <div class="pod ${cls[k]} ${p ? '' : 'empty'}">
      ${p ? `<div class="who" style="animation-delay:${[0.5, 0.9, 0.2][k]}s">${avatarHTML(p.avatar, size)}<div class="nm">${esc(p.name)}</div><div class="pts">${fmt(p.score)} pts</div></div>` : ''}
      <div class="block">${[2, 1, 3][k]}</div></div>`).join('')}</div>`;
}
export function rankListHTML(list, { from = 3, meUid = null } = {}) {
  return `<div class="ranklist">${list.slice(from).map((p) => `
    <div class="rankrow ${p.uid === meUid ? 'me' : ''}"><span class="pos">${p.rank}º</span>${avatarHTML(p.avatar, 32)}<span class="nm">${esc(p.name)}</span><span>${fmt(p.score)}</span></div>`).join('')}</div>`;
}

// Ranking en resultados: podio 1-2-3 al centro y del 4º al 8º a los lados.
export function rankingStripHTML(leaderboard) {
  const lb = (leaderboard || []).filter((p) => p.score > 0);
  if (!lb.length) return "";
  const row = (p) => `<div class="rankrow"><span class="pos">${p.rank}º</span>${avatarHTML(p.avatar, 30)}<span class="nm">${esc(p.name)}</span><span>${fmt(p.score)}</span></div>`;
  return `<div class="rankstrip">
    <div class="ranklist side">${lb.slice(3, 6).map(row).join("")}</div>
    ${podiumHTML(lb, { small: true })}
    <div class="ranklist side">${lb.slice(6, 8).map(row).join("")}</div>
  </div>`;
}

// ---------- confeti ----------
export function confetti(durationMs = 4500) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  c.className = 'confetti';
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const W = (c.width = innerWidth), H = (c.height = innerHeight);
  const colors = ['#ff6600', '#ffd230', '#ffffff', '#00a6f5', '#00bba7', '#ff9d5b'];
  const parts = Array.from({ length: 160 }, () => ({
    x: Math.random() * W, y: -20 - Math.random() * H * 0.5, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4,
    s: 6 + Math.random() * 8, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3, c: colors[(Math.random() * colors.length) | 0],
  }));
  const t0 = performance.now();
  (function frame(t) {
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
    }
    if (t - t0 < durationMs) requestAnimationFrame(frame); else c.remove();
  })(t0);
}

export function toast(msg, ms = 2600) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}
