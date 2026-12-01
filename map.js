// 마을 지도: 집, 학교, 직장, 병원을 그리고 사람이 낮에는 일터로, 밤에는 집으로 움직인다
const HOUSE_W = 122, HOUSE_H = 76;
const MAP_W = 800, MAP_H = 500;
const PLACES = {
  school: { x: 20, y: 168, w: 250, h: 142, label: '🏫 학교' },
  work: { x: 275, y: 168, w: 250, h: 142, label: '🏢 직장' },
  hospital: { x: 530, y: 168, w: 250, h: 142, label: '🏥 병원' },
};
const STATE_NAMES = {
  [S]: '건강', [E1]: '잠재기 (감염됐지만 아직 전파 못 함)', [E2]: '증상 전 전파 시기 (증상은 없지만 전파 가능)',
  [I1]: '경증 (집에서 쉬는 중)', [I2]: '중증', [R]: '회복', [V]: '백신 접종', [D]: '사망',
};
const STATE_SHORT = { [S]: '건강', [E1]: '잠재기', [E2]: '증상 전 전파', [I1]: '경증', [I2]: '중증', [R]: '회복', [V]: '백신', [D]: '사망' };
const ROLE_NAMES = { adult: '어른', child: '아이', elder: '노인' };

const map = { pos: [], lastTick: 0, interval: 1000, running: false, effects: [], selected: -1, hosp: {}, focus: null, hintTarget: null };
const FIG_DRAW_W = 32, FIG_DRAW_H = 48; // 지도에 그리는 사람 크기(px). 중심은 몸통 한가운데

function houseRect(h) {
  return { x: 20 + (h % 6) * 128, y: h < 6 ? 24 : 396, w: HOUSE_W, h: HOUSE_H };
}

// 집 안에서 이 사람이 서는 자리
function homeSlot(v, i) {
  const r = houseRect(v.home[i]), k = v.members[v.home[i]].indexOf(i);
  return { x: r.x + 18 + k * 24, y: r.y + 49 };
}

// 학교·직장에서 이 사람이 서는 자리
function placeSlot(v, i, name) {
  const pl = PLACES[name], k = (name === 'school' ? v.school : v.work).indexOf(i);
  return gridSlot(pl, k);
}

function gridSlot(pl, k) {
  k %= 30;
  return { x: pl.x + 20 + (k % 10) * 23, y: pl.y + 58 + Math.floor(k / 10) * 29 };
}

// 병원에 있는 환자들의 자리를 정한다 (매 프레임, 환자 수가 바뀌므로)
function updateHospital(v) {
  map.hosp = {};
  let k = 0;
  for (let i = 0; i < v.size; i++) {
    if (v.daytimePlace(i) === 'hospital') map.hosp[i] = gridSlot(PLACES.hospital, k++);
  }
}

function isDay() {
  return !map.running || performance.now() - map.lastTick < map.interval * 0.6;
}

function targetOf(v, i) {
  const place = v.daytimePlace(i);
  if (place === 'hospital') return map.hosp[i]; // 입원 환자는 밤낮으로 병원
  if (!isDay() || place === 'home') return homeSlot(v, i);
  return placeSlot(v, i, place);
}

function mapReset(v) {
  map.pos = v.state.map((_, i) => ({ ...homeSlot(v, i) }));
  map.effects = [];
  map.selected = -1;
  map.hintTarget = null;
}

// 하루가 지날 때 호출: 전파 효과(선)를 저장한다
function mapNotifyTick(newly) {
  map.lastTick = performance.now();
  for (const o of newly) map.effects.push({ ...o, t: map.lastTick });
}

function drawBackground(g) {
  g.fillStyle = '#e4f1d8';
  g.fillRect(0, 0, MAP_W, MAP_H);
  g.fillStyle = '#c9ced6';
  g.fillRect(0, 112, MAP_W, 40);
  g.fillRect(0, 316, MAP_W, 40);
  g.strokeStyle = '#fff';
  g.setLineDash([14, 12]);
  g.lineWidth = 2;
  for (const y of [132, 336]) { g.beginPath(); g.moveTo(0, y); g.lineTo(MAP_W, y); g.stroke(); }
  g.setLineDash([]);
  g.lineWidth = 1;
}

