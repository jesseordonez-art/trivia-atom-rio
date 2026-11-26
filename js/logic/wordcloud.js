// Nube de palabras: agrupar respuestas y ubicarlas sin que se pisen.

export function wordKey(s) {
  return String(s ?? '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
}

// order: 'count' (más repetidas primero) o 'arrival' (en el orden en que llegaron).
export function aggregateWords(texts, { order: sortBy = 'count' } = {}) {
  const groups = new Map();
  texts.forEach((raw, order) => {
    const key = wordKey(raw);
    if (!key) return;
    const display = String(raw).trim().replace(/\s+/g, ' ');
    let g = groups.get(key);
    if (!g) { g = { count: 0, forms: new Map(), first: order }; groups.set(key, g); }
    g.count++;
    const f = g.forms.get(display) || { n: 0, first: order };
    f.n++;
    g.forms.set(display, f);
  });
  const out = [...groups.values()].map((g) => {
    let best = null;
    for (const [text, f] of g.forms) {
      if (!best || f.n > best.n || (f.n === best.n && f.first < best.first)) best = { text, ...f };
    }
    return { key: wordKeyOf(best.text), text: best.text, count: g.count, first: g.first };
  });
  if (sortBy === 'arrival') out.sort((a, b) => a.first - b.first);
  else out.sort((a, b) => b.count - a.count || a.text.localeCompare(b.text));
  out.forEach((w) => { delete w.first; });
  return out;
}

const wordKeyOf = (t) => wordKey(t);

// keepOrder: true coloca las palabras en el orden recibido (así las que ya estaban no se mueven).
export function layoutCloud(words, { width, height, minFont, maxFont, measure, keepOrder = false }) {
  const maxCount = Math.max(1, ...words.map((w) => w.count));
  const placed = [];
  const pad = 6;
  const cx = width / 2;
  const cy = height / 2;
  const sorted = keepOrder ? [...words] : [...words].sort((a, b) => b.count - a.count);
  for (const w of sorted) {
    const t = maxCount === 1 ? 0 : (w.count - 1) / (maxCount - 1);
    const fontSize = Math.round(minFont + (maxFont - minFont) * t);
    const ww = measure(w.text, fontSize);
    const hh = fontSize * 1.1;
    if (ww > width || hh > height) continue;
    let spot = null;
    for (let i = 0, theta = 0; i < 2000; i++, theta += 0.15) {
      const r = 6 * theta;
      const x = cx + r * Math.cos(theta) * 1.6 - ww / 2;
      const y = cy + r * Math.sin(theta) - hh / 2;
      if (x < 0 || y < 0 || x + ww > width || y + hh > height) continue;
      const hit = placed.some((p) => x < p.x + p.w + pad && x + ww + pad > p.x && y < p.y + p.h + pad && y + hh + pad > p.y);
      if (!hit) { spot = { x, y }; break; }
    }
    if (spot) placed.push({ key: w.key ?? wordKey(w.text), text: w.text, count: w.count, fontSize, x: spot.x, y: spot.y, w: ww, h: hh });
  }
  return placed;
}
