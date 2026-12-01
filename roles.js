// 역할 선택: 학습 순서대로 늘어놓은 역할 카드. 역할마다 가르치는 학습 목표가 다르다
const ROLES = [
  {
    key: 'epi', icon: '🔬', name: '역학조사관', step: 1, goal: '구조', ready: true, scenario: 'cough',
    job: '검사와 접촉자 추적으로 눈에 보이지 않는 감염자를 찾아내 번지는 길을 끊습니다.',
    controls: '검사 키트로 사람 검사, 접촉자 추적, 격리, 감염 경로 보기',
    learn: '구획 모형, 잠복기와 증상 전 전파, 숨은 감염자, 접촉자 추적, 양성률',
    intro: '자네는 역학조사관이야. 환자가 어디서 누구를 만났는지 따라가 병이 번지는 길을 찾아내는 일이지. 증상이 없는 사람도 찾아내야 한다는 걸 잊지 말게!',
  },
  {
    key: 'citizen', icon: '🧑', name: '시민', step: 2, goal: '전파 요소', ready: true, scenario: 'family',
    job: '우리 가족 한 집을 지키며, 내 선택이 병의 전파를 어떻게 바꾸는지 체험합니다.',
    controls: '마스크, 외출, 증상 시 집에 머물기, 백신 접종',
    learn: '접촉 수, 전파 확률, 전파 기간, 재생산수(R)',
    intro: '자네는 이 마을 주민일세. 병을 막는 건 거창한 일만이 아니라네. 나와 가족, 이웃 한 사람 한 사람이 어떻게 행동하느냐가 마을 전체를 좌우하지. 우리 집부터 지켜 보세!',
  },
  {
    key: 'medic', icon: '🩺', name: '의료진', step: 3, goal: '의료 용량', ready: true, scenario: 'beds',
    job: '병상과 의료 자원을 나눠 중증 환자를 살립니다.',
    controls: '병상 배분, 중증 환자 우선 입원, 병상 증설',
    learn: '병상 용량, 중증, 치명률, 정점 낮추기',
    intro: '자네는 병원을 지키는 의료진이야. 환자가 한꺼번에 몰리면 병상이 모자라 살릴 수 있는 사람도 놓치게 된다네. 병상을 아껴 쓰고, 정점을 넘기는 게 자네의 일일세!',
  },
  {
    key: 'policy', icon: '🏛️', name: '정책관리자', step: 4, goal: '평탄화·종합', ready: true, scenario: 'flu',
    job: '정책 카드와 예산을 조정해 마을 전체의 유행을 평탄하게 만듭니다.',
    controls: '마스크 의무, 휴교, 재택근무, 접촉자 추적, 검사 확대, 백신, 병상 증설과 예산',
    learn: 'R0 낮추기, 정책의 효과와 비용, 순응도, 집단면역',
    intro: '자네는 마을 정책을 정하는 사람이야. 정책마다 효과가 있지만 사회적 비용도 든다네. 효과와 비용 사이에서 균형을 잡아 마을을 지켜 주게!',
  },
];

let currentRole = null; // 고른 역할 (null이면 연구소 모드)
function isMedicMode() { return !!currentRole && currentRole.ready && currentRole.key === 'medic'; }

// 시나리오가 있는 역할의 키 (아직 준비 중이면 null)
function activeMode() {
  return currentRole && currentRole.ready ? currentRole.key : null;
}

const starText = (n, total = 3) => '★'.repeat(n) + '☆'.repeat(total - n);

// 이 역할의 시나리오에서 받은 최고 별 개수 (한 번도 안 했으면 -1)
function bestStars(r) {
  return bestOf(r);
}

