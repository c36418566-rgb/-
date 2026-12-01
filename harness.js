// 시험용 도구: 브라우저 대신 가짜 화면(DOM)과 가짜 오디오로 게임을 돌려 본다.
// 사용: const t = require('./harness'); t.A 는 게임 안의 함수들, t.press('버튼id') 처럼 조작한다.
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..') + '/';
const els = {};
const mkctx = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => {
  if (k === 'ellipse' && a.length < 7) throw new Error('ellipse args');
  if (k === 'createRadialGradient' || k === 'createLinearGradient') return { addColorStop() {} };
}), set: (t, k, v) => { t[k] = v; return true; } });
const mk = id => {
  if (els[id]) return els[id];
  const e = els[id] = { id, hidden: false, textContent: '', _html: '', value: '', children: [], dataset: {}, style: {}, className: '', spot: false, disabled: false,
    width: 800, height: 500, appendChild(c) { this.children.push(c); }, insertBefore(n) { this.children.push(n); }, prepend() {}, addEventListener() {},
    set innerHTML(v) { this._html = v; this.children = []; }, get innerHTML() { return this._html; },
    querySelector(sel) { return sel === 'input' ? { value: (this._html.match(/value="([^"]*)"/) || [])[1], addEventListener() {} } : mk('x'); },
    getContext: mkctx, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 500 }),
    classList: { add() {}, remove() {}, toggle(n, f) { if (n === 'spot') e.spot = !!f; } }, scrollIntoView() {}, querySelectorAll(sel) { return sel.includes('data-gate') ? this.children.filter(c => c.dataset && c.dataset.gate) : []; } };
  return e;
};
const store = { startSeen: '1', tutorialDone: '1' };
const html = fs.readFileSync(dir + 'index.html', 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
const code = scripts.map(f => fs.readFileSync(dir + f, 'utf8')).join('\n;\n');
const pending = [], sounds = [], intervals = [], clickHandlers = [];
class FakeAC {
  constructor() { this.currentTime = 0; this.state = 'running'; this.destination = {}; }
  resume() {}
  createGain() { return { gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
  createOscillator() {
    const o = { type: 'sine', frequency: { setValueAtTime(f) { o.f = f; }, exponentialRampToValueAtTime() {} }, connect() {}, start() { sounds.push({ type: o.type, f: o.f }); }, stop() {} };
    return o;
  }
}
const env = {
  document: { addEventListener: (n, f) => { if (n === 'click') clickHandlers.push(f); }, body: { classList: { add() {}, remove() {} } },
    createElement: () => mk('c' + Math.random()), getElementById: mk, querySelector: s => mk(s), querySelectorAll: () => [] },
  localStorage: { getItem: k => store[k], setItem: (k, v) => { store[k] = v; } },
  window: { AudioContext: FakeAC, innerWidth: 800, innerHeight: 600, print() { sounds.push({ print: true }); } },
  location: { search: '' },
  requestAnimationFrame: () => {}, setInterval: f => { intervals.push(f); return intervals.length; }, clearInterval: () => {},
  setTimeout: f => { pending.push(f); return 1; }, clearTimeout: () => {},
  performance: { now: () => Date.now() },
};
const names = Object.keys(env);
// 게임 안의 함수와 값을 꺼내 쓰기 위해 한 번 감싼다
const exportsList = 'tick, pickRole, map, EVENTS, ROLES, ROLE_TUTORIALS, story, conceptState, activeMode, drawMap, epiCases, currentScenario, showRoleSelect, ' +
  'pendingQuizzes, REQ_QUIZZES, midQuizDue, showRequiredQuiz, renderQuiz, completePass, medicRelease, applyFamily, familyInfected, citizenAfterDay, shuffleOptions, passOf, bestOf, triesOf, canPassWithTwo, unlockAll, sfx, finishScenario, recordResult, passWithTwo, isUnlocked, allPassed, showCertificate, snd, setMuted, SFX, loadStage, currentRole,  TITLES, medicPatients, medicBuyBed, S, E1, E2, I1, I2, R, D';
const A = new Function(...names, code + `\nreturn { get village() { return village; }, ${exportsList} };`)(...names.map(n => env[n]));

const flush = () => { while (pending.length) pending.shift()(); };
const press = id => mk(id).onclick();
const plain = id => mk(id).innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const resultText = () => mk('result').innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
// 개념 이벤트의 퀴즈 창이 열려 있으면 정답으로 풀고 닫는다
const answerEvents = () => {
  for (let g = 0; g < 12 && !mk('event').hidden; g++) {
    const ev = A.EVENTS.find(e => { try { return e.say(A.village) === mk('event-text').textContent; } catch (x) { return false; } });
    for (const q of (ev.quizzes || [ev.quiz])) { mk('event-opts').children.find(b => b.textContent === q.options[q.answer]).onclick(); mk('event-next').onclick(); }
    mk('event').hidden = true;
  }
};
const answerIncident = () => { let n = 0; while (!mk('incident').hidden && n++ < 6) { const b = mk('inc-choices').children.find(c => !c.disabled); if (!b) break; b.onclick(); mk('inc-next').onclick(); } };
const skipIntro = () => { for (let g = 0; g < 40 && A.story.active; g++) { mk('story-next').onclick(); flush(); } };
const closeCard = () => { mk('mission-card').hidden = true; };
const startRole = r => { store['tut.' + r] = '1'; A.pickRole(r); flush(); skipIntro(); closeCard(); };
['discovery', 'predict-box', 'event', 'incident', 'mission-card', 'start-screen', 'codex', 'certificate'].forEach(id => { mk(id).hidden = true; });

module.exports = { A, mk, els, store, env, sounds, intervals, clickHandlers, flush, press, plain, resultText, answerEvents, answerIncident, skipIntro, closeCard, startRole, dir };
