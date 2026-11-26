// Máquina de fases de la partida. Devuelve el cambio a aplicar o null si la acción no corresponde.
// Fases: setup → lobby → ready → question → closing → results → (podium) → ready … → final
import { publicQuestion } from './questions.js?v=mwy5wlpp';

export function transition(game, action, questions, opts = {}) {
  const phase = game?.phase ?? 'setup';
  const qIndex = game?.qIndex ?? -1;
  const last = questions.length - 1;
  const ready = (i) => ({ phase: 'ready', qIndex: i, question: null, results: null });

  switch (action) {
    case 'openLobby':
      if (phase === 'setup' || phase === 'final') return { phase: 'lobby', qIndex: -1, question: null, results: null };
      return null;
    case 'start':
      if (phase === 'lobby' && questions.length > 0) return ready(0);
      return null;
    case 'launch': {
      if (phase !== 'ready' || !questions[qIndex]) return null;
      const q = questions[qIndex];
      const durationSec = Number.isInteger(opts.durationSec) && opts.durationSec >= 3 ? opts.durationSec : q.durationSec;
      return { phase: 'question', qIndex, question: publicQuestion(q), durationSec, results: null, stampStart: true };
    }
    case 'close':
      if (phase === 'question') return { phase: 'closing', stampClose: true };
      return null;
    case 'next':
      if (phase === 'results') {
        if (qIndex >= last) return { phase: 'final' };
        if (questions[qIndex]?.podiumAfter) return { phase: 'podium' };
        return ready(qIndex + 1);
      }
      if (phase === 'podium') return qIndex >= last ? { phase: 'final' } : ready(qIndex + 1);
      if (phase === 'final') return { phase: 'outro' };
      return null;
    case 'back':
      if (phase === 'outro') return { phase: 'final' };
      return null;
    case 'reset':
      return { phase: 'setup', qIndex: -1, question: null, results: null, leaderboard: [], playerCount: 0, roster: [] };
    default:
      return null;
  }
}
