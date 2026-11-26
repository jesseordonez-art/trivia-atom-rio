// Pantalla del jugador.
import {
  mountScene, mountLogo, avatarHTML, esc, fmt, timerHTML, updateTimer, optionsHTML, podiumHTML, confetti,
} from './ui.js?v=mwy5smhz';
import { COUNTRIES, FACES, avatarSVG, flagSVG } from './avatars.js?v=mwy5smhz';
import * as api from './game-api.js?v=mwy5smhz';
import { resolvePlayerView } from './logic/playerView.js?v=mwy5smhz';
import { remainingMs } from './logic/clock.js?v=mwy5smhz';
import { OPTION_LETTERS } from './logic/questions.js?v=mwy5smhz';

const scene = mountScene();
mountLogo(document.querySelector('.brand'));
const app = document.getElementById('app');
const statusEl = document.getElementById('status');

const S = {
  uid: null, game: null, me: null, myAnswer: null, offsetMs: 0,
  wasJoined: localStorage.getItem('trivia.wasJoined') === '1',
  view: null, key: null, checkedQ: null, sending: false, confettiDone: false,
  form: { name: localStorage.getItem('trivia.name') || '', country: localStorage.getItem('trivia.country') || null, face: Number(localStorage.getItem('trivia.face') || 0), error: '' },
};

const setStatus = (t) => { statusEl.textContent = t; };

async function init() {
  try {
    S.uid = await api.ensureAnonymousUser();
  } catch (e) {
    console.error(e);
    app.innerHTML = '<div class="card center"><h2 class="h2">No pudimos conectarte</h2><p class="sub">Revisa tu internet y recarga la página.</p></div>';
    return;
  }
  setStatus('🟢 Conectado');
  api.subscribeGame((g) => { S.game = g; onChange(); }, () => setStatus('🔴 Sin conexión'));
  api.subscribeMe(S.uid, async (me) => {
    const had = !!S.me;
    S.me = me;
    if (me && !had) {
      S.wasJoined = true;
      localStorage.setItem('trivia.wasJoined', '1');
      api.measureClockOffset(S.uid).then((o) => { S.offsetMs = o; }).catch(() => {});
    }
    onChange();
  });
  setInterval(tick, 250);
}

function onChange() {
  const g = S.game;
  if (g?.phase === 'question' && S.me && S.checkedQ !== g.qIndex && S.myAnswer?.qIndex !== g.qIndex) {
    S.checkedQ = g.qIndex;
    api.getMyAnswer(S.uid, g.qIndex).then((a) => { if (a) { S.myAnswer = a; onChange(); } });
  }
  const view = resolvePlayerView({ game: g, me: S.me, wasJoined: S.wasJoined, myAnswer: S.myAnswer, nowMs: Date.now(), offsetMs: S.offsetMs });
  const key = [
    view, g?.phase, g?.qIndex,
    view === 'lobby' ? JSON.stringify(g?.roster || []) + g?.phase : '',
    view === 'result' ? JSON.stringify(S.me?.lastResult) + S.me?.rank + S.me?.score + JSON.stringify(g?.results?.correctIndex) : '',
    view === 'podium' || view === 'final' || view === 'outro' ? JSON.stringify(g?.leaderboard) + S.me?.rank : '',
    view === 'ready' ? S.me?.score : '',
  ].join('|');
  if (key === S.key) return;
  S.key = key;
  S.view = view;
  scene.dim(!['join', 'lobby'].includes(view));
  render(view);
}

function tick() {
  const g = S.game;
  if (!g || (S.view !== 'question' && S.view !== 'answered')) return;
  const left = remainingMs({ startedAtMs: g.startedAtMs, durationSec: g.durationSec, nowMs: Date.now(), offsetMs: S.offsetMs });
  updateTimer(app, left, g.durationSec * 1000);
  if (S.view === 'question' && left <= 0 && !S.sending) onChange();
}

const total = () => S.game?.totalQuestions || 12;
const meHeader = () => S.me ? `<div class="row" style="justify-content:center;gap:10px">${avatarHTML(S.me.avatar, 34)}<b>${esc(S.me.name)}</b><span class="pill">${fmt(S.me.score)} pts</span></div>` : '';

