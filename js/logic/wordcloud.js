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

// keepOrder: coloca las palabras en el orden recibido.
// prev: Map(key -> {cx, cy}) con los centros anteriores; si la palabra sigue cabiendo ahí, no se mueve.
// steps: tamaño absoluto (cada repetición suma un escalón hasta maxFont), así una palabra solo crece cuando ella se repite.
export function layoutCloud(words, { width, height, minFont, maxFont, measure, keepOrder = false, prev = null, steps = null }) {
  const maxCount = Math.max(1, ...words.map((w) => w.count));
  const placed = [];
  const pad = 6;
  const cx = width / 2;
  const cy = height / 2;
  const sorted = keepOrder ? [...words] : [...words].sort((a, b) => b.count - a.count);
  const fits = (x, y, ww, hh) => x >= 0 && y >= 0 && x + ww <= width && y + hh <= height
    && !placed.some((p) => x < p.x + p.w + pad && x + ww + pad > p.x && y < p.y + p.h + pad && y + hh + pad > p.y);
  const sized = sorted.map((w) => {
    const key = w.key ?? wordKey(w.text);
    const t = steps ? Math.min(1, (w.count - 1) / steps) : (maxCount === 1 ? 0 : (w.count - 1) / (maxCount - 1));
    return { w, key, fontSize: Math.round(minFont + (maxFont - minFont) * t) };
  });
  // Primero las que no cambiaron de tamaño (se quedan quietas), luego las que crecieron y al final las nuevas.
  const rank = (it) => { const p = prev && prev.get(it.key); return !p ? 2 : p.fontSize === it.fontSize ? 0 : 1; };
  const queue = prev ? [...sized].sort((a, b) => rank(a) - rank(b)) : sized;
  for (const { w, key, fontSize } of queue) {
    const ww = measure(w.text, fontSize);
    const hh = fontSize * 1.1;
    if (ww > width || hh > height) continue;
    let spot = null;
    const p = prev && prev.get(key);
    if (p && fits(p.cx - ww / 2, p.cy - hh / 2, ww, hh)) spot = { x: p.cx - ww / 2, y: p.cy - hh / 2 };
    const ox = p ? p.cx : cx; // si ya tenía lugar, busca cerca de ahí
    const oy = p ? p.cy : cy;
    for (let i = 0, theta = 0; !spot && i < 2500; i++, theta += 0.15) {
      const r = 6 * theta;
      const x = ox + r * Math.cos(theta) * 1.6 - ww / 2;
      const y = oy + r * Math.sin(theta) - hh / 2;
      if (fits(x, y, ww, hh)) spot = { x, y };
    }
    if (spot) placed.push({ key, text: w.text, count: w.count, fontSize, x: spot.x, y: spot.y, w: ww, h: hh, cx: spot.x + ww / 2, cy: spot.y + hh / 2 });
  }
  return placed;
}
