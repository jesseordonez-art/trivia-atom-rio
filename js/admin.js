// Panel del administrador: se comparte en pantalla durante el Meet.
import {
  mountScene, mountLogo, avatarHTML, esc, fmt, timerHTML, updateTimer, optionsHTML, barsHTML, animateBars,
  createCloudRenderer, podiumHTML, rankListHTML, rankingStripHTML, confetti, toast,
} from './ui.js?v=mwy62cx3';
import * as api from './game-api.js?v=mwy62cx3';
import { validateQuestions, OPTION_LETTERS } from './logic/questions.js?v=mwy62cx3';
import { remainingMs } from './logic/clock.js?v=mwy62cx3';
import { aggregateWords } from './logic/wordcloud.js?v=mwy62cx3';
import { rankPlayers } from './logic/scoring.js?v=mwy62cx3';

const scene = mountScene();
scene.dim(true);
mountLogo(document.querySelector('.brand'));
const app = document.getElementById('app');
const toolbar = document.getElementById('toolbar');

const S = {
  email: null, questions: null, game: null, players: [], answers: [], offsetMs: 0,
  key: null, ansQ: null, unsubAnswers: null, busy: false, editingQuestions: false, duration: null, durationQ: null, confettiDone: false,
};

const joinUrl = () => location.href.replace(/admin\.html.*$/, '');
const total = () => S.questions?.length || S.game?.totalQuestions || 0;

// ---------- arranque ----------
async function init() {
  const u = await api.waitForUser();
  if (u && !u.isAnonymous) {
    const r = await api.checkAdmin();
    if (r.ok) return start(r.email);
  }
  renderLogin();
}

function renderLogin(msg = '') {
  toolbar.innerHTML = '';
  app.innerHTML = `
  <div class="col" style="margin:8vh auto 0">
    <div class="card stack center">
      <p class="eyebrow">Panel de administrador</p>
      <h1 class="h2">Trivia Atom <span class="grad">Sales</span></h1>
      <p class="sub">Solo pueden entrar las cuentas de administrador de ATOM.</p>
      <button class="btn big block" id="login">Continuar con Google</button>
      <p class="error">${esc(msg)}</p>
      <a class="sub" href="./" style="color:var(--muted)">← Volver</a>
    </div>
  </div>`;
  document.getElementById('login').onclick = async () => {
    const r = await api.signInAdmin();
    if (r.ok) return start(r.email);
    if (r.reason === 'denied') renderLogin(`El correo ${r.email || ''} no tiene acceso.`);
    else if (r.reason === 'popup') renderLogin('Tu navegador bloqueó la ventana de Google. Permite las ventanas emergentes e intenta de nuevo.');
    else renderLogin('No se completó el inicio de sesión. Intenta de nuevo.');
  };
}

async function start(email) {
  S.email = email;
  renderToolbar();
  try { S.questions = await api.loadPrivateQuestions(); } catch (e) { console.error(e); }
  api.measureAdminClockOffset().then((o) => { S.offsetMs = o; }).catch(() => {});
  api.subscribeGame((g) => { S.game = g; onChange(); });
  api.subscribePlayers((ps) => {
    S.players = ps.filter(Boolean);
    const ph = S.game?.phase ?? 'setup';
    if (ph === 'setup' || ph === 'lobby') api.syncRoster(S.players);
    patch();
  });
  setInterval(tick, 250);
  onChange();
}