function render(view) {
  const g = S.game;
  const R = {
    join: renderJoin,
    kicked: () => `<div class="card center stack"><div class="verdict">👋</div><h2 class="h2">Te sacaron de la partida</h2><p class="sub">Si fue un error, vuelve a entrar.</p><button class="btn block" id="rejoin">Volver a entrar</button></div>`,
    lobby: () => `
      <div class="center stack">
        <div>${avatarHTML(S.me.avatar, 110)}</div>
        <h2 class="h2">¡Listo, <span class="grad">${esc(S.me.name)}</span>!</h2>
        <p class="sub" style="margin-top:0">${g && g.phase === 'lobby' ? 'Espera a que todos tus compañeros se conecten.' : 'Ya quedaste registrado. La sala abre en un momento.'}</p>
        <div class="pill" style="align-self:center">👥 ${(g?.roster || []).length} conectados</div>
        <div class="roster">${(g?.roster || []).map((p) => `<span class="chip">${avatarHTML(p.avatar, 28)}<span class="n">${esc(p.name)}</span></span>`).join('')}</div>
      </div>`,
    ready: () => `
      <div class="center stack">
        ${meHeader()}
        <p class="eyebrow" style="margin-top:20px">Pregunta ${g.qIndex + 1} de ${total()}</p>
        <h2 class="title" style="font-size:clamp(40px,12vw,64px)">¡Prepárate!</h2>
        <p class="sub">La pregunta aparece en cualquier momento. Responde rápido: más rapidez, más puntos.</p>
      </div>`,
    question: renderQuestion,
    answered: () => `
      <div class="center stack">
        <div class="qhead"><span class="pill">Pregunta ${g.qIndex + 1} de ${total()}</span>${timerHTML()}</div>
        <div class="verdict">🚀</div>
        <h2 class="h2">¡Respuesta enviada!</h2>
        ${S.myAnswer && S.myAnswer.choice !== undefined && g.question?.options ? `<p class="sub">Elegiste <b>${OPTION_LETTERS[S.myAnswer.choice]} · ${esc(g.question.options[S.myAnswer.choice])}</b></p>` : ''}
        ${S.myAnswer && S.myAnswer.text ? `<p class="sub">Escribiste <b>${esc(S.myAnswer.text)}</b>. ¡Mírala en la pantalla compartida! 👀</p>` : ''}
        <p class="sub">Espera a que se acabe el tiempo…</p>
      </div>`,
    tooLate: () => `<div class="center stack"><div class="verdict">⏱️</div><h2 class="h2">Se acabó el tiempo</h2><p class="sub">Ya casi salen los resultados.</p></div>`,
    calculating: () => `<div class="center stack"><div class="verdict">🧮</div><h2 class="h2">Calculando resultados…</h2></div>`,
    waiting: () => `<div class="center stack">${meHeader()}<div class="verdict">👀</div><h2 class="h2">Entraste en plena pregunta</h2><p class="sub">Espera la siguiente, ya juegas.</p></div>`,
    result: renderResult,
    podium: () => `
      <div class="center stack">
        <p class="eyebrow">Así vamos</p>
        ${podiumHTML(g.leaderboard || [], { small: true })}
        <div class="card"><h2 class="h2">Vas ${S.me.rank || '–'}º</h2><p class="sub" style="margin-top:4px">${fmt(S.me.score)} puntos</p></div>
      </div>`,
    final: () => `
      <div class="center stack">
        <p class="eyebrow">¡Podio final!</p>
        ${podiumHTML(g.leaderboard || [], { small: true })}
        <div class="card"><h2 class="h2">Terminaste ${S.me.rank || '–'}º</h2><p class="sub" style="margin-top:4px">${fmt(S.me.score)} puntos · ¡Gracias por jugar! Nos vemos en Río 🌴</p></div>
      </div>`,
    outro: () => `
      <div class="center stack">
        ${meHeader()}
        <p class="eyebrow" style="margin-top:18px">Trivia Atom Sales · Rumbo a Río 🌴</p>
        <h1 class="title" style="font-size:clamp(38px,10vw,58px)">¿Cuánto conoces a tus <em>compañeros</em>?</h1>
        <p class="sub">Ahora nos vamos a salas pequeñas de Meet para conocernos mejor. 👋</p>
      </div>`,
  };
  app.innerHTML = (R[view] || R.lobby)();
  bind(view);
}

