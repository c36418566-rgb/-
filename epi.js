// 역학조사관 모드의 규칙 (화면과 상관없는 부분): 검사, 접촉자 추적, 증상 신고
// 검사하기 전에는 증상이 없는 사람(건강·잠복·회복)의 상태를 알 수 없다.

const isPositive = st => st === E1 || st === E2 || st === I1 || st === I2;

// 증상이 나타난 사람은 병원에 가서 저절로 확진된다 (키트를 쓰지 않는다)
function epiAutoReport(v) {
  for (let i = 0; i < v.size; i++) {
    if ((v.state[i] === I1 || v.state[i] === I2) && !(v.known[i] && isPositive(v.knownState[i]))) {
      v.known[i] = true; v.knownState[i] = v.state[i]; v.knownDay[i] = v.day;
      v.isolated[i] = true;
    }
  }
}

// 선택한 사람을 검사한다. 키트 1개를 쓰고, 양성이면 바로 격리한다
function epiTest(v, i) {
  if (v.kitsLeft <= 0) return { ok: false, why: 'kits' };
  v.kitsLeft--; v.tests++;
  const st = v.state[i], pos = isPositive(st);
  if (!pos && v.traced[i]) v.negTraced++;
  v.known[i] = true; v.knownState[i] = st; v.knownDay[i] = v.day;
  if (pos) {
    v.positives++; v.isolated[i] = true;
    if (st === E1 || st === E2) v.foundHidden++;
  }
  return { ok: true, state: st, positive: pos };
}

// 확진자 i의 접촉자를 찾는다: 같은 집, 최근 5일 동안 만난 사람, 나를 감염시킨 사람, 내가 감염시킨 사람
function epiTrace(v, i) {
  if (!(v.known[i] && isPositive(v.knownState[i]))) return { ok: false, why: 'notcase' };
  if (v.tracedCase[i]) return { ok: false, why: 'done' };
  v.tracedCase[i] = true;
  const set = new Set(v.members[v.home[i]]);
  v.contactLog[i].forEach(c => set.add(c.j));
  if (v.source[i] >= 0) set.add(v.source[i]);
  for (let j = 0; j < v.size; j++) if (v.source[j] === i) set.add(j);
  set.delete(i);
  const times = {};
  for (const c of v.contactLog[i]) times[c.j] = (times[c.j] || 0) + 1;
  for (const j of set) {
    // 위험도는 접촉이 얼마나 밀접했는지로만 정한다: 같은 집 > 여러 번 만남 > 한 번 만남
    let risk = { level: 1, why: times[j] ? '최근 한 번 만남' : '조사에서 지목됨' };
    if (v.home[j] === v.home[i]) risk = { level: 3, why: '같은 집에서 지냄' };
    else if ((times[j] || 0) >= 2) risk = { level: 2, why: `최근 ${times[j]}번 만남` };
    if (!v.tracedRisk[j] || v.tracedRisk[j].level < risk.level) v.tracedRisk[j] = risk;
    v.traced[j] = true; v.traceLinks.push({ from: i, to: j });
  }
  return { ok: true, count: set.size };
}

// 화면에 보이는 상태: 검사 전에는 증상이 없으면 건강해 보인다
function displayState(v, i) {
  const st = v.state[i];
  if (!v.hideStates) return st;
  if (st === D || st === I1 || st === I2) return st;          // 증상과 사망은 겉으로 드러난다
  return v.known[i] ? v.knownState[i] : -1;                   // -1: 아직 모르는 사람
}

// 판 시작: 이미 증상이 나타나 확진된 지표환자 1명(조사의 출발점)과,
// 그 환자와 접촉해 이미 감염됐지만 증상이 없는 사람 3명(가족 2명, 직장 동료 1명),
// 그리고 지표환자와 연결되지 않은 숨은 감염자 1명(접촉자 추적만으로는 찾을 수 없는 지역사회 전파)
function epiSeedOutbreak(v) {
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const idx = pick(v.work);
  v.state[idx] = I1; v.timer[idx] = 1;                  // 증상이 나타난 지 1일
  const family = v.members[v.home[idx]].filter(j => j !== idx);
  const mates = v.work.filter(j => j !== idx && v.home[j] !== v.home[idx]);
  const coworkers = [];
  while (coworkers.length < 4) { const c = pick(mates); if (!coworkers.includes(c)) coworkers.push(c); }
  for (const j of family.concat(coworkers)) v.contactLog[idx].push({ j, day: 0 }); // 최근 만난 사람 기록
  const fams = family.slice().sort(() => Math.random() - 0.5).slice(0, 2); // 같은 집 감염자 2명
  const w = coworkers[0];
  for (const [j, st] of [[fams[0], E2], [fams[1], E1], [w, E1]]) {  // 이미 감염된 접촉자 (증상 없음)
    v.state[j] = st; v.timer[j] = 1; v.source[j] = idx; v.spread[idx]++;
  }
  const others = v.work.filter(j => v.home[j] !== v.home[idx] && !coworkers.includes(j));
  const u = pick(others);                                // 지표환자와 무관한 숨은 감염자
  v.state[u] = E2; v.timer[u] = 0;
  epiAutoReport(v);                                      // 지표환자는 병원에서 이미 확진돼 격리 중
  v.indexCase = idx;
  return idx;
}

