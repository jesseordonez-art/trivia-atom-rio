// Validación de nombres de jugador.
export function nameKey(s) {
  return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export function validateName(raw, existing) {
  const name = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (!name) return { ok: false, error: 'empty' };
  if ([...name].length > 20) return { ok: false, error: 'tooLong' };
  const key = nameKey(name);
  if (existing.some((n) => nameKey(n) === key)) return { ok: false, error: 'taken' };
  return { ok: true, name };
}