function renderToolbar() {
  toolbar.innerHTML = `
    <span class="pill" id="phasepill">…</span>
    <span class="pill">👥 <span id="pcount">0</span></span>
    <div class="menu" id="menu"><button class="btn ghost small" id="menubtn">⋮ Menú</button>
      <div class="menu-list">
        <button data-a="questions">📝 Cargar / cambiar preguntas</button>
        <button data-a="copy">🔗 Copiar link para jugadores</button>
        <button data-a="reset" class="danger">↺ Reiniciar partida (borra jugadores y puntos)</button>
        <button data-a="logout">Salir (${esc(S.email)})</button>
      </div></div>`;
  const menu = document.getElementById('menu');
  document.getElementById('menubtn').onclick = (e) => { e.stopPropagation(); menu.classList.toggle('open'); };
  document.addEventListener('click', () => menu.classList.remove('open'));
  menu.querySelectorAll('.menu-list button').forEach((b) => {
    b.onclick = async () => {
      menu.classList.remove('open');
      const a = b.dataset.a;
      if (a === 'questions') { S.editingQuestions = true; S.key = null; onChange(); }
      if (a === 'copy') { await navigator.clipboard?.writeText(joinUrl()).catch(() => {}); toast('Link copiado'); }
      if (a === 'reset') {
        if (!confirm('¿Reiniciar la partida? Se borran todos los jugadores, respuestas y puntos.')) return;
        await guard(() => api.resetGame(S.questions || []));
        S.confettiDone = false;
        toast('Partida reiniciada');
      }
      if (a === 'logout') { await api.signOutAdmin(); location.reload(); }
    };
  });
}

const PHASE_LABEL = { setup: 'Preparando', lobby: 'Sala abierta', ready: 'Lista para lanzar', question: 'Pregunta en curso', closing: 'Calculando', results: 'Resultados', podium: 'Podio', final: 'Final', outro: 'Cierre' };

// ---------- ciclo ----------
function onChange() {
  const g = S.game;
  const phase = g?.phase ?? 'setup';
  // escuchar respuestas de la pregunta actual
  const wantQ = phase === 'question' ? g.qIndex : null;
  if (wantQ !== S.ansQ) {
    S.unsubAnswers?.(); S.unsubAnswers = null; S.answers = [];
    S.ansQ = wantQ;
    if (wantQ !== null) S.unsubAnswers = api.subscribeAnswers(wantQ, (a) => { S.answers = a; patch(); });
  }
  if (phase === 'closing' && !S.busy) closeNow();

  const view = S.editingQuestions || !S.questions ? 'questions' : phase;
  const key = [view, g?.qIndex, phase === 'results' || phase === 'podium' || phase === 'final' ? JSON.stringify(g?.leaderboard) + JSON.stringify(g?.results) : '', !!S.questions].join('|');
  const pp = document.getElementById('phasepill');
  if (pp) pp.textContent = PHASE_LABEL[phase] || phase;
  if (key !== S.key) { S.key = key; render(view); }
  patch();
}

function tick() {
  const g = S.game;
  if (!g || g.phase !== 'question') return;
  const left = remainingMs({ startedAtMs: g.startedAtMs, durationSec: g.durationSec, nowMs: Date.now(), offsetMs: S.offsetMs });
  updateTimer(app, left, g.durationSec * 1000);
  // Margen de 1 s después de llegar a 0 para que entren las respuestas que ya venían en camino
  // (las reglas aceptan hasta 2 s; los celulares ya bloquean los botones en 0).
  const overMs = Date.now() + S.offsetMs - (g.startedAtMs + g.durationSec * 1000);
  if (g.startedAtMs && overMs >= 1000 && !S.busy) closeNow();
}

async function guard(fn) {
  if (S.busy) return;
  S.busy = true;
  try { await fn(); } catch (e) { console.error(e); toast(`Error: ${e?.message || e}`); } finally { S.busy = false; }
}

async function closeNow() {
  if (S.busy || !S.questions) return;
  S.busy = true;
  try {
    if (S.game?.phase === 'question') await api.runTransition('close', S.questions);
    await api.completeClose(S.questions);
  } catch (e) {
    console.error(e); toast('No se pudo cerrar la pregunta, reintentando…');
    setTimeout(() => { S.busy = false; if (S.game?.phase === 'closing' || S.game?.phase === 'question') closeNow(); }, 1500);
    return;
  }
  S.busy = false;
}