function showRoleSelect() {
  currentRole = null;
  loadStage(current); // 마을을 처음 상태로 (역할 없는 기본 화면)
  $('role-bar').hidden = true;
  const turn = ROLES.find(r => isUnlocked(r) && passOf(r) < 2); // 지금 할 차례인 단계
  $('role-path').innerHTML = ROLES.map(r => {
    const b = bestOf(r), st = passOf(r) >= 2 ? 'done' : isUnlocked(r) ? 'open' : 'lock';
    return `<span class="pstep ${st}">${st === 'lock' ? '🔒' : st === 'done' ? '✅' : '▶'} ${r.step}. ${r.icon} ${r.goal} ${b >= 0 ? starText(b) : ''}</span>`;
  }).join('<span class="parrow">→</span>');
  const box = $('role-cards');
  box.innerHTML = '';
  for (const r of ROLES) {
    const b = bestOf(r), open = isUnlocked(r), done = passOf(r) >= 2, mine = r === turn;
    const prev = ROLES[ROLES.indexOf(r) - 1];
    const card = document.createElement('button');
    card.className = 'role-card' + (open ? '' : ' locked') + (mine ? ' recommend' : '') + (done ? ' done' : '');
    const tag = `${r.step}단계 · ${r.goal}${!open ? ' · 🔒 잠김' : mine ? ' <span class="reco">· 👍 지금 할 차례!</span>' : done ? ' · ✅ 통과' : ''}`;
    card.innerHTML = open
      ? `<span class="tag">${tag}</span><b>${r.name}</b><p>${r.job}</p>
         <small>🎮 조작: ${r.controls}</small><small>💡 배우는 개념: ${r.learn}</small>
         ${b >= 0 ? `<small class="best">내 기록: ${starText(b)}${done ? ` · 칭호 ${TITLES[r.key]}` : ''}</small>` : ''}`
      : `<span class="tag">${tag}</span><b>${r.name}</b><p>${r.job}</p>
         <small class="lockmsg">🔒 앞 단계(${prev.icon} ${prev.name})에서 ★★★를 받으면 열려요.</small>`;
    card.prepend(portraitCanvas(r.key, 'normal', 96));
    card.onclick = () => {
      if (open) return pickRole(r.key);
      sfx('oops'); // 잠긴 단계: 살짝 흔들린다
      card.classList.add('shake');
      setTimeout(() => card.classList.remove('shake'), 500);
    };
    box.appendChild(card);
  }
  const all = allPassed();
  $('btn-lab').disabled = !all;
  $('btn-lab').textContent = all ? '🧪 연구소: 자유롭게 실험하기 (네 단계를 모두 깬 보상!)' : '🔒 연구소 (네 단계를 모두 깨면 열려요)';
  $('btn-cert').hidden = !all;
  $('roles').hidden = false;
}

// key가 null이면 역할 없이 자유 실험(연구소)
function pickRole(key) {
  $('roles').hidden = true;
  const r = ROLES.find(x => x.key === key);
  currentRole = r || null;
  loadStage(current); // 역할에 맞게 마을을 다시 준비한다
  $('role-bar').hidden = false;
  $('role-name').textContent = r ? `${r.icon} ${r.name}` : '🧪 연구소 (자유 실험)';
  if (!r) {
    $('hint').textContent = '자유롭게 실험해 보세요. 역할 바꾸기로 언제든 역할을 고를 수 있어요.';
    return;
  }
  if (!r.ready) {
    $('mission').textContent = `${r.icon} ${r.name}: ${r.job}`;
    $('hint').textContent = '이 역할의 시나리오는 아직 준비 중이에요. 지금은 모든 조작을 써 볼 수 있는 연구소 화면으로 들어왔어요.';
  }
  const hasScenario = !!activeMode();
  if (hasScenario && !roleTutorialDone(r.key) && startRoleTutorial(r.key, true)) return; // 처음이면 튜토리얼부터
  startStory(hasScenario ? currentScenario().intro.slice(0, 1) : [{ say: r.intro }], () => { if (hasScenario) showMissionCard(); });
}

$('btn-role').onclick = showRoleSelect;
$('btn-lab').onclick = () => pickRole(null);
$('btn-cert').onclick = () => showCertificate();
