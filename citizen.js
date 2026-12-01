// 시민 모드의 규칙 (화면과 상관없는 부분): 우리 가족의 마스크, 외출, 아프면 쉬기가 R의 세 요소를 바꾼다.
// R = (하루에 밖에서 만나는 사람 수) × (한 번 만날 때 전파 확률) × (밖에서 전파할 수 있는 기간)

// 하루에 줄어드는 일상 점수: 집에만 있으면 크게(그날은 회복도 못 함), 마스크는 조금, 아픈 가족이 쉬면 조금. 집에 머물지 않으면 +2씩 회복
const LIFE = { stay: 5, mask: 1, rest: 2, recover: 2 };

function applyFamily(v) {
  for (const j of v.members[v.myHouse]) {
    v.maskP[j] = v.famMask;
    v.stayP[j] = v.famStay;
    v.workSick[j] = !v.famRest; // 아프면 쉬기를 끄면, 아파도 학교·직장에 간다
  }
}

// 우리 집 사람 한 명이 밖의 사람에게 옮길 수 있는 평균 수 (R)
function famR(v) {
  const p = v.params;
  const contact = v.famStay ? 0 : p.contacts * 0.6;       // 접촉의 40%는 집 안(가족), 60%가 밖
  const prob = p.p * (v.famMask ? 0.6 : 1);
  const period = p.e2 + (v.famRest ? 0 : p.ill);          // 증상 전(E2) + 아파도 나다니면 증상 기간까지
  return { contact, prob, period, r: contact * prob * period };
}

function familySick(v) {
  return v.members[v.myHouse].filter(j => v.state[j] === I1 || v.state[j] === I2).length;
}

function familyInfected(v) {
  return v.members[v.myHouse].filter(j => v.state[j] !== S && v.state[j] !== V).length;
}

// 판 시작: 우리 집을 정하고, 다른 집에서 증상이 있는 사람 1명과 증상 전 감염자 1명으로 시작한다
function citizenSeed(v) {
  v.myHouse = Math.floor(Math.random() * v.members.length);
  v.famMask = false; v.famStay = false; v.famRest = true;
  v.life = 100; v.rSum = 0; v.rDays = 0; v.useDays = { mask: 0, stay: 0, norest: 0 };
  const pool = v.work.filter(j => v.home[j] !== v.myHouse).sort(() => Math.random() - 0.5);
  const [a, b] = [pool[0], pool.find(j => v.home[j] !== v.home[pool[0]])];
  v.state[a] = I1; v.timer[a] = 1;
  v.state[b] = E2; v.timer[b] = 0;
  applyFamily(v);
}

// 하루가 지난 뒤: 그날의 R과 일상 점수를 기록한다
function citizenAfterDay(v) {
  let d = v.famStay ? -LIFE.stay : LIFE.recover; // 집에만 있는 날은 회복하지 못한다

  if (v.famMask) d -= LIFE.mask;
  if (v.famRest && familySick(v) > 0) d -= LIFE.rest;
  v.life = Math.max(0, Math.min(100, v.life + d));
  const f = famR(v); // 그날 쓴 설정으로 계산한 R
  v.rSum += f.r; v.rDays++;
  v.useDays = v.useDays || { mask: 0, stay: 0, norest: 0 };
  if (v.famMask) v.useDays.mask++;
  if (v.famStay) v.useDays.stay++;
  if (!v.famRest) v.useDays.norest++;
  if (v.life <= 0 && v.famStay) { v.famStay = false; applyFamily(v); } // 점수가 바닥나면 더는 못 버텨서 외출을 다시 한다
}

// ---- 화면 ----

function isCitizenMode() { return activeMode() === 'citizen'; }

let lastR = null; // 직전에 그린 R의 세 요소 (바뀐 숫자를 강조하려고)

function setupCitizenMode() {
  const sc = currentScenario();
  citizenSeed(village);
  lastR = null;
  $('stage-title').textContent = sc.title;
  $('mission').textContent = `${currentRole.icon} ${currentRole.name}: 노랗게 반짝이는 우리 집을 지켜요. 마스크, 집에만 있기, 아프면 쉬기를 켜고 끄면서 우리 집의 R(병을 퍼뜨리는 정도)을 1보다 작게 만들어 보세요.`;
  $('hint').textContent = '마을에 병이 퍼지기 시작했어요. 우리 집부터 지켜요!';
}