// ---------- vistas ----------
function render(view) {
  const g = S.game;
  lastCloudKey = '';
  const V = {
    questions: renderQuestionsEditor,
    setup: () => `
      <div class="col" style="margin:6vh auto 0"><div class="card stack center">
        <p class="eyebrow">Preparar partida</p>
        <h2 class="h2">${total()} preguntas listas</h2>
        <p class="sub">Cuando abras la sala, los jugadores pueden entrar desde <b>${esc(joinUrl())}</b></p>
        <button class="btn orange big block" id="open">Abrir sala</button>
      </div></div>`,
    lobby: () => `
      <div class="stack center">
        <p class="eyebrow">Entra desde tu celular o computador</p>
        <div class="joinlink">${esc(joinUrl().replace(/^https?:\/\//, ''))}</div>
        <p class="sub" style="margin-top:0">y toca <b>Soy jugador</b></p>
        <div class="bigcount"><span id="lobbycount">0</span> <span class="sub" style="font-size:22px">conectados</span></div>
        <div class="roster" id="roster"></div>
        <div class="spacer"></div>
        <div><button class="btn orange big" id="startbtn">Iniciar juego ▶</button></div>
      </div>`,
    ready: () => {
      const q = S.questions[g.qIndex];
      if (S.durationQ !== g.qIndex) { S.durationQ = g.qIndex; S.duration = q.durationSec; }
      const kind = q.type === 'cloud' ? '☁️ Nube de palabras' : q.correctIndex === null ? '🗳️ Votación (sin puntos)' : '🎯 Opción múltiple';
      return `
      <div class="stack center" style="margin-top:4vh">
        <p class="eyebrow">${kind}</p>
        <h1 class="title">Pregunta ${g.qIndex + 1}<span class="sub" style="font-size:.4em"> de ${total()}</span></h1>
        <p class="sub">¿Cuánto tiempo tienen para responder?</p>
        <div class="chips" id="durations">${[5, 10, 15, 20, 30, 45].map((s) => `<button class="chipbtn" data-s="${s}" aria-pressed="${S.duration === s}">${s} s</button>`).join('')}</div>
        <div class="spacer"></div>
        <div><button class="btn orange big" id="launch">Lanzar pregunta ▶</button></div>
      </div>`;
    },
    question: () => {
      const q = g.question;
      return `
      <div class="stack">
        <div class="qhead">
          <div class="stack" style="gap:8px"><span class="pill">Pregunta ${g.qIndex + 1} de ${total()}</span><span class="pill">✋ <span id="anscount">0</span> de <span id="anstotal">0</span> respondieron</span></div>
          ${timerHTML()}
        </div>
        <h2 class="qtext">${esc(q.text)}</h2>
        ${q.type === 'cloud' ? '<div class="cloudbox card" id="cloud"></div>' : optionsHTML(q.options)}
        <div class="row" style="justify-content:flex-end"><button class="btn ghost small" id="closebtn">Cerrar ya</button></div>
      </div>`;
    },
    closing: () => `<div class="stack center" style="margin-top:12vh"><div class="verdict">🧮</div><h2 class="h2">Calculando resultados…</h2></div>`,
    results: () => {
      const q = g.question;
      const r = g.results || {};
      const ci = r.correctIndex;
      const nextLabel = g.qIndex >= total() - 1 ? 'Ver podio final 🏆' : S.questions[g.qIndex]?.podiumAfter ? 'Ver cómo vamos 🏆' : 'Siguiente pregunta →';
      const banner = q.type === 'cloud' ? '<div class="answer-banner">☁️ Lo que más se repitió</div>'
        : ci === null || ci === undefined ? '<div class="answer-banner">🗳️ Votación: así votaron</div>'
          : `<div class="answer-banner">✅ La respuesta correcta es ${OPTION_LETTERS[ci]} · ${esc(q.options[ci])}</div>`;
      return `
      <div class="stack">
        <div class="qhead"><span class="pill">Pregunta ${g.qIndex + 1} de ${total()} · ${r.answered || 0} respuestas</span><button class="btn orange" id="next">${nextLabel}</button></div>
        <h2 class="qtext">${esc(q.text)}</h2>
        <div class="center">${banner}</div>
        ${q.type === 'cloud' ? '<div class="cloudbox card" id="cloud"></div>' : barsHTML(q.options, r.counts || [], ci)}
        ${rankingStripHTML(g.leaderboard)}
      </div>`;
    },
    podium: () => `
      <div class="stack center">
        <div class="row" style="justify-content:space-between;width:100%"><p class="eyebrow" style="margin:0">Así vamos · después de ${g.qIndex + 1} preguntas</p><button class="btn orange" id="next">Siguiente pregunta →</button></div>
        ${podiumHTML(g.leaderboard || [])}
        ${rankListHTML(g.leaderboard || [], { from: 3 })}
      </div>`,
    final: () => {
      const all = rankPlayers(S.players.map((p) => ({ ...p, score: p.score || 0 })));
      return `
      <div class="stack center">
        <div class="row" style="justify-content:space-between;width:100%"><h1 class="h2">¡Podio <span class="grad">final</span>! 🏆</h1><div class="row"><button class="btn ghost" id="again">Nueva partida</button><button class="btn orange" id="next">Mostrar cierre →</button></div></div>
        ${podiumHTML(g.leaderboard || [])}
        ${rankListHTML(all, { from: 3 })}
      </div>`;
    },
    outro: () => `
      <div class="stack center outro">
        <p class="eyebrow">Trivia Atom Sales · Rumbo a Río 🌴</p>
        <h1 class="title">¿Cuánto conoces a tus <em>compañeros</em>?</h1>
        <p class="sub" style="font-size:22px">Ahora nos vamos a salas pequeñas para conocernos mejor. 👋</p>
        <div class="spacer"></div>
        <div class="row" style="justify-content:center"><button class="btn ghost small" id="back">← Volver al podio</button><button class="btn ghost small" id="again">Nueva partida</button></div>
      </div>`,
  };
  app.innerHTML = (V[view] || V.setup)();
  bind(view);
}

