// 정책관리자 모드: 방역 브리핑(효과 수치), 예산·순응도 게이지, 모드 설정
const START_BUDGET = 100;

function isPolicyMode() {
  return !!currentRole && currentRole.key === 'policy';
}

// 정책관리자 모드에서는 시나리오의 병 특성을 쓰고, 나오면 연구소 값으로 되돌린다.
// restoreLabParams는 슬라이더를 만들기 전에, applyScenarioParams는 만든 뒤에 부른다
// (슬라이더가 값을 눈금에 맞춰 바꾸므로, 시나리오 값을 먼저 넣으면 0.22가 0.2로 바뀐다)
let labParams = null;
function restoreLabParams() {
  if (!labParams) return;
  Object.assign(village.params, labParams);
  labParams = null;
}
function applyScenarioParams() {
  if (!activeMode()) return;
  if (!labParams) labParams = { ...village.params };
  Object.assign(village.params, currentScenario().params);
}

// 역할에 맞게 화면을 바꾼다 (loadStage에서 호출)
function setupMode() {
  map.callout = null; // 역할이 바뀌면 지도의 '여기를 누르세요' 표시는 끈다 (역학조사관 모드가 다시 켠다)
  const pm = isPolicyMode(), em = isEpiMode(), cm = isCitizenMode(), mm = isMedicMode();
  const role = pm || em || cm || mm;
  $('lab-controls').hidden = role;
  $('briefing').hidden = !pm;
  $('policy-box').hidden = em || cm || mm;
  $('epi-panel').hidden = !em;
  $('cit-panel').hidden = !cm;
  $('med-panel').hidden = !mm;
  $('stats').hidden = em || cm || mm;   // 역학조사관 모드에서는 실제 인원 숫자와 그래프를 숨긴다 (끝나면 공개)
  $('chart').hidden = em;
  $('legend').hidden = em;
  $('btn-start').hidden = role;
  $('btn-speed').hidden = role;
  $('btn-skip').hidden = !pm;
  $('dock').hidden = !pm; // 정책관리자: 스크롤해도 보이는 아래 막대
  $('btn-step').hidden = em || cm || mm; // 이 모드들은 자기 패널의 '다음 날로' 버튼을 쓴다
  $('btn-step').textContent = role ? '다음 날로 ▶' : '하루만';
  if (em) return setupEpiMode();
  if (cm) return setupCitizenMode();
  if (mm) return setupMedicMode();
  if (!pm) return;
  const sc = currentScenario();
  village.budgetLimit = sc.budget;
  village.complianceOn = true;
  // 이웃 마을에서 온 첫 환자들: 직장에 다니는 어른
  const adults = village.work.slice().sort(() => Math.random() - 0.5);
  for (let k = 0; k < sc.initial; k++) village.infect(adults[k]);
  incidentPlan(village); // 이번 판에 일어날 사건 카드를 뽑는다
  $('stage-title').textContent = sc.title;
  $('mission').textContent = `${currentRole.icon} ${currentRole.name}: 정책 카드를 켜고 끈 뒤 "다음 날로"를 눌러 하루를 보냅니다. 브리핑의 수치가 어떻게 움직이는지 보면서 효과와 비용, 시민의 협조 사이에서 균형을 잡으세요.`;
  $('hint').textContent = '첫 환자가 나왔어요. 아직 아무도 모르는 사이에 병이 퍼지고 있을지도 몰라요.';
}

// 늘면 나쁜 수치에 화살표를 붙인다 (▲ 빨강=늘어남, ▼ 초록=줄어듦)
function arrow(now, prev) {
  if (prev === undefined || now === prev) return '<span class="flat">–</span>';
  return now > prev ? '<span class="up">▲</span>' : '<span class="down">▼</span>';
}

function gauge(id, label, value, max, text, warn) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  $(id).innerHTML = `<label>${label}</label>
    <div class="bar"><i style="width:${pct}%" class="${warn ? 'warn' : ''}"></i></div><b>${text}</b>`;
}

function briefingNote(v) {
  if (v.bankrupt) return '💸 예산이 바닥나 모든 정책이 중단됐습니다. 이제는 정책 없이 지켜볼 수밖에 없어요.';
  if (v.compliance < 40) return `😠 순응도가 많이 떨어졌어요. 같은 정책도 효과가 ${Math.round(v.strength() * 100)}%밖에 나오지 않습니다. 불편한 정책을 꺼서 순응도를 회복하는 것도 방법이에요.`;
  const pre = v.preShare();
  if (pre !== null && pre > 0.5 && !v.policy.test && !v.policy.trace && !v.policy.mask) {
    return `🙈 전파의 ${Math.round(pre * 100)}%가 증상이 나타나기 전에 일어났어요. 증상을 보고 대응하면 늦습니다. 마스크나 검사, 접촉자 추적을 고려해 보세요.`;
  }
  if (v.waiting() > 0) return `⚠️ 중증 환자(${v.count(I2)}명)가 병상(${v.bedCap()}개)보다 많아서 입원하지 못한 환자가 ${v.waiting()}명 있어요. 감염을 늦춰서 환자를 줄이거나, 🛏 병상 증설 카드로 병상을 늘려야 해요.`;
  return '수치를 보면서 정책을 켜고 끄세요. 효과가 나타나기까지는 며칠이 걸립니다.';
}

