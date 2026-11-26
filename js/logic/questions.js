// Banco de preguntas: valida el archivo preguntas.json (claves en español)
// y lo convierte al formato interno.
const LETTERS = 'ABCD';
const DEFAULT_SECONDS = { opcion: 20, nube: 30 };

export function validateQuestions(json) {
  const errors = [];
  const list = json && Array.isArray(json.preguntas) ? json.preguntas : null;
  if (!list) return { ok: false, errors: ['El archivo debe tener la forma {"preguntas": [...]}'] };
  if (list.length === 0) return { ok: false, errors: ['No hay preguntas'] };

  const questions = list.map((p, i) => {
    const n = `pregunta ${i + 1}`;
    if (!p || typeof p !== 'object') { errors.push(`${n}: formato inválido`); return null; }
    const tipo = p.tipo;
    if (tipo !== 'opcion' && tipo !== 'nube') { errors.push(`${n}: "tipo" debe ser "opcion" o "nube"`); return null; }
    const text = typeof p.texto === 'string' ? p.texto.trim() : '';
    if (!text) errors.push(`${n}: falta el "texto"`);
    const seconds = p.segundos ?? DEFAULT_SECONDS[tipo];
    if (!Number.isInteger(seconds) || seconds < 5 || seconds > 120) errors.push(`${n}: "segundos" debe estar entre 5 y 120`);

    let options = [];
    let correctIndex = null;
    if (tipo === 'opcion') {
      options = Array.isArray(p.opciones) ? p.opciones.map((o) => String(o).trim()).filter(Boolean) : [];
      if (options.length < 2 || options.length > 4) errors.push(`${n}: debe tener entre 2 y 4 opciones`);
      if (p.correcta !== null && p.correcta !== undefined) {
        const idx = LETTERS.indexOf(String(p.correcta).toUpperCase());
        if (idx < 0 || idx >= options.length) errors.push(`${n}: "correcta" debe ser una letra entre A y ${LETTERS[Math.max(options.length - 1, 0)]} o null`);
        else correctIndex = idx;
      }
    }
    return {
      type: tipo === 'nube' ? 'cloud' : 'choice',
      text,
      options,
      correctIndex,
      durationSec: seconds,
      image: typeof p.imagen === 'string' && p.imagen ? p.imagen : null,
      podiumAfter: p.podioDespues === true,
    };
  });

  return errors.length ? { ok: false, errors } : { ok: true, questions };
}

export function publicQuestion(q) {
  const { correctIndex, ...rest } = q;
  return rest;
}

export const OPTION_LETTERS = LETTERS;