function renderQuestionsEditor() {
  return `
  <div class="col" style="margin:4vh auto 0;max-width:760px"><div class="card stack">
    <p class="eyebrow">Banco de preguntas</p>
    <h2 class="h2">${S.questions ? `${S.questions.length} preguntas cargadas` : 'Carga las preguntas'}</h2>
    <p class="sub">Pega el contenido de <b>preguntas.json</b> o elige el archivo. Las respuestas correctas quedan guardadas solo para administradores.</p>
    <input type="file" id="qfile" accept=".json,application/json" class="input">
    <textarea class="input" id="qtext" placeholder='{"preguntas": [ ... ]}'></textarea>
    <ul class="error" id="qerr" style="padding-left:18px"></ul>
    <div class="row"><button class="btn orange" id="qsave">Guardar preguntas</button>${S.questions ? '<button class="btn ghost" id="qcancel">Cancelar</button>' : ''}</div>
  </div></div>`;
}

function bind(view) {
  const g = S.game;
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  if (view === 'questions') {
    const ta = document.getElementById('qtext');
    document.getElementById('qfile').onchange = async (e) => { const f = e.target.files[0]; if (f) ta.value = await f.text(); };
    on('qcancel', () => { S.editingQuestions = false; S.key = null; onChange(); });
    on('qsave', () => guard(async () => {
      const errEl = document.getElementById('qerr');
      let json;
      try { json = JSON.parse(ta.value); } catch { errEl.innerHTML = '<li>El texto no es un JSON válido.</li>'; return; }
      const v = validateQuestions(json);
      if (!v.ok) { errEl.innerHTML = v.errors.map((e) => `<li>${esc(e)}</li>`).join(''); return; }
      await api.uploadQuestions(v.questions);
      S.questions = v.questions;
      S.editingQuestions = false; S.key = null;
      toast(`${v.questions.length} preguntas guardadas`);
      onChange();
    }));
  }
  on('open', () => guard(() => api.runTransition('openLobby', S.questions)));
  on('startbtn', () => guard(async () => {
    if (!S.players.length && !confirm('Todavía no hay jugadores. ¿Iniciar igual?')) return;
    await api.runTransition('start', S.questions);
  }));
  if (view === 'ready') {
    document.querySelectorAll('#durations .chipbtn').forEach((b) => {
      b.onclick = () => { S.duration = Number(b.dataset.s); document.querySelectorAll('#durations .chipbtn').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); };
    });
    on('launch', () => guard(() => api.runTransition('launch', S.questions, { durationSec: S.duration })));
  }
  on('closebtn', () => closeNow());
  on('next', () => guard(() => api.runTransition('next', S.questions)));
  on('back', () => guard(() => api.runTransition('back', S.questions)));
  on('again', () => guard(async () => {
    if (!confirm('¿Empezar una nueva partida? Se borran jugadores y puntos.')) return;
    await api.resetGame(S.questions);
    S.confettiDone = false;
  }));
  if (view === 'results') {
    animateBars(app);
    if (g.question.type === 'cloud') cloudFor(g.qIndex)(document.getElementById('cloud'), g.results?.cloud || []);
  }
  if (view === 'final' && !S.confettiDone) { S.confettiDone = true; confetti(6000); }
}