const TOGGLES = [
  { id: 'cit-mask', key: 'famMask', icon: '😷', name: '마스크 쓰기', effect: '전파 확률 ↓' },
  { id: 'cit-stay', key: 'famStay', icon: '🏠', name: '집에만 있기', effect: '밖에서 만나는 수 ↓ · 일상 점수 크게 ↓' },
  { id: 'cit-rest', key: 'famRest', icon: '🛌', name: '아프면 쉬기', effect: '전파 가능 기간 ↓' },
];

function showCitizenPanel(v) {
  if (!isCitizenMode()) return;
  $('cit-day').textContent = `${v.day}일째 · ${v.myHouse + 1}번 집`;
  $('cit-family').innerHTML = v.members[v.myHouse].map(j =>
    `<span class="fm" style="border-color:${COLORS[v.state[j]]}"><i style="background:${COLORS[v.state[j]]}"></i>${ROLE_NAMES[v.role[j]]} · ${STATE_SHORT[v.state[j]]}</span>`).join('');
  for (const t of TOGGLES) {
    const b = $(t.id), on = v[t.key];
    b.className = 'tog' + (on ? ' on' : '');
    b.innerHTML = `<span>${t.icon} ${t.name}</span><b>${on ? '켜짐' : '꺼짐'}</b><small>${t.effect}</small>`;
  }
  const f = famR(v), cur = [f.contact, f.prob, f.period];
  const chg = i => lastR && Math.abs(cur[i] - lastR[i]) > 1e-9 ? ' chg' : '';
  lastR = cur;
  $('cit-r').innerHTML = `<div class="rrow">
      <div class="rt${chg(0)}"><span>📞 밖에서<br>만나는 수</span><b>${f.contact.toFixed(1)}</b><small>명/일</small></div><em>×</em>
      <div class="rt${chg(1)}"><span>💧 전파<br>확률</span><b>${Math.round(f.prob * 100)}%</b><small>한 번 만날 때</small></div><em>×</em>
      <div class="rt${chg(2)}"><span>⏳ 전파<br>기간</span><b>${f.period}</b><small>일</small></div><em>=</em>
      <div class="rt r ${f.r < 1 ? 'ok' : 'bad'}"><span>우리 집<br>R</span><b>${f.r.toFixed(2)}</b></div>
    </div>
    <p>${f.r < 1 ? '✅ R이 1보다 작아요. 우리 집에서 밖으로 병이 퍼지지 않아요.' : '⚠️ R이 1보다 커요. 우리 집에서 병이 퍼질 수 있어요.'}</p>`;
  $('cit-life').innerHTML = `<label>🎒 일상 점수 <b>${Math.round(v.life)}</b> / 100</label>
    <div class="bar"><i style="width:${v.life}%" class="${v.life < 40 ? 'warn' : ''}"></i></div>`;
  $('cit-goals').innerHTML = '<b>🎯 목표</b>' + currentScenario().goals
    .map(g => goalChip(g, v)).join('');
  $('cit-note').textContent = citizenNote(v, f);
}

function citizenNote(v, f) {
  if (v.life < 25) return '😮‍💨 일상 점수가 많이 떨어졌어요. 집에만 있기를 줄여야 해요.';
  const sick = familySick(v);
  if (sick > 0 && !v.famRest) return '⚠️ 아픈 가족이 쉬지 않고 나다니고 있어요! 전파 기간이 길어져요.';
  if (v.day === 0) return '아직 아무것도 켜지 않았어요. 어떤 숫자가 바뀌는지 하나씩 켜 보세요.';
  if (f.r >= 1) return '우리 집 R이 1이 넘어요. 마스크나 집에 머물기로 낮춰 보세요.';
  return '잘하고 있어요! 마을에 감염자가 많은 때에는 더 조심하고, 줄어들면 일상 점수를 회복하세요.';
}

