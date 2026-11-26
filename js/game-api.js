// Todas las operaciones con Firestore. La lógica que decide vive en logic/*.
import {
  auth, db, signInAnonymously, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut,
  doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot,
  query, where, serverTimestamp, runTransaction, writeBatch,
} from './firebase.js?v=mwy5smhz';
import { transition } from './logic/phases.js?v=mwy5smhz';
import { validateName } from './logic/names.js?v=mwy5smhz';
import { estimateOffsetMs } from './logic/clock.js?v=mwy5smhz';
import { computeQuestionResults, applyResults, rankPlayers } from './logic/scoring.js?v=mwy5smhz';

export const GAME_ID = 'rio2026';
const gameRef = doc(db, 'games', GAME_ID);
const playersCol = collection(db, 'games', GAME_ID, 'players');
const answersCol = collection(db, 'games', GAME_ID, 'answers');
const questionsRef = doc(db, 'games', GAME_ID, 'private', 'questions');
const clockRef = doc(db, 'games', GAME_ID, 'private', 'clock');

const ms = (ts) => (ts && typeof ts.toMillis === 'function' ? ts.toMillis() : null);

function gameFromSnap(snap) {
  if (!snap.exists()) return null;
  const d = snap.data({ serverTimestamps: 'estimate' });
  return { ...d, startedAtMs: ms(d.startedAt), closedAtMs: ms(d.closedAt) };
}
function playerFromSnap(snap) {
  if (!snap.exists()) return null;
  const d = snap.data({ serverTimestamps: 'estimate' });
  return { uid: snap.id, ...d, joinedAtMs: ms(d.joinedAt) };
}

// ---------- común ----------
export function subscribeGame(cb, onError) {
  return onSnapshot(gameRef, (s) => cb(gameFromSnap(s)), onError);
}
export function waitForUser() {
  return new Promise((resolve) => { const off = onAuthStateChanged(auth, (u) => { off(); resolve(u); }); });
}

// ---------- jugador ----------
export async function ensureAnonymousUser() {
  const u = await waitForUser();
  if (u) return u.uid;
  const cred = await signInAnonymously(auth);
  return cred.user.uid;
}

export function subscribeMe(uid, cb, onError) {
  return onSnapshot(doc(playersCol, uid), (s) => cb(playerFromSnap(s)), onError);
}

export async function joinGame(uid, { name, avatar }) {
  const existing = (await getDocs(playersCol)).docs.filter((d) => d.id !== uid).map((d) => d.data().name);
  const v = validateName(name, existing);
  if (!v.ok) return v;
  await setDoc(doc(playersCol, uid), { name: v.name, avatar, joinedAt: serverTimestamp() });
  return { ok: true, name: v.name };
}

export async function measureClockOffset(uid) {
  const ref = doc(playersCol, uid);
  const before = Date.now();
  await updateDoc(ref, { clockProbe: serverTimestamp() });
  const after = Date.now();
  const s = await getDoc(ref);
  const server = ms(s.data()?.clockProbe);
  return server ? estimateOffsetMs({ localBeforeMs: before, localAfterMs: after, serverMs: server }) : 0;
}

export async function getMyAnswer(uid, qIndex) {
  try {
    const s = await getDoc(doc(answersCol, `${qIndex}_${uid}`));
    return s.exists() ? s.data() : null;
  } catch { return null; }
}

export async function submitAnswer(uid, qIndex, payload) {
  const data = { uid, qIndex, at: serverTimestamp() };
  if (payload.choice !== undefined) data.choice = payload.choice;
  if (payload.text !== undefined) data.text = String(payload.text).slice(0, 24);
  try {
    await setDoc(doc(answersCol, `${qIndex}_${uid}`), data);
    return 'ok';
  } catch (e) {
    if (e?.code !== 'permission-denied') throw e;
    return (await getMyAnswer(uid, qIndex)) ? 'already' : 'tooLate';
  }
}

// ---------- administrador ----------
export async function signInAdmin() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ hd: 'atomchat.io', prompt: 'select_account' });
  try {
    await signInWithPopup(auth, provider);
  } catch (e) {
    return { ok: false, reason: e?.code === 'auth/popup-blocked' ? 'popup' : 'cancelled' };
  }
  return checkAdmin();
}

export async function checkAdmin() {
  const u = auth.currentUser;
  if (!u || u.isAnonymous) return { ok: false, reason: 'none' };
  try {
    await getDoc(questionsRef);
    return { ok: true, email: u.email };
  } catch {
    await signOut(auth);
    return { ok: false, reason: 'denied', email: u.email };
  }
}

export function signOutAdmin() { return signOut(auth); }

