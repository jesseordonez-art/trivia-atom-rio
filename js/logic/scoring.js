// Puntos, resultados por pregunta y ranking.
import { aggregateWords } from './wordcloud.js?v=mwy57yg6';

export function pointsFor({ correct, elapsedMs, durationMs }) {
  if (!correct) return 0;
  const t = Math.min(1, Math.max(0, elapsedMs / durationMs));
  return Math.round(1000 - 500 * t);
}

export function computeQuestionResults({ question, durationSec, startedAtMs, answers }) {
  const durationMs = (durationSec ?? question.durationSec) * 1000;
  const counts = question.type === 'choice' ? question.options.map(() => 0) : [];
  const byUid = {};
  for (const a of answers) {
    const elapsedMs = Math.max(0, a.atMs - startedAtMs);
    if (question.type === 'choice') {
      if (Number.isInteger(a.choice) && a.choice >= 0 && a.choice < counts.length) counts[a.choice]++;
      const correct = question.correctIndex !== null && a.choice === question.correctIndex;
      byUid[a.uid] = { answered: true, correct, points: pointsFor({ correct, elapsedMs, durationMs }), elapsedMs };
    } else {
      byUid[a.uid] = { answered: true, correct: false, points: 0, elapsedMs };
    }
  }
  const cloud = question.type === 'cloud' ? aggregateWords(answers.map((a) => a.text ?? '')) : [];
  return { counts, cloud, byUid };
}

export function applyResults(players, qIndex, byUid) {
  return players.map((p) => {
    if (p.lastResult && p.lastResult.qIndex === qIndex) return p;
    const r = byUid[p.uid] || { answered: false, correct: false, points: 0, elapsedMs: 0 };
    return {
      ...p,
      score: (p.score || 0) + r.points,
      totalCorrectMs: (p.totalCorrectMs || 0) + (r.correct ? r.elapsedMs : 0),
      lastResult: { qIndex, answered: r.answered, correct: r.correct, points: r.points },
    };
  });
}

export function rankPlayers(players) {
  const sorted = [...players].sort(
    (a, b) => (b.score || 0) - (a.score || 0)
      || (a.totalCorrectMs || 0) - (b.totalCorrectMs || 0)
      || String(a.name).localeCompare(String(b.name))
  );
  let prev = null;
  return sorted.map((p, i) => {
    const same = prev && (prev.score || 0) === (p.score || 0) && (prev.totalCorrectMs || 0) === (p.totalCorrectMs || 0);
    const rank = same ? prev.rank : i + 1;
    const out = { ...p, rank };
    prev = out;
    return out;
  });
}