// ---- 화면 ----

function isEpiMode() {
  return !!currentRole && currentRole.key === 'epi';
}

function infectedTotal(v) { return v.size - v.count(S) - v.count(V); }

// 12일째까지의 양성률 (12일 전에 끝났으면 그때까지). 검사가 너무 적으면 인정하지 않는다
const MIN_TESTS_12 = 20;
function earlyPositivity(v) {
  const tests = v.pos12 != null ? v.pos12Tests : v.tests;
  if (tests < MIN_TESTS_12) return 0;
  return v.pos12 != null ? v.pos12 : v.positives / v.tests;
}

// 화면에 보이는 인원 (검사 전의 사람은 구획을 알 수 없다)
function shownCount(v, st) {
  if (!v.hideStates) return v.count(st);
  let n = 0;
  for (let i = 0; i < v.size; i++) if (displayState(v, i) === st) n++;
  return n;
}

function setupEpiMode() {
  const sc = currentScenario();
  village.hideStates = true;
  village.kits = sc.kits;
  village.kitsLeft = sc.kits;
  village.pos12 = null;
  village.negTraced = 0;
  village.controlDay = null;
  village.hints = 0; // 힌트를 쓴 횟수
  village.noPosDays = 0; village.casesBefore = 0;               // 새 확진자가 없던 날 수
  epiSeedOutbreak(village);
  map.callout = village.indexCase; // 튜토리얼을 이미 본 사람에게도: 첫 확진자를 누를 때까지 크게 가리킨다
  village.casesBefore = epiCases(village).length;
  $('epi-msg').textContent = '';
  $('epi-hint').hidden = true;
  $('stage-title').textContent = sc.title;
  $('mission').textContent = `${currentRole.icon} ${currentRole.name}: 확진된 첫 환자(선택돼 있어요)가 만난 사람부터 조사하세요. 지도의 사람을 눌러 선택한 뒤 🧪 검사나 🔎 접촉자 추적을 하고, "다음 날로"를 눌러 하루를 보내요. 증상이 없는 감염자는 겉으로 알 수 없어요!`;
  $('hint').textContent = '병원에서 확진된 환자가 나왔어요. 이 환자가 누구를 만났는지부터 알아봐요.';
}

// 새 확진자가 이만큼 연속으로 없으면 유행이 통제된 것으로 본다 (이 병의 잠복기 = E1 1일 + E2 2일 = 3일.
// 숨은 감염자가 남아 있었다면 그 안에 증상이 나타나 새 확진자가 생긴다)
const CONTROL_DAYS = 3;

// 유행이 통제되면 남은 기간(격리된 사람이 가족에게 옮기는 것까지)을 자동으로 진행하고 결과를 보여 준다
function epiControlNow() {
  const v = village;
  v.controlDay = v.day;
  while (!v.isOver() && v.day < 200) { v.step(); epiAfterTick(v); }
  showToast('🛡 유행을 막았어요!');
  sfx('win');
  refresh();
  finish();
}

// 하루가 지난 뒤: 증상이 나타난 사람은 저절로 확진되고, 12일째 양성률을 기록한다
function epiAfterTick(v) {
  epiAutoReport(v);
  const cases = epiCases(v).length;                     // 이틀 동안 새 확진자가 없으면 힌트를 권한다
  v.noPosDays = cases === v.casesBefore ? v.noPosDays + 1 : 0;
  v.casesBefore = cases;
  map.hintTarget = null;
  $('epi-hint').hidden = true;
  $('epi-msg').textContent = '';
  if (v.day === 12 && v.pos12 == null) { v.pos12 = v.tests ? v.positives / v.tests : 0; v.pos12Tests = v.tests; }
}

