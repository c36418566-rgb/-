// 게임 진행: 단계 정의와 실행 루프
const village = new Village();
let timer = null;
let fast = false; // 빠르게 보기
let current = 0;

const stages = [
  {
    title: '1단계. 전파, 잠복기, 의료 부담',
    mission: '마을 사람 한 명을 눌러 첫 환자를 만드세요. ▶를 누르면 감염자가 🟧 잠재기(전파 불가) → 🟪 증상 전 전파 시기 → 🟥 경증 또는 중증 → 🟦 회복(또는 💀 사망) 순서로 바뀝니다. 중증 환자는 🏥 병원 병상에 입원하는데, 병상이 모자라면 집에서 앓다가 사망 위험이 커집니다. 슬라이더를 바꿔 R0와 병상 부담이 어떻게 달라지는지 살펴보세요.',
    controls: [
      { key: 'p', label: '전파 확률 (한 번 만날 때)', min: 0.05, max: 0.6, step: 0.05, fmt: x => Math.round(x * 100) + '%' },
      { key: 'contacts', label: '하루 접촉 수', min: 1, max: 8, step: 1, fmt: x => x + '명' },
      { key: 'e1', label: 'E1 잠재기 (전파 불가)', min: 1, max: 6, step: 1, fmt: x => x + '일' },
      { key: 'e2', label: 'E2 증상 전 전파 기간', min: 0, max: 6, step: 1, fmt: x => x + '일' },
      { key: 'ill', label: '증상 기간 (경증)', min: 2, max: 10, step: 1, fmt: x => x + '일' },
      { key: 'sympContact', label: '증상 후 접촉 비율', min: 0, max: 1, step: 0.1, fmt: x => Math.round(x * 100) + '%' },
      { key: 'severe', label: '중증 비율', min: 0, max: 0.6, step: 0.05, fmt: x => Math.round(x * 100) + '%' },
      { key: 'beds', label: '병상 수', min: 0, max: 30, step: 1, fmt: x => x + '개' },
      { key: 'deathBed', label: '사망률 (입원 중증)', min: 0, max: 0.5, step: 0.05, fmt: x => Math.round(x * 100) + '%' },
      { key: 'deathNoBed', label: '사망률 (병상 없는 중증)', min: 0, max: 0.9, step: 0.05, fmt: x => Math.round(x * 100) + '%' },
    ],
    hint: '이론 R0 = 전파 확률 × 접촉 수 × (E2 기간 + 증상 기간 × 증상 후 접촉 비율). E1 기간에는 전파가 없어 계산에서 빠집니다. 증상 전 전파 비율을 높여 보세요. 실제 R0는 같은 이웃을 반복해서 만나고 이미 감염된 이웃이 많아 이론값보다 낮게 나옵니다.',
    explain: `<h3>배운 것</h3>
      <p><b>R0</b>는 면역이 없는 마을에서 환자 1명이 평균 몇 명에게 병을 옮기는지입니다. 1보다 크면 퍼지고, 1보다 작으면 사라집니다.</p>
      <p><b>잠복기</b>는 감염 뒤 증상이 나타나기까지의 시간이고, 그중 <b>E1(잠재기)</b>은 전파가 없고 <b>E2(증상 전 전파 시기)</b>는 증상이 없는데도 전파가 가능합니다.
      증상이 나타난 사람은 쉬거나 격리돼 접촉이 줄어들기 때문에, E2 기간이 길수록 눈에 띄지 않는 전파가 많아집니다.</p>
      <p>증상이 나타나면 대부분은 <b>경증</b>이라 집에서 회복하지만, 일부는 <b>중증</b>이 되어 병상이 필요합니다.
      환자가 한꺼번에 몰려 <b>병상 용량</b>을 넘으면 치료받지 못하는 중증 환자가 생기고 사망자가 늘어납니다.
      그래서 방역의 목표는 환자 수를 줄이는 것뿐 아니라, 환자가 몰리는 시점(정점)을 낮추는 것이기도 합니다.</p>`,
    quiz: {
      q: '증상이 나타난 사람만 격리해도 병이 잘 안 잡히는 이유로 가장 알맞은 것은?',
      options: ['감염되면 증상이 나타날 때까지 전파가 전혀 없어서', '증상이 나타나기 전(E2)에 이미 많이 전파돼서', '증상이 있으면 전파가 늘어서'],
      answer: 1,
      why: 'E2에는 증상이 없는데도 전파가 되므로, 증상 후 격리만으로는 이미 일어난 전파를 막을 수 없습니다.',
    },
  },
];

function loadStage(n) {
  const st = stages[n];
  stop();
  village.reset();
  resetEvents();
  restoreLabParams();
  $('stage-title').textContent = st.title;
  $('mission').textContent = st.mission;
  $('hint').textContent = st.hint;
  buildControls(village, st.controls);
  applyScenarioParams();
  buildLegend();
  buildPolicyCards(village, refresh);
  hideResult();
  setupMode(); // 역할에 따라 화면과 규칙을 바꾼다
  mapReset(village);
  $('info').textContent = '';
  if (isEpiMode()) { // 확진된 첫 환자를 선택해 두고 시작한다
    map.selected = village.indexCase;
    $('info').textContent = personInfo(village, village.indexCase);
  }
  refresh();
}

function refresh() {
  showMissionBar(village);
  checkGoalProgress(village);
  showFlow(village);
  showEpiPanel(village);
  showCitizenPanel(village);
  showMedicPanel(village);
  markPolicyCards(village);
  showBriefing(village);
  drawChart(village);
  showStats(village);
}

