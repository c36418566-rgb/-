// 의료진 모드의 규칙 (화면과 상관없는 부분): 병상이 모자란 병원에서 누구를 먼저 입원시킬지 정한다.
// 중증 환자는 매일 사망 위험이 쌓이는데, 병상에 있으면 위험이 훨씬 작다. 노인은 위험이 2배다.
// 입원한 환자를 퇴원시켜 병상을 다른 환자에게 돌려줄 수도 있다.

const BED_PRICE = 8;   // 병상 1개를 늘리는 데 드는 예산
const MED_BUDGET = 40; // 시작 예산

// 판 시작: 이미 중증이 된 환자 3명(노인 1명 포함)과, 앞으로 병을 퍼뜨릴 증상 전 감염자 3명
function medicSeed(v) {
  v.manualAdmit = true;
  v.budgetLimit = MED_BUDGET;
  const shuffle = a => a.slice().sort(() => Math.random() - 0.5);
  const elders = shuffle(v.home.map((_, i) => i).filter(i => v.role[i] === 'elder'));
  const adults = shuffle(v.work);
  const sev = [elders[0], adults.find(j => v.home[j] !== v.home[elders[0]]), adults.find(j => v.home[j] !== v.home[elders[0]] && v.home[j] !== v.home[adults[0]] && j !== adults[0])];
  const set = new Set(sev);
  sev.forEach((j, k) => { v.state[j] = I2; v.timer[j] = k === 0 ? 1 : 3; }); // 노인은 이제 막, 나머지는 며칠 지난 중증
  shuffle(v.work).filter(j => !set.has(j)).slice(0, 3).forEach(j => { v.state[j] = E2; v.timer[j] = 0; });
}

// 병상 하나 늘리기 (예산이 있을 때만)
function medicBuyBed(v) {
  if (v.budget() < BED_PRICE) return false;
  v.params.beds++;
  v.cost += BED_PRICE;
  return true;
}

// 입원했거나 입원을 기다리는 중증 환자. 고비까지 남은 일수가 적을수록 급하다
function medicPatients(v) {
  const out = [];
  for (let i = 0; i < v.size; i++) {
    if (v.state[i] !== I2) continue;
    out.push({ i, inBed: v.inBed[i], elder: v.role[i] === 'elder', left: v.params.ill + SEVERE_EXTRA_DAYS - v.timer[i] });
  }
  return out;
}

// 퇴원: 병상을 비워서 다른 환자에게 돌려준다 (환자는 집에서 계속 앓는다)
function medicRelease(v, i) {
  if (!(v.state[i] === I2 && v.inBed[i])) return false;
  v.inBed[i] = false;
  return true;
}

function elderDeaths(v) {
  let n = 0;
  for (let i = 0; i < v.size; i++) if (v.state[i] === D && v.role[i] === 'elder') n++;
  return n;
}

function medicAfterDay(v) {
  v.medicPeak = Math.max(v.medicPeak || 0, medicPatients(v).length);
}

// ---- 화면 ----

function setupMedicMode() {
  const sc = currentScenario();
  medicSeed(village);
  $('stage-title').textContent = sc.title;
  $('mission').textContent = `${currentRole.icon} ${currentRole.name}: 🆘 표시가 붙은 중증 환자를 🛏 입원시켜요. 병상은 모자라니 위험이 큰 환자(노인)를 먼저 챙기고, 예산으로 병상을 늘릴 수도 있어요.`;
  $('hint').textContent = '병원이 환자로 차고 있어요. 병상이 없으면 중증 환자는 매일 사망 위험이 쌓여요.';
}

// 병상이 없을 때 하루 사망 위험(%)
const dayRisk = (v, elder) => Math.round(v.params.dayRiskNoBed * (elder ? v.params.elderMult : 1) * 100);

function medicNote(v) {
  const ps = medicPatients(v), waiting = ps.filter(p => !p.inBed), free = v.bedCap() - v.bedsUsed();
  if (!ps.length) return '지금은 중증 환자가 없어요. 다음 날로 넘어가요.';
  if (!waiting.length) return '모든 중증 환자가 입원했어요. 다음 날로 넘어가요.';
  if (free > 0) return `빈 병상이 ${free}개 있어요! 기다리는 환자를 입원시켜요. 노인이 더 위험해요.`;
  if (waiting.some(p => p.elder)) return `🧓 병상을 기다리는 노인이 있어요. 병상이 없으면 하루 ${dayRisk(v, true)}%씩 위험이 쌓여요. 병상 안의 환자와 바꾸거나 병상을 늘려 보세요.`;
  if (v.budget() >= BED_PRICE) return '병상이 모자라요. 예산으로 🛏 병상을 늘릴 수 있어요.';
  return '병상도 예산도 없어요. 퇴원과 입원으로 병상을 알맞게 돌려 써요.';
}