function epiPersonInfo(v, i) {
  const who = `👤 ${v.home[i] + 1}번 집 ${ROLE_NAMES[v.role[i]]}`;
  const st = displayState(v, i);
  let s;
  if (st === -1) s = '상태를 모름 (검사해 봐야 알 수 있어요)';
  else if ([I1, I2, D].includes(v.state[i])) s = STATE_NAMES[v.state[i]];
  else s = `${v.day - v.knownDay[i]}일 전 검사 결과: ${STATE_NAMES[v.knownState[i]]}`;
  return `${who} · ${s}${v.traced[i] && !v.known[i] ? ' · 🔎 접촉자' : ''}${v.isolated[i] ? ' · 🔒 격리 중' : ''}`;
}

function epiCases(v) {
  const out = [];
  for (let i = 0; i < v.size; i++) if (v.known[i] && isPositive(v.knownState[i])) out.push(i);
  return out;
}

function epiNote(v) {
  const cases = epiCases(v), untraced = cases.filter(i => !v.tracedCase[i]);
  const cand = v.traced.filter((t, i) => t && !(v.known[i] && isPositive(v.knownState[i]))).length;
  if (v.kitsLeft === 0) return '오늘 키트를 모두 썼어요. 위의 "다음 날로"를 눌러 하루를 보내세요.';
  if (v.noPosDays >= 2) return '💡 이틀 동안 새 확진자가 없어요. 막히면 💡 힌트 버튼을 눌러 보세요!';
  if (v.tests >= 3 && v.positives === 0) {
    return untraced.length
      ? '아직 양성이 없어요. 🔎 접촉자 추적을 눌러, 확진자가 만난 사람부터 검사해 보세요!'
      : '아직 양성이 없어요. 접촉자 목록의 "위험 높음"부터 검사해 보세요!';
  }
  if (!cases.length) return '아직 확진자가 없어요. 증상이 나타나기 전에 감염자를 찾아낼 수 있을까요? 사람을 선택해 🧪 검사해 보세요.';
  if (untraced.length) return `확진자 ${untraced.length}명의 접촉자를 아직 추적하지 않았어요. 🔎를 눌러 보세요.`;
  if (cand) return '접촉자 목록의 "위험 높음"(같은 집)부터 검사하면 양성이 나올 가능성이 높아요.';
  return '키트가 남았어요. 누구를 검사할지 골라 보세요.';
}

// 다음에 눌러야 할 버튼을 깜빡여서 알려 준다 (처음 양성을 찾을 때까지)
function epiGuide(v, firstTestBtn) {
  const mark = (el, on) => { if (el) el.classList.toggle('spot', !!on); };
  const untraced = epiCases(v).filter(i => !v.tracedCase[i]);
  const first = v.positives === 0;
  mark($('btn-epi-trace'), first && untraced.length > 0 && v.kitsLeft > 0);
  mark(firstTestBtn, first && untraced.length === 0 && v.kitsLeft > 0);
  mark($('btn-epi-hint'), v.noPosDays >= 2);
  mark($('btn-epi-next'), v.kitsLeft === 0 && !v.isOver());
}

function showEpiPanel(v) {
  if (!isEpiMode()) return;
  const rate = v.tests ? Math.round(v.positives / v.tests * 100) + '%' : '-';
  const items = [
    ['🧪 오늘 남은 키트', `${v.kitsLeft} / ${v.kits}`], ['📋 검사 횟수', v.tests + '회'],
    ['➕ 양성', `${v.positives}명 (${rate})`], ['🕵️ 증상 전 발견', v.foundHidden + '명'],
    ['✅ 확진', epiCases(v).length + '명'], ['🔒 격리', v.isolated.filter(Boolean).length + '명'],
  ];
  $('epi-day').textContent = `${v.day}일째`;
  $('epi-sel').textContent = map.selected >= 0 ? personInfo(v, map.selected) : '지도에서 사람을 눌러 선택하세요';
  $('epi-stats').innerHTML = items.map(([k, val]) => `<div class="bitem"><span>${k}</span><b>${val}</b></div>`).join('');
  $('epi-goals').innerHTML = '<b>🎯 목표</b>' + currentScenario().goals
    .map(g => goalChip(g, v)).join('');
  const nd = Math.min(CONTROL_DAYS, v.noPosDays || 0);
  $('epi-control').innerHTML = `🛡 <b>유행 통제까지 ${nd} / ${CONTROL_DAYS}일</b> <small>(새 확진자가 없는 날이 ${CONTROL_DAYS}일 이어지면 클리어!)</small>
    <div class="bar"><i style="width:${nd / CONTROL_DAYS * 100}%"></i></div>`;
  $('epi-note').textContent = epiNote(v);
  epiGuide(v, showContactList(v));
}

