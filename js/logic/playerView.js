// Decide qué pantalla ve el jugador según el estado de la partida y el suyo.
import { remainingMs } from './clock.js?v=mwy5smhz';

export function resolvePlayerView({ game, me, wasJoined, myAnswer, nowMs, offsetMs }) {
  if (!me) return wasJoined ? 'kicked' : 'join';
  const phase = game?.phase ?? 'setup';
  switch (phase) {
    case 'setup':
    case 'lobby':
      return 'lobby';
    case 'ready':
      return 'ready';
    case 'question': {
      if (myAnswer && myAnswer.qIndex === game.qIndex) return 'answered';
      const left = remainingMs({ startedAtMs: game.startedAtMs, durationSec: game.durationSec, nowMs, offsetMs });
      return left <= 0 ? 'tooLate' : 'question';
    }
    case 'closing':
      return 'calculating';
    case 'results':
      if (me.lastResult && me.lastResult.qIndex === game.qIndex) return 'result';
      if (me.joinedAtMs && game.closedAtMs && me.joinedAtMs > game.closedAtMs) return 'waiting';
      return 'calculating';
    case 'podium':
      return 'podium';
    case 'final':
      return 'final';
    case 'outro':
      return 'outro';
    default:
      return 'lobby';
  }
}