function renderJoin() {
  const f = S.form;
  const preview = f.country ? `${f.country}-${f.face}` : `xx-${f.face}`;
  return `
  <div class="stack">
    <div><p class="eyebrow">Team building de ventas · Rumbo a Río 🌴</p><h1 class="title" style="font-size:clamp(40px,11vw,60px)">Trivia Atom <em>Sales</em></h1></div>
    <div class="card stack">
      <div class="row" style="flex-wrap:nowrap;gap:16px">
        <div id="preview">${avatarSVG(preview, 84)}</div>
        <div style="flex:1;min-width:0">
          <p class="label">Tu nombre</p>
          <input class="input" id="name" maxlength="20" autocomplete="nickname" placeholder="Ej: Tatiana" value="${esc(f.name)}">
        </div>
      </div>
      <div>
        <p class="label">¿De dónde eres?</p>
        <div class="flags" id="flags">${COUNTRIES.map((c) => `<button type="button" class="flagbtn" data-c="${c.code}" aria-pressed="${f.country === c.code}">${flagSVG(c.code, 34, 23)}<span>${esc(c.name)}</span></button>`).join('')}</div>
      </div>
      <div>
        <p class="label">Elige tu cara</p>
        <div class="row" id="faces" style="justify-content:space-between">${FACES.map((name, i) => `<button type="button" class="avatar-opt" data-f="${i}" aria-pressed="${f.face === i}" title="${name}">${avatarHTML(`${f.country || 'xx'}-${i}`, 58)}</button>`).join('')}</div>
      </div>
      <p class="error" id="err">${esc(f.error)}</p>
      <button class="btn orange big block" id="go">Entrar a la sala 🚀</button>
    </div>
  </div>`;
}

function renderQuestion() {
  const g = S.game;
  const q = g.question;
  const body = q.type === 'cloud'
    ? `<form id="cloudform" class="stack"><input class="input" id="word" maxlength="24" placeholder="Escribe una palabra" autocomplete="off"><button class="btn orange block" type="submit">Enviar</button></form>`
    : optionsHTML(q.options, { buttons: true });
  return `
  <div class="stack">
    <div class="qhead"><span class="pill">Pregunta ${g.qIndex + 1} de ${total()}</span>${timerHTML()}</div>
    <h2 class="qtext">${esc(q.text)}</h2>
    ${body}
  </div>`;
}

function renderResult() {
  const g = S.game;
  const q = g.question || {};
  const lr = S.me.lastResult || {};
  const ci = g.results?.correctIndex;
  let icon; let head; let extra = '';
  if (q.type === 'cloud') { icon = '☁️'; head = lr.answered ? '¡Gracias por tu palabra!' : 'Esta no la respondiste'; }
  else if (ci === null || ci === undefined) { icon = '🗳️'; head = lr.answered ? '¡Voto registrado!' : 'No votaste'; extra = 'Esta era votación: no da puntos.'; }
  else if (lr.correct) { icon = '✅'; head = '¡Correcto!'; }
  else if (lr.answered) { icon = '❌'; head = 'Esta vez no'; }
  else { icon = '⏱️'; head = 'No alcanzaste a responder'; }
  const answer = q.type === 'choice' && ci !== null && ci !== undefined
    ? `<div class="answer-banner" style="align-self:center">La respuesta correcta es ${OPTION_LETTERS[ci]} · ${esc(q.options[ci])}</div>` : '';
  return `
  <div class="center stack">
    <div class="verdict">${icon}</div>
    <h2 class="h2">${head}</h2>
    ${lr.correct ? `<div class="points grad">+${fmt(lr.points)}</div>` : ''}
    ${extra ? `<p class="sub" style="margin-top:0">${extra}</p>` : ''}
    ${answer}
    ${(S.me.score || 0) > 0 ? `<div class="card"><p class="sub" style="margin:0">Vas</p><h2 class="h2">${S.me.rank || '–'}º de ${g.playerCount || '–'}</h2><p class="sub" style="margin-top:4px">${fmt(S.me.score)} puntos</p></div>` : `<p class="sub">Aún no sumas puntos: ¡la próxima es tuya!</p>`}
  </div>`;
}