const RISK_LABEL = { 3: '위험 높음', 2: '위험 보통', 1: '위험 낮음' };

// 접촉자 목록: 아직 검사하지 않은 사람이 먼저, 위험도 순. 첫 번째 미검사 줄의 검사 버튼을 돌려준다
function showContactList(v) {
  const list = [];
  for (let i = 0; i < v.size; i++) if (v.traced[i] && !(v.known[i] && isPositive(v.knownState[i]))) list.push(i);
  $('epi-contacts-box').hidden = list.length === 0;
  list.sort((a, b) => (v.known[a] ? 1 : 0) - (v.known[b] ? 1 : 0) || v.tracedRisk[b].level - v.tracedRisk[a].level);
  const box = $('epi-contacts');
  box.innerHTML = '';
  let firstBtn = null;
  for (const i of list) {
    const r = v.tracedRisk[i], tested = v.known[i];
    const row = document.createElement('div');
    row.className = `contact lv${r.level}${i === map.selected ? ' sel' : ''}`;
    row.innerHTML = `<span class="badge">${RISK_LABEL[r.level]}</span> <b>${v.home[i] + 1}번 집 ${ROLE_NAMES[v.role[i]]}</b>
      <small>${r.why} · ${tested ? `음성 (${v.day - v.knownDay[i]}일 전 검사)` : '아직 검사 안 함'}</small>`;
    row.onclick = () => { map.selected = i; $('info').textContent = personInfo(v, i); refresh(); };
    const btn = document.createElement('button');
    btn.textContent = '🧪 검사';
    btn.onclick = ev => { if (ev && ev.stopPropagation) ev.stopPropagation(); map.selected = i; epiDoTest(i); };
    row.appendChild(btn);
    box.appendChild(row);
    if (!tested && !firstBtn) firstBtn = btn;
  }
  return firstBtn;
}

// 💡 힌트: 아직 찾지 못한 감염자 한 명을 바로 알려 준다 (접촉자 목록 안의 사람을 먼저)
function epiHiddenList(v) { // 아직 확인되지 않은 실제 감염자(E1·E2)
  const out = [];
  for (let i = 0; i < v.size; i++) {
    if ((v.state[i] === E1 || v.state[i] === E2) && !(v.known[i] && isPositive(v.knownState[i]))) out.push(i);
  }
  return out;
}

function epiHint(v) {
  const hidden = epiHiddenList(v);
  const cand = hidden.filter(i => v.traced[i] && !v.known[i]);
  const t = cand.length ? cand[0] : hidden.length ? hidden[0] : -1;
  v.hints++;
  let text;
  map.hintTarget = null;
  if (t < 0) {
    text = '지금은 찾아야 할 숨은 감염자가 남아 있지 않아요. 다음 날로 넘어가요.';
  } else {
    map.hintTarget = t;
    map.selected = t;
    text = `✨ 이 사람이 감염자예요! ${v.home[t] + 1}번 집 ${v.role[t] === 'elder' ? '노인' : ROLE_NAMES[v.role[t]]} (반짝이는 사람) — 🧪 검사해서 확인해 보세요.`;
  }
  $('epi-hint').hidden = false;
  $('epi-hint').textContent = `💡 ${text}`;
  $('info').textContent = text;
  refresh();
  sfx('ding');
  storyEvent('hint');
}

function epiMessage(text) {
  $('info').textContent = text;
  $('epi-msg').textContent = text;
  refresh();
  const ev = pendingEvent(village);
  if (ev) showDiscovery(ev, village);
}

