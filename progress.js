// 진행 상황: 추천 순서대로 한 단계씩 열린다.
// 별 3개를 받으면 다음 단계가 열리고, 같은 단계를 3번 도전했는데도 별 3개가 안 나오면 별 2개 이상일 때 "★★로 통과"할 수 있다.
const TITLES = { epi: '🔍 꼬마 역학조사관', citizen: '🏠 우리 동네 방역 지킴이', medic: '🩺 병원의 수호자', policy: '🏛️ 방역 마스터' };
const PASS_TRIES = 3;

const bestOf = r => { const v = localStorage.getItem('best.' + r.scenario); return v === null || v === undefined ? -1 : Number(v); };
const triesOf = r => Number(localStorage.getItem('tries.' + r.scenario) || 0);
// 통과 상태: 3(★★★로 통과), 2(★★로 통과), 0(아직)
const passOf = r => Number(localStorage.getItem('pass.' + r.scenario) || 0) || (bestOf(r) === 3 ? 3 : 0);

// 주소 끝에 ?unlock=all 을 붙이면 모든 단계가 열린다 (선생님이나 개발자가 확인할 때)
const unlockAll = () => typeof location !== 'undefined' && /[?&]unlock=all/.test(location.search || '');

function isUnlocked(r) {
  const k = ROLES.indexOf(r);
  return unlockAll() || ROLES.slice(0, k).every(p => passOf(p) >= 2); // 앞의 모든 단계를 통과해야 열린다
}
const nextRole = r => ROLES[ROLES.indexOf(r) + 1] || null;
const allPassed = () => unlockAll() || ROLES.every(r => passOf(r) >= 2);
const totalStars = () => ROLES.reduce((n, r) => n + Math.max(0, bestOf(r)), 0);
const canPassWithTwo = r => passOf(r) < 2 && triesOf(r) >= PASS_TRIES && bestOf(r) >= 2;

// 판이 끝났을 때 기록한다: 별 3개면 통과, 아니면 도전 횟수를 센다.
// gated=true(아직 안 푼 필수 퀴즈가 있음)이면 별 3개여도 통과는 퀴즈를 모두 푼 뒤(completePass)에 인정한다
function recordResult(r, stars, gated = false) {
  const eff = gated && stars === 3 ? 2 : stars;
  localStorage.setItem('best.' + r.scenario, String(Math.max(eff, bestOf(r), 0)));
  if (stars === 3) { if (!gated) localStorage.setItem('pass.' + r.scenario, '3'); }
  else localStorage.setItem('tries.' + r.scenario, String(triesOf(r) + 1));
}
function completePass(r) {
  localStorage.setItem('best.' + r.scenario, '3');
  localStorage.setItem('pass.' + r.scenario, '3');
}

function passWithTwo(r) {
  localStorage.setItem('pass.' + r.scenario, '2');
}

// 네 단계를 모두 깬 사람에게 주는 수료증
function showCertificate() {
  $('cert-name').value = localStorage.getItem('playerName') || '';
  $('cert-list').innerHTML = ROLES.map(r => {
    const b = Math.max(0, bestOf(r));
    return `<li>${TITLES[r.key]} <span class="cs">${'★'.repeat(b)}${'☆'.repeat(3 - b)}</span></li>`;
  }).join('');
  $('cert-total').textContent = `모은 별 ${totalStars()} / ${ROLES.length * 3}`;
  $('cert-date').textContent = new Date().toLocaleDateString('ko-KR');
  $('certificate').hidden = false;
  confetti(200);
  sfx('win');
}

$('cert-name').oninput = () => localStorage.setItem('playerName', $('cert-name').value);
$('cert-print').onclick = () => { if (typeof window !== 'undefined') window.print(); };
$('cert-close').onclick = () => { $('certificate').hidden = true; };

// 별·튜토리얼·도감 기록을 모두 지우고 처음 상태로 (소리 설정과 수료증 이름은 남긴다). 실수로 누르지 않게 두 번 눌러야 한다
function resetProgress() {
  Object.keys(localStorage).filter(k => /^(best|tries|pass|tut|quiz)\./.test(k) || ['tutorialDone', 'startSeen', CONCEPT_KEY].includes(k))
    .forEach(k => localStorage.removeItem(k));
}
let resetTimer = null;
$('btn-reset-all').onclick = () => {
  const b = $('btn-reset-all');
  if (!b.dataset.sure) {
    b.dataset.sure = '1';
    b.textContent = '⚠️ 정말 지울까요? 한 번 더 누르면 지워져요';
    resetTimer = setTimeout(() => { delete b.dataset.sure; b.textContent = '🗑 기록 지우고 처음부터'; }, 4000);
    return;
  }
  clearTimeout(resetTimer);
  delete b.dataset.sure;
  b.textContent = '🗑 기록 지우고 처음부터';
  resetProgress();
  sfx('off');
  showRoleSelect();
  showToast('기록을 지웠어요. 처음부터 시작해요!');
};