// actualizaciones pequeñas sin redibujar toda la pantalla
let lastCloudKey = '';
const cloudRenderers = new Map();
function cloudFor(q) { if (!cloudRenderers.has(q)) cloudRenderers.set(q, createCloudRenderer()); return cloudRenderers.get(q); }
function patch() {
  const pc = document.getElementById('pcount');
  if (pc) pc.textContent = String(S.players.length);
  const roster = document.getElementById('roster');
  if (roster) {
    const sorted = [...S.players].sort((a, b) => (a.joinedAtMs || 0) - (b.joinedAtMs || 0));
    const key = sorted.map((p) => p.uid + p.name + p.avatar).join(',');
    if (roster.dataset.key !== key) {
      roster.dataset.key = key;
      roster.innerHTML = sorted.map((p) => `<span class="chip">${avatarHTML(p.avatar, 34)}<span class="n">${esc(p.name)}</span><button class="x" data-uid="${esc(p.uid)}" title="Sacar a ${esc(p.name)}">×</button></span>`).join('');
      roster.querySelectorAll('.x').forEach((b) => {
        b.onclick = async () => {
          const p = S.players.find((x) => x.uid === b.dataset.uid);
          if (p && confirm(`¿Sacar a ${p.name} de la partida?`)) await api.kickPlayer(p.uid).catch((e) => toast(String(e)));
        };
      });
    }
    const lc = document.getElementById('lobbycount');
    if (lc) lc.textContent = String(S.players.length);
  }
  const ac = document.getElementById('anscount');
  if (ac) {
    ac.textContent = String(S.answers.length);
    document.getElementById('anstotal').textContent = String(S.players.length);
  }
  const cloud = document.getElementById('cloud');
  if (cloud && S.game?.phase === 'question') {
    const ms = (t) => (t && t.toMillis ? t.toMillis() : Number.MAX_SAFE_INTEGER);
    const byTime = [...S.answers].sort((a, b) => ms(a.at) - ms(b.at));
    const words = aggregateWords(byTime.map((a) => a.text || ''), { order: 'arrival' });
    const key = JSON.stringify(words);
    if (key !== lastCloudKey) { lastCloudKey = key; cloudFor(S.game.qIndex)(cloud, words); }
  }
}

init();