function bind(view) {
  if (view === 'join') return bindJoin();
  if (view === 'kicked') {
    document.getElementById('rejoin').onclick = () => {
      S.wasJoined = false; localStorage.removeItem('trivia.wasJoined'); S.key = null; onChange();
    };
  }
  if (view === 'question') {
    const g = S.game;
    updateTimer(app, remainingMs({ startedAtMs: g.startedAtMs, durationSec: g.durationSec, nowMs: Date.now(), offsetMs: S.offsetMs }), g.durationSec * 1000);
    app.querySelectorAll('button.opt').forEach((b) => {
      b.onclick = () => send({ choice: Number(b.dataset.i) }, b);
    });
    const form = document.getElementById('cloudform');
    if (form) {
      const input = document.getElementById('word');
      input.focus();
      form.onsubmit = (e) => { e.preventDefault(); const w = input.value.trim(); if (w) send({ text: w }); };
    }
  }
  if (view === 'answered') {
    const g = S.game;
    updateTimer(app, remainingMs({ startedAtMs: g.startedAtMs, durationSec: g.durationSec, nowMs: Date.now(), offsetMs: S.offsetMs }), g.durationSec * 1000);
  }
  if (view === 'final' && !S.confettiDone) { S.confettiDone = true; confetti(); }
}

async function send(payload, btn) {
  if (S.sending) return;
  S.sending = true;
  const qIndex = S.game.qIndex;
  app.querySelectorAll('button, input').forEach((el) => { el.disabled = true; });
  if (btn) btn.classList.add('picked');
  try {
    const r = await api.submitAnswer(S.uid, qIndex, payload);
    if (r === 'ok' || r === 'already') S.myAnswer = { qIndex, ...payload };
    if (r === 'ok' && navigator.vibrate) navigator.vibrate(30);
  } catch (e) {
    console.error(e);
  } finally {
    S.sending = false;
    S.key = null;
    onChange();
  }
}

function bindJoin() {
  const f = S.form;
  const name = document.getElementById('name');
  const preview = document.getElementById('preview');
  const refreshPreview = () => {
    preview.innerHTML = avatarSVG(`${f.country || 'xx'}-${f.face}`, 84);
    document.querySelectorAll('#faces .avatar-opt').forEach((b) => {
      b.innerHTML = avatarHTML(`${f.country || 'xx'}-${b.dataset.f}`, 58);
      b.setAttribute('aria-pressed', String(Number(b.dataset.f) === f.face));
    });
  };
  name.oninput = () => { f.name = name.value; };
  document.querySelectorAll('.flagbtn').forEach((b) => {
    b.onclick = () => {
      f.country = b.dataset.c;
      document.querySelectorAll('.flagbtn').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      refreshPreview();
    };
  });
  document.querySelectorAll('#faces .avatar-opt').forEach((b) => {
    b.onclick = () => { f.face = Number(b.dataset.f); refreshPreview(); };
  });
  const err = document.getElementById('err');
  document.getElementById('go').onclick = async () => {
    if (!f.name.trim()) { err.textContent = 'Escribe tu nombre.'; name.focus(); return; }
    if (!f.country) { err.textContent = 'Elige tu país.'; return; }
    const btn = document.getElementById('go');
    btn.disabled = true; btn.textContent = 'Entrando…';
    try {
      const r = await api.joinGame(S.uid, { name: f.name, avatar: `${f.country}-${f.face}` });
      if (!r.ok) {
        err.textContent = { taken: 'Ese nombre ya está en uso. Agrega tu apellido o una inicial.', empty: 'Escribe tu nombre.', tooLong: 'Máximo 20 caracteres.' }[r.error] || 'No se pudo entrar.';
        btn.disabled = false; btn.textContent = 'Entrar a la sala 🚀';
        return;
      }
      localStorage.setItem('trivia.name', r.name);
      localStorage.setItem('trivia.country', f.country);
      localStorage.setItem('trivia.face', String(f.face));
    } catch (e) {
      console.error(e);
      err.textContent = 'No se pudo entrar. Revisa tu conexión e intenta de nuevo.';
      btn.disabled = false; btn.textContent = 'Entrar a la sala 🚀';
    }
  };
  name.onkeydown = (e) => { if (e.key === 'Enter') document.getElementById('go').click(); };
}

init();