// 하루가 지난 뒤 역할별로 해야 할 일
function modeAfterDay(v) {
  if (isEpiMode()) epiAfterTick(v);
  if (isPolicyMode()) resolveDailyPrediction(v);
  if (isCitizenMode()) citizenAfterDay(v);
  if (isMedicMode()) medicAfterDay(v);
}

function tick() {
  if (village.resultShown) return; // 결과가 나온 뒤에는 더 진행하지 않는다
  mapNotifyTick(village.step());
  sfx('tick');
  const dead = village.count(D); // 새 사망자가 생기면 소리와 붉은 번쩍임
  if (dead > village.lastDead) { sfx('death'); flash('rgba(220,40,40,.45)'); }
  village.lastDead = dead;
  modeAfterDay(village);
  refresh();
  storyEvent('tick');
  if (village.isOver()) return finish();
  if (isEpiMode() && !story.active && village.noPosDays >= CONTROL_DAYS) return epiControlNow(); // 유행 통제 클리어
  if (timeUp()) return finish();                                    // 정해진 날수를 모두 채웠다
  const inc = isPolicyMode() && !story.active ? incidentDue(village) : null;
  if (inc) return showIncident(inc);                                // 사건 카드가 먼저 (개념 이벤트는 다음 날)
  const rq = story.active ? null : midQuizDue(village); // 꼭 풀어야 하는 중간 퀴즈
  if (rq) return showRequiredQuiz(rq);
  const ev = pendingEvent(village); // 개념 이벤트
  if (ev) showDiscovery(ev, village);
}

function start() {
  if (timer) return stop();
  if (village.active() === 0) {
    $('hint').textContent = '먼저 마을 사람 한 명을 눌러 첫 환자를 만드세요!';
    return;
  }
  map.interval = fast ? 350 : 1000;
  map.running = true;
  map.lastTick = performance.now();
  timer = setInterval(tick, map.interval);
  storyEvent('start');
  $('btn-start').textContent = '⏸ 멈춤';
}

function stop() {
  clearInterval(timer);
  timer = null;
  map.running = false;
  $('btn-start').textContent = '▶ 시작';
}

function finish() {
  if (activeMode()) return finishScenario();
  stop();
  const st = stages[current];
  const r0 = village.measuredR();
  const total = village.count(R);
  const dead = village.count(D), p = village.params;
  const bedMsg = village.bedShortDays > 0
    ? `병상이 모자라 입원하지 못한 중증 환자가 있던 날이 <b>${village.bedShortDays}일</b>이었습니다.`
    : '병상이 모자란 날은 없었습니다.';
  const head = `<h3>끝났습니다!</h3><p>${village.day}일 동안 ${total + dead}명이 병을 앓았고, 이 중 💀 <b>${dead}명</b>이 사망했습니다.
    실제 R0는 ${r0 === null ? '-' : r0.toFixed(1)}이었습니다. 중증 환자는 가장 많을 때 ${village.peakSevere}명, 병상은 ${village.bedCap()}개였습니다. ${bedMsg}</p>`;
  showResult(head + st.explain, st.quiz, box => {
    const p = document.createElement('p');
    p.textContent = '🎉 1단계 클리어! 다음 단계(전파 경로, 거리두기, 백신)는 준비 중입니다.';
    box.appendChild(p);
  });
}

$('village').addEventListener('click', ev => {
  const i = personAt(ev, village);
  map.selected = i;
  $('info').textContent = i < 0 ? '' : personInfo(village, i);
  showEpiPanel(village);
  if (i >= 0) storyEvent('select');
  if (i >= 0 && storyAllowsInfect() && village.day === 0 && village.active() === 0 && village.infect(i)) {
    refresh();
    storyEvent('infect');
    $('hint').textContent = '좋아요! 이제 ▶ 시작을 누르세요.';
    $('info').textContent = personInfo(village, i);
  }
});

$('btn-speed').onclick = () => {
  fast = !fast;
  $('btn-speed').textContent = fast ? '🐢 천천히' : '⚡ 빠르게';
  if (timer) { stop(); start(); }
};

$('btn-start').onclick = start;
$('btn-step').onclick = () => {
  if (village.active() === 0 && village.day === 0) return start();
  if (!village.isOver()) tick();
};
$('btn-reset').onclick = () => loadStage(current);
$('btn-tutorial').onclick = startTutorial;
// 지금 설정을 그대로 두고 끝까지 진행한다. 개념 이벤트가 나오면 거기서 멈춘다
function skipToEnd() {
  if (village.resultShown) return;
  if (typeof confirm === 'function' && !confirm('남은 날을 모두 자동으로 진행할까요? 이후에는 선택을 바꿀 수 없어요.')) return;
  while (!village.isOver() && !timeUp() && village.day < 200) {
    village.step();
    modeAfterDay(village);
    const inc = isPolicyMode() ? incidentDue(village) : null;
    if (inc) { refresh(); return showIncident(inc); }
    const ev = pendingEvent(village);
    if (ev) markConcept(ev.concept, 'seen'); // 끝까지 보기 중에는 알림 없이 도감에만 기록한다
    if (isEpiMode() && village.noPosDays >= CONTROL_DAYS) return epiControlNow();
  }
  refresh();
  finish();
}
$('btn-skip').onclick = () => skipToEnd();
updateCodexButton();
buildFlow();
showFlow(village);

loadStage(current);
mapLoop(village);
// 역할 선택 화면을 먼저 준비하고, 처음 온 사람에게는 그 위에 시작 화면(게임 방법)을 보여 준다
showRoleSelect();
showStart(true); // 접속할 때마다 표지부터 보여 준다