function epiDoTest(i, prefix = '') {
  const v = village;
  if (i < 0) return epiMessage('먼저 지도에서 검사할 사람을 눌러 선택하세요.');
  if (v.known[i] && isPositive(v.knownState[i])) return epiMessage('이미 확진되어 격리된 사람이에요.');
  if (story.active && v.kitsLeft <= 0) v.kitsLeft = v.kits; // 튜토리얼 중에는 키트가 모자라 막히지 않게 한다
  const wasTraced = v.traced[i];
  if (map.hintTarget === i) map.hintTarget = null;
  const r = epiTest(v, i);
  if (!r.ok) return epiMessage('오늘 키트를 모두 썼어요. "다음 날로"를 눌러 하루를 보내세요.');
  let extra = '';
  if (r.state === E1 || r.state === E2) extra = ' → 증상은 없지만 감염된 사람이었어요! 격리했어요.';
  else if (r.positive) extra = ' → 격리했어요.';
  else if (wasTraced) extra = ' → 접촉자라고 모두 감염되는 건 아니에요. 같은 집처럼 밀접하게 접촉한 사람일수록 위험이 높아요.';
  epiMessage(`${prefix}🧪 ${v.home[i] + 1}번 집 ${ROLE_NAMES[v.role[i]]}: ${r.positive ? '양성' : '음성'} (${STATE_NAMES[r.state]})${extra}`);
  sfx(r.positive ? 'good' : 'tick');
  storyEvent('test');
}

// 다음에 검사할 접촉자: 아직 검사하지 않은 사람을 먼저(위험도 높은 순),
// 모두 검사했다면 전에 음성이었던 사람 중 위험도가 높고 검사한 지 오래된 사람을 다시 (그 뒤에 감염됐을 수 있으므로). 없으면 -1
function epiNextContact(v) {
  let best = -1;
  const rank = i => [v.known[i] ? 1 : 0, -v.tracedRisk[i].level, v.known[i] ? v.knownDay[i] : 0];
  const less = (a, b) => { const x = rank(a), y = rank(b); for (let k = 0; k < 3; k++) if (x[k] !== y[k]) return x[k] < y[k]; return false; };
  for (let i = 0; i < v.size; i++) {
    if (!v.traced[i] || (v.known[i] && isPositive(v.knownState[i]))) continue;
    if (v.known[i] && v.knownDay[i] >= v.day) continue; // 오늘 이미 검사한 사람은 제외
    if (best < 0 || less(i, best)) best = i;
  }
  return best;
}

// 선택한 사람이 없거나 이미 확진자면, 접촉자 목록에서 가장 위험한 사람을 대신 검사한다
$('btn-epi-test').onclick = () => {
  const v = village;
  let i = map.selected, prefix = '';
  // 선택한 사람이 없거나, 이미 확진자거나, 오늘 이미 검사한 사람이면 다음 접촉자로 넘어간다
  const usable = i >= 0 && !(v.known[i] && (isPositive(v.knownState[i]) || v.knownDay[i] >= v.day));
  if (!usable) {
    const next = epiNextContact(v);
    if (next < 0) return epiMessage(epiCases(v).some(c => !v.tracedCase[c]) ? '검사할 접촉자가 아직 없어요. 먼저 🔎 접촉자 추적을 눌러요.' : '오늘 검사할 접촉자는 모두 검사했어요. 다음 날로 넘어가요.');
    i = map.selected = next;
    prefix = v.known[next] ? '(전에 음성이었던 위험한 접촉자를 다시 검사했어요) ' : '(다음으로 위험한 접촉자를 검사했어요) ';
  }
  epiDoTest(i, prefix);
};

$('btn-epi-trace').onclick = () => {
  const v = village;
  let i = map.selected; // 확진자가 선택돼 있지 않으면 아직 추적하지 않은 확진자를 자동으로 고른다
  if (!(i >= 0 && v.known[i] && isPositive(v.knownState[i]) && !v.tracedCase[i])) {
    const next = epiCases(v).filter(c => !v.tracedCase[c]);
    if (next.length) i = map.selected = next[0];
  }
  if (i < 0) return epiMessage('먼저 확진자를 선택하세요.');
  const r = epiTrace(v, i);
  if (!r.ok) return epiMessage(r.why === 'done' ? '이미 접촉자 추적을 마친 확진자예요.' : '확진된 사람만 접촉자를 추적할 수 있어요. 먼저 검사해 보세요.');
  epiMessage(`🔎 접촉자 ${r.count}명을 찾았어요. 🔎 표시가 붙은 사람을 먼저 검사해 보세요.`);
  sfx('on');
  storyEvent('trace');
};

// 끝난 뒤: 숨겼던 실제 상태와 그래프를 모두 공개한다
function epiReveal() {
  village.hideStates = false;
  $('stats').hidden = false;
  $('chart').hidden = false;
  $('legend').hidden = false;
  refresh();
}

$('btn-epi-hint').onclick = () => epiHint(village);
$('btn-epi-next').onclick = () => { if (!village.isOver()) tick(); };

$('btn-epi-skip').onclick = () => skipToEnd();