function drawBuildings(g, v) {
  if (v.myHouse >= 0) { // 시민 모드: 우리 집을 노랗게 반짝이게
    const r = houseRect(v.myHouse);
    g.fillStyle = 'rgba(255,210,63,.45)';
    g.strokeStyle = '#e0a82e';
    g.lineWidth = 3;
    g.fillRect(r.x - 8, r.y - 12, r.w + 16, r.h + 20);
    g.strokeRect(r.x - 8, r.y - 12, r.w + 16, r.h + 20);
    g.fillStyle = '#8a5a00';
    g.font = 'bold 12px sans-serif';
    g.fillText('👪 우리 집', r.x + 24, r.y + (v.myHouse < 6 ? r.h + 5 : -17));
  }
  for (let h = 0; h < HOUSE_SIZES.length; h++) {
    const r = houseRect(h);
    g.fillStyle = '#fff6e0';
    g.fillRect(r.x, r.y, r.w, r.h);
    g.strokeStyle = '#b89968';
    g.strokeRect(r.x, r.y, r.w, r.h);
    g.fillStyle = '#c4553d';
    g.beginPath();
    g.moveTo(r.x - 6, r.y + 24); g.lineTo(r.x + r.w / 2, r.y - 6); g.lineTo(r.x + r.w + 6, r.y + 24);
    g.fill();
    g.fillStyle = '#8a6a3c';
    g.font = '12px sans-serif';
    g.fillText(`🏠 ${h + 1}번 집`, r.x + 6, r.y + 38);
  }
  for (const pl of Object.values(PLACES)) {
    g.fillStyle = '#ffffffcc';
    g.fillRect(pl.x, pl.y, pl.w, pl.h);
    g.strokeStyle = '#8aa0c4';
    g.strokeRect(pl.x, pl.y, pl.w, pl.h);
    g.fillStyle = '#35507f';
    g.font = '16px sans-serif';
    const closed = (pl === PLACES.school && v.policy.school) || (pl === PLACES.work && v.policy.remote);
    g.fillText(pl.label + (closed ? ' (닫음)' : ''), pl.x + 10, pl.y + 24);
  }
  drawBeds(g, v);
}

// 병원의 병상: 칸 하나가 병상 하나. 가득 차면 붉게 바뀐다
function drawBeds(g, v) {
  const cap = v.bedCap(), beds = Math.min(cap, 30), used = v.bedsUsed();
  for (let k = 0; k < beds; k++) {
    const s = gridSlot(PLACES.hospital, k);
    g.fillStyle = k < used ? '#ffe3e3' : '#eef4ff';
    g.strokeStyle = '#9db4d8';
    g.fillRect(s.x - 11, s.y + 6, 22, 17);
    g.strokeRect(s.x - 11, s.y + 6, 22, 17);
  }
  g.font = '13px sans-serif';
  g.fillStyle = used >= cap ? '#c0262d' : '#35507f';
  g.fillText(`🛏 병상 ${used} / ${cap}${used >= cap ? ' (가득 참)' : ''}`,
    PLACES.hospital.x + 100, PLACES.hospital.y + 22);
}

// 접촉자 추적으로 밝혀진 감염 경로(역학 연결)를 점선으로 그린다
function drawTraceLinks(g, v) {
  if (!v.traceLinks.length) return;
  g.save();
  g.setLineDash([6, 5]);
  g.strokeStyle = 'rgba(30,140,200,.7)';
  g.lineWidth = 2;
  for (const l of v.traceLinks) {
    const a = map.pos[l.from], b = map.pos[l.to];
    g.beginPath();
    g.moveTo(a.x, a.y); g.lineTo(b.x, b.y);
    g.stroke();
  }
  g.restore();
}

function drawEffects(g, now) {
  map.effects = map.effects.filter(e => now - e.t < 900);
  for (const e of map.effects) {
    const a = map.pos[e.from], b = map.pos[e.to];
    g.globalAlpha = 1 - (now - e.t) / 900;
    g.strokeStyle = e.pre ? '#a855c7' : '#e5484d';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(a.x, a.y); g.lineTo(b.x, b.y);
    g.stroke();
    g.beginPath();
    g.arc(b.x, b.y, 18 + (now - e.t) / 50, 0, Math.PI * 2);
    g.stroke();
  }
  g.globalAlpha = 1;
  g.lineWidth = 1;
}