export async function measureAdminClockOffset() {
  const before = Date.now();
  await setDoc(clockRef, { probe: serverTimestamp() });
  const after = Date.now();
  const s = await getDoc(clockRef);
  const server = ms(s.data()?.probe);
  return server ? estimateOffsetMs({ localBeforeMs: before, localAfterMs: after, serverMs: server }) : 0;
}

export async function loadPrivateQuestions() {
  const s = await getDoc(questionsRef);
  return s.exists() ? s.data().items : null;
}

export async function uploadQuestions(questions) {
  await setDoc(questionsRef, { items: questions, uploadedAt: serverTimestamp() });
  await setDoc(gameRef, { totalQuestions: questions.length }, { merge: true });
}

export function subscribePlayers(cb, onError) {
  return onSnapshot(playersCol, (s) => cb(s.docs.map(playerFromSnap)), onError);
}

export function subscribeAnswers(qIndex, cb, onError) {
  return onSnapshot(query(answersCol, where('qIndex', '==', qIndex)), (s) => cb(s.docs.map((d) => d.data())), onError);
}

export async function runTransition(action, questions, opts) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(gameRef);
    const g = snap.exists() ? snap.data() : null;
    const patch = transition(g ? { phase: g.phase, qIndex: g.qIndex } : null, action, questions, opts);
    if (!patch) return false;
    const { stampStart, stampClose, ...data } = patch;
    if (stampStart) data.startedAt = serverTimestamp();
    if (stampClose) data.closedAt = serverTimestamp();
    data.totalQuestions = questions.length;
    if (snap.exists()) tx.update(gameRef, data); else tx.set(gameRef, data);
    return true;
  });
}

// Cierra una pregunta: calcula puntos y ranking una sola vez (transacción).
export async function completeClose(questions) {
  const pre = await getDoc(gameRef);
  const g0 = pre.data();
  if (!g0 || g0.phase !== 'closing') return false;
  const qIndex = g0.qIndex;
  const ansSnap = await getDocs(query(answersCol, where('qIndex', '==', qIndex)));
  const answers = ansSnap.docs.map((d) => {
    const a = d.data();
    return { uid: a.uid, choice: a.choice, text: a.text, atMs: ms(a.at) ?? 0 };
  });
  const uids = (await getDocs(playersCol)).docs.map((d) => d.id);

  return runTransaction(db, async (tx) => {
    const gs = await tx.get(gameRef);
    const g = gs.data();
    if (!g || g.phase !== 'closing' || g.qIndex !== qIndex) return false;
    const snaps = await Promise.all(uids.map((u) => tx.get(doc(playersCol, u))));
    const players = snaps.filter((s) => s.exists()).map((s) => ({ uid: s.id, ...s.data() }));
    const q = questions[qIndex];
    const res = computeQuestionResults({ question: q, durationSec: g.durationSec, startedAtMs: ms(g.startedAt), answers });
    const ranked = rankPlayers(applyResults(players, qIndex, res.byUid));
    for (const p of ranked) {
      tx.update(doc(playersCol, p.uid), { score: p.score, totalCorrectMs: p.totalCorrectMs, lastResult: p.lastResult, rank: p.rank });
    }
    tx.update(gameRef, {
      phase: 'results',
      results: { correctIndex: q.correctIndex, counts: res.counts, cloud: res.cloud.slice(0, 60), answered: answers.length },
      leaderboard: ranked.slice(0, 10).map((p) => ({ uid: p.uid, name: p.name, avatar: p.avatar, score: p.score, rank: p.rank })),
      playerCount: ranked.length,
    });
    return true;
  });
}

let rosterTimer = null;
let lastRosterKey = '';
export function syncRoster(players) {
  clearTimeout(rosterTimer);
  rosterTimer = setTimeout(async () => {
    const roster = [...players].sort((a, b) => (a.joinedAtMs || 0) - (b.joinedAtMs || 0)).map((p) => ({ name: p.name, avatar: p.avatar }));
    const key = JSON.stringify(roster);
    if (key === lastRosterKey) return;
    lastRosterKey = key;
    try { await setDoc(gameRef, { roster, playerCount: roster.length }, { merge: true }); } catch (e) { console.warn('roster', e); }
  }, 700);
}

export function kickPlayer(uid) { return deleteDoc(doc(playersCol, uid)); }

export async function resetGame(questions) {
  for (const col of [answersCol, playersCol]) {
    const docs = (await getDocs(col)).docs;
    for (let i = 0; i < docs.length; i += 400) {
      const b = writeBatch(db);
      docs.slice(i, i + 400).forEach((d) => b.delete(d.ref));
      await b.commit();
    }
  }
  lastRosterKey = '';
  await runTransition('reset', questions || []);
}