function showBriefing(v) {
  if (v.budgetLimit === null) return;
  const h = v.history, a = h[h.length - 1], b = h[h.length - 2];
  const nh = v.newHistory, nw = nh.length ? nh[nh.length - 1] : 0, nwPrev = nh[nh.length - 2];
  const sick = a.i1 + a.i2, sickPrev = b ? b.i1 + b.i2 : undefined;
  const r0 = v.measuredR(), pre = v.preShare();
  const items = [
    ['🆕 신규 감염', nw + '명', arrow(nw, nwPrev)],
    ['🤒 증상 환자', sick + '명', arrow(sick, sickPrev)],
    ['🛏 입원 환자 / 병상', `${v.bedsUsed()} / ${v.bedCap()}`, arrow(a.bed, b && b.bed)],
    ['💀 사망', a.d + '명', arrow(a.d, b && b.d)],
    ['🔁 실제 R0', r0 === null ? '-' : r0.toFixed(1), ''],
    ['🙈 증상 전 전파', pre === null ? '-' : Math.round(pre * 100) + '%', ''],
  ];
  const sev = v.count(I2), used = v.bedsUsed(), cap = v.bedCap(), wait = v.waiting();
  $('brief-hospital').innerHTML = `<div class="bh-title">🏥 병원 <small>중증 환자는 병상(침대)이 있어야 살 가능성이 높아요</small></div>
    <div class="bh-row"><div class="bedrow">${Array.from({ length: cap }, (_, k) => `<i class="${k < used ? 'full' : ''}">${k < used ? '🤒' : ''}</i>`).join('')}</div><b>${used} / ${cap}</b></div>
    <p class="bh-note ${wait ? 'warn' : ''}">${wait
      ? `🆘 병상보다 중증 환자가 많아서 <b>${wait}명</b>이 입원하지 못하고 집에서 기다리고 있어요! (사망 위험이 커져요)`
      : sev ? `중증 환자 ${sev}명이 모두 입원했어요.` : '지금은 중증 환자가 없어요.'}</p>
    <p class="bh-days">📅 중증 환자가 병상보다 많았던 날: <b>${v.bedShortDays}일</b> <small>(${currentScenario().bedLimit}일 이하면 ★)</small></p>`;
  const sel = v.predictNext, L = v.predictLast, st = v.predictStats; // nw(오늘 신규 감염)는 위에서 이미 구했다
  const PIC = { up: '▲ 늘어요', same: '▬ 비슷해요', down: '▼ 줄어요' };
  $('brief-predict').innerHTML = `<div class="bp-title">🔮 내일 신규 감염은 오늘(${nw}명)보다? <small>(선택 · 예상하고 "다음 날로"를 누르면 맞았는지 알려 줘요)</small></div>
    <div class="bp-btns">${['up', 'same', 'down'].map(k => `<button data-k="${k}" class="${sel === k ? 'on' : ''}">${PIC[k]}</button>`).join('')}</div>
    ${L ? `<p class="bp-last">${L.right ? '✅ 적중!' : '❌ 빗나갔어요.'} 예상 ${PIC[L.guess]} → 실제 신규 ${L.nw}명 (전날 ${L.prev}명)</p>` : ''}
    ${st.total ? `<p class="bp-tally">🎯 예상 적중 ${st.right} / ${st.total}</p>` : ''}`;
  $('brief-day').textContent = `${v.day}일째`;
  $('brief-goals').innerHTML = '<b>🎯 목표</b> ' + currentScenario().goals
    .map(g => goalChip(g, v)).join('');
  $('brief-grid').innerHTML = items
    .map(([k, val, ar]) => `<div class="bitem"><span>${k}</span><b>${val} ${ar}</b></div>`).join('');
  const left = v.budget();
  gauge('g-budget', '💰 예산', left, v.budgetLimit, `${left} / ${v.budgetLimit}`, left < v.budgetLimit * 0.2);
  gauge('g-comp', `🤝 순응도 (정책 효과 ${Math.round(v.strength() * 100)}%)`, v.compliance, 100,
    Math.round(v.compliance) + ' / 100', v.compliance < 40);
  $('brief-note').textContent = briefingNote(v);
  updateDock(v);
}

// 내일 신규 감염 예상 버튼: 다시 누르면 취소
$('brief-predict').onclick = ev => {
  const k = ev.target && ev.target.dataset && ev.target.dataset.k;
  if (!k) return;
  village.predictNext = village.predictNext === k ? null : k;
  showBriefing(village);
};

// 하루가 지난 뒤: 내가 한 예상이 맞았는지 확인한다 (신규 감염이 2명 넘게 늘면 '늘어요', 2명 넘게 줄면 '줄어요', 그 사이는 '비슷해요')
function resolveDailyPrediction(v) {
  if (!v.predictNext) return;
  const nh = v.newHistory, t = nh[nh.length - 1] ?? 0, p = nh[nh.length - 2] ?? 0;
  const truth = t > p + 1 ? 'up' : t < p - 1 ? 'down' : 'same', right = truth === v.predictNext;
  v.predictStats.total++;
  if (right) v.predictStats.right++;
  sfx(right ? 'good' : 'oops');
  v.predictLast = { guess: v.predictNext, truth, nw: t, prev: p, right };
  v.predictNext = null;
}