// 예상 → 체험 → 확인: 처음 쓰는 스위치는 켜기 전에 R이 어떻게 될지 먼저 예상해 본다.
// 맞든 틀리든 점수는 없고, 직접 켠 뒤 바뀐 숫자가 답을 보여 준다
const PREDICTIONS = {
  famMask: {
    q: '😷 마스크를 쓰면 우리 집 R은 어떻게 될까요?',
    options: ['아주 조금(10% 안팎) 줄어요', '약 40% 줄어요', '0이 돼요'], answer: 1,
    reveal: (b, a) => `마스크는 "전파 확률" 칸만 ${Math.round(b.prob * 100)}% → ${Math.round(a.prob * 100)}%로 줄였어요. 접촉 수와 기간은 그대로라서, 곱한 R이 그만큼만 줄었어요.`,
  },
  famStay: {
    q: '🏠 집에만 있으면 우리 집 R은 어떻게 될까요?',
    options: ['조금 줄어요', '절반으로 줄어요', '0이 돼요 (밖에서 만나는 사람이 없으니까)'], answer: 2,
    reveal: b => `집에만 있으니 "밖에서 만나는 수"가 ${b.contact.toFixed(1)}명 → 0명이 됐어요. 세 숫자를 곱하는 R은 하나가 0이면 0이 돼요. 대신 일상 점수가 깎여요.`,
  },
  famRest: {
    q: '🛌 "아프면 쉬기"를 끄면(아파도 나다니면) R은 어떻게 될까요?',
    options: ['조금 커져요 (1.5배 이하)', '아주 많이 커져요 (3배 이상)', '그대로예요'], answer: 1,
    reveal: (b, a) => `"전파 기간"이 ${b.period}일 → ${a.period}일로 늘었어요. 증상이 나타난 뒤에도 밖에서 옮길 수 있게 됐기 때문이에요.`,
  },
};

function citToggle(key) {
  const v = village;
  if (PREDICTIONS[key] && !story.active && !v.predicted[key]) return askPrediction(key); // 튜토리얼 연습 중에는 바로 켠다
  applyToggle(key);
}

function applyToggle(key) {
  const v = village;
  v[key] = !v[key];
  sfx(v[key] ? 'on' : 'off');
  applyFamily(v);
  refresh();
  storyEvent('toggle');
  const ev = pendingEvent(v);
  if (ev) showDiscovery(ev, v);
}

function askPrediction(key) {
  const pr = PREDICTIONS[key], v = village, shuffled = shuffleOptions(pr);
  $('pr-q').textContent = '🔮 켜기 전에 먼저 예상해 보세요! ' + pr.q;
  $('pr-result').innerHTML = '';
  const box = $('pr-opts');
  box.innerHTML = '';
  shuffled.options.forEach((text, n) => {
    const b = document.createElement('button');
    b.className = 'opt';
    b.textContent = text;
    b.onclick = () => resolvePrediction(key, n === shuffled.answer);
    box.appendChild(b);
  });
  $('pr-skip').hidden = false;
  $('pr-ok').hidden = true;
  $('pr-skip').onclick = () => { v.predicted[key] = true; $('predict-box').hidden = true; applyToggle(key); };
  $('predict-box').hidden = false;
}

function resolvePrediction(key, right) {
  const v = village, pr = PREDICTIONS[key], before = famR(v);
  v.predicted[key] = true;
  sfx(right ? 'good' : 'oops');
  v.predictStats.total++;
  if (right) v.predictStats.right++;
  applyToggle(key); // 이제 실제로 켠다 → R 숫자 칸이 반짝이며 바뀐다
  const after = famR(v);
  const pct = before.r > 0 ? ` (${after.r >= before.r ? '+' : ''}${Math.round((after.r / before.r - 1) * 100)}%)` : '';
  $('pr-opts').innerHTML = '';
  $('pr-q').textContent = '';
  $('pr-result').innerHTML = `<b>${right ? '✅ 예상이 맞았어요!' : '🤔 예상과 달랐어요.'}</b> 우리 집 R: ${before.r.toFixed(2)} → ${after.r.toFixed(2)}${pct}<br>${pr.reveal(before, after)}`;
  $('pr-skip').hidden = true;
  $('pr-ok').hidden = false;
  markConcept('rfactors', right ? 'mastered' : 'seen');
}

$('pr-ok').onclick = () => { $('predict-box').hidden = true; };

for (const t of TOGGLES) $(t.id).onclick = () => citToggle(t.key);
$('btn-cit-next').onclick = () => { if (!village.isOver()) tick(); };
$('btn-cit-skip').onclick = () => skipToEnd();