function drawPeople(g, v) {
  updateHospital(v);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 0; i < v.size; i++) {
    const p = map.pos[i], t = targetOf(v, i);
    p.x += (t.x - p.x) * 0.12;
    p.y += (t.y - p.y) * 0.12;
  }
  // 아래쪽(앞쪽)에 선 사람이 위에 겹치도록 y 순서대로 그린다
  const order = map.pos.map((_, i) => i).sort((a, b) => map.pos[a].y - map.pos[b].y);
  for (const i of order) {
    const p = map.pos[i];
    if (i === map.selected) { // 선택한 사람 발밑 표시
      g.strokeStyle = '#ff9f1a';
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(p.x, p.y + 22, 19, 7, 0, 0, Math.PI * 2);
      g.stroke();
    }
    if (map.hintTarget === i) { // 💡 힌트가 가리키는 사람
      g.strokeStyle = '#e0a82e';
      g.lineWidth = 3;
      g.setLineDash([5, 4]);
      g.beginPath();
      g.ellipse(p.x, p.y + 4, 22, 29, 0, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      g.font = '18px sans-serif';
      g.fillStyle = '#000';
      g.fillText('✨', p.x + 12, p.y - 26);
    }
    if (map.focus !== null && displayState(v, i) === map.focus) { // 구획 흐름도에서 고른 구획의 사람들을 강조
      g.fillStyle = 'rgba(255,210,63,.55)';
      g.strokeStyle = '#e0a82e';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(p.x, p.y + 4, 21, 28, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.drawImage(personSprite(v, i), p.x - FIG_DRAW_W / 2, p.y - FIG_DRAW_H / 2, FIG_DRAW_W, FIG_DRAW_H);
    if ((v.manualAdmit || isPolicyMode()) && v.state[i] === I2 && !v.inBed[i]) { // 병상을 기다리는 중증 환자(의료진·정책관리자 모드)
      g.font = '16px sans-serif';
      g.fillStyle = '#000';
      g.fillText('🆘', p.x + 12, p.y - 24);
    }
    if (v.traced[i] && !v.known[i]) { // 접촉자 추적으로 지목된 사람: 위험도 색 (빨강=높음, 주황=보통, 노랑=낮음)
      const lv = v.tracedRisk[i] ? v.tracedRisk[i].level : 1;
      g.fillStyle = lv === 3 ? '#e5484d' : lv === 2 ? '#f5922e' : '#f2d04b';
      g.strokeStyle = '#2a2233';
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(p.x - 11, p.y - 21, 8, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.font = '10px sans-serif';
      g.fillStyle = '#000';
      g.fillText('🔎', p.x - 11, p.y - 21);
    }
    if (v.isolated[i] && (v.state[i] === E1 || v.state[i] === E2)) {
      g.font = '13px sans-serif';
      g.fillStyle = '#000';
      g.fillText('🔒', p.x + 12, p.y - 22);
    }
  }
  g.lineWidth = 1;
  g.textAlign = 'start';
  g.textBaseline = 'alphabetic';
}

function drawMap(v) {
  const g = $('village').getContext('2d');
  drawBackground(g);
  drawBuildings(g, v);
  drawEffects(g, performance.now());
  drawTraceLinks(g, v);
  drawPeople(g, v);
  drawCallout(g, v);
  g.fillStyle = '#35507f';
  g.font = '13px sans-serif';
  g.fillText(isDay() ? '☀️ 낮: 학교·직장·병원으로' : '🌙 밤: 집으로', 610, 150);
}

// 클릭한 곳에서 가장 가까운 사람 번호 (없으면 -1)
function personAt(ev, v) {
  const c = $('village'), r = c.getBoundingClientRect();
  const x = (ev.clientX - r.left) * (c.width / r.width);
  const y = (ev.clientY - r.top) * (c.height / r.height);
  let best = -1, bestD = 20 * 20;
  map.pos.forEach((p, i) => {
    const d = (p.x - x) ** 2 + ((p.y - y) * 0.75) ** 2; // 세로로 긴 캐릭터라 세로는 조금 느슨하게
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}

function personInfo(v, i) {
  if (v.hideStates) return epiPersonInfo(v, i);
  const sick = [E1, E2, I1, I2].includes(v.state[i]) ? `, ${v.timer[i]}일째` : '';
  const iso = v.isolated[i] && (v.state[i] === E1 || v.state[i] === E2) ? ' · 🔒 격리 중' : '';
  const bed = v.state[i] !== I2 ? '' : v.inBed[i] ? ' · 🛏 입원 중' : ' · ⚠️ 병상이 없어 집에서 앓는 중';
  return `👤 ${v.home[i] + 1}번 집 ${ROLE_NAMES[v.role[i]]} · ${STATE_NAMES[v.state[i]]}${sick}${iso}${bed} · 옮긴 사람 ${v.spread[i]}명`;
}

function mapLoop(v) {
  drawMap(v);
  requestAnimationFrame(() => mapLoop(v));
}
