// Diferencia entre el reloj local y el del servidor, y tiempo restante.
export function estimateOffsetMs({ localBeforeMs, localAfterMs, serverMs }) {
  return serverMs - (localBeforeMs + localAfterMs) / 2;
}

export function remainingMs({ startedAtMs, durationSec, nowMs, offsetMs }) {
  if (startedAtMs == null) return durationSec * 1000; // la hora del servidor aún no llegó
  return Math.max(0, startedAtMs + durationSec * 1000 - (nowMs + (offsetMs || 0)));
}