function medicMessage(text) {
  $('med-msg').textContent = text;
  refresh();
  const ev = pendingEvent(village);
  if (ev) showDiscovery(ev, village);
}

function showMedicPanel(v) {
  if (!isMedicMode()) return;
  const used = v.bedsUsed(), cap = v.bedCap();
  $('med-day').textContent = `${v.day}일째`;
  $('med-beds').innerHTML = `<b>🛏 병상 ${used} / ${cap}</b><div class="bedrow">` +
    Array.from({ length: cap }, (_, k) => `<i class="${k < used ? 'full' : ''}">${k < used ? '🧑‍⚕️' : ''}</i>`).join('') + '</div>' +
    `<span>💰 예산 ${v.budget()} / ${MED_BUDGET}</span>`;
  $('med-days').innerHTML = `📅 중증 환자가 병상보다 많았던 날: <b>${v.bedShortDays}일</b> <small>(${currentScenario().bedLimit}일 이하면 ★ · 병상을 늘리면 줄어요)</small>`;
  $('btn-med-buy').textContent = `🛏 병상 +1 (예산 ${BED_PRICE})`;
  $('btn-med-buy').disabled = v.budget() < BED_PRICE;
  const ps = medicPatients(v).sort((a, b) => (a.inBed - b.inBed) || (b.elder - a.elder) || (a.left - b.left));
  const list = $('med-list');
  list.innerHTML = '';
  for (const p of ps) {
    const row = document.createElement('div');
    row.className = `pat ${p.inBed ? 'bed' : 'wait'}${p.elder ? ' elder' : ''}`;
    const risk = p.inBed ? `하루 ${Math.round(v.params.dayRiskBed * (p.elder ? v.params.elderMult : 1) * 100)}%` : `하루 ${dayRisk(v, p.elder)}%`;
    row.innerHTML = `<b>${p.elder ? '🧓 노인' : ROLE_NAMES[v.role[p.i]]}</b> · ${v.home[p.i] + 1}번 집
      <small>중증 ${v.timer[p.i]}일째 · ${p.inBed ? '🛏 입원 중' : '🆘 병상 대기'} · 사망 위험 ${risk}</small>`;
    const btn = document.createElement('button');
    btn.textContent = p.inBed ? '↩ 퇴원' : '🛏 입원';
    btn.className = p.inBed ? 'ghost' : '';
    btn.onclick = () => medicAct(p.i, p.inBed);
    row.appendChild(btn);
    list.appendChild(row);
  }
  $('med-list-box').hidden = ps.length === 0;
  $('med-goals').innerHTML = '<b>🎯 목표</b>' + currentScenario().goals
    .map(g => goalChip(g, v)).join('');
  $('med-note').textContent = medicNote(v);
}

function medicAct(i, inBed) {
  const v = village;
  if (inBed) { medicRelease(v, i); sfx('off'); medicMessage('↩ 퇴원시켰어요. 병상이 비었어요. 퇴원한 환자는 집에서 위험이 커져요.'); return; }
  if (!v.admit(i)) return medicMessage('빈 병상이 없어요. 병상 안의 환자를 퇴원시키거나 병상을 늘려요.');
  medicMessage(`🛏 ${v.role[i] === 'elder' ? '노인' : ROLE_NAMES[v.role[i]]} 환자를 입원시켰어요.`);
  sfx('good');
  storyEvent('admit');
}

$('btn-med-buy').onclick = () => {
  if (!medicBuyBed(village)) return medicMessage('예산이 모자라요.');
  medicMessage(`🛏 병상을 1개 늘렸어요. (예산 ${village.budget()} 남음)`);
  sfx('coin');
  storyEvent('buy');
};
$('btn-med-next').onclick = () => { if (!village.isOver()) tick(); };
$('btn-med-skip').onclick = () => skipToEnd();
