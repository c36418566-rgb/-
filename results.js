// 시나리오 결과: 별점, 목표 달성 여부, 선택 분석, 퀴즈
function policyLabel(key) {
  const p = POLICIES.find(x => x.key === key);
  return `${p.icon} ${p.name}`;
}

// 플레이어의 선택이 어떤 결과로 이어졌는지 돌아보는 문장들
function analyzeRun(v) {
  const out = [];
  if (!v.isOver()) out.push(`🗓 ${v.day}일 동안의 방어가 끝났어요. 유행은 아직 이어지고 있어서, 이 기간의 결과로 판단했어요.`);
  const used = Object.entries(v.policyDays);
  if (used.length === 0) out.push('끝까지 아무 정책도 쓰지 않았어요. 병이 저절로 잦아들 때까지 지켜본 셈이에요.');
  else out.push('쓴 정책: ' + used.map(([k, d]) => `${policyLabel(k)} ${d}일`).join(', '));
  if (v.firstPolicyDay !== null && v.firstPolicyDay > 7) {
    out.push(`첫 정책을 ${v.firstPolicyDay}일째에야 시작했어요. 증상이 나타나기 전에도 병이 퍼지기 때문에, 증상자를 보고 대응하면 이미 늦을 수 있어요.`);
  } else if (v.firstPolicyDay !== null) {
    out.push(`${v.firstPolicyDay}일째부터 일찍 대응해서 퍼지는 속도를 늦췄어요.`);
  }
  if (v.bankrupt) {
    out.push(`예산이 ${v.bankruptDay}일째에 바닥나 모든 정책이 멈췄어요. 비용이 큰 정책을 한꺼번에 오래 켜 두면 정작 필요할 때 쓸 수 없어요.`);
  }
  if (v.minCompliance < 50) {
    out.push(`순응도가 ${Math.round(v.minCompliance)}까지 떨어져 정책 효과가 ${Math.round((0.4 + 0.6 * v.minCompliance / 100) * 100)}%까지 줄었어요. 휴교나 재택처럼 불편한 정책을 오래 켜면 시민이 지쳐요.`);
  }
  if (v.bedShortDays > 0) {
    out.push(`중증 환자가 병상보다 많았던 날이 ${v.bedShortDays}일이었어요. 환자가 한꺼번에 몰리는 정점을 낮추거나 병상을 늘려야 해요.`);
  }
  if (v.count(D) > 0) {
    out.push(v.bedShortDays > 0
      ? `사망자 ${v.count(D)}명: 병상에 입원하지 못한 중증 환자의 사망 위험이 훨씬 높아서(40%, 입원 시 5%) 병상 부족이 사망으로 이어졌어요.`
      : `사망자가 ${v.count(D)}명 나왔어요. 환자 수를 줄이는 것이 가장 확실한 방법이에요.`);
  }
  if (v.predictStats.total) out.push(`🔮 신규 감염 예상: ${v.predictStats.total}번 중 ${v.predictStats.right}번 맞혔어요. 감염이 늘고 주는 흐름(R이 1보다 큰지 작은지)을 읽을수록 정책을 미리 쓸 수 있어요.`);
  if (v.incidentLog.length) out.push('사건 카드 선택: ' + v.incidentLog.map(x => `${x.title} → ${x.label}`).join(' / '));
  const infected = infectedTotal(v);
  if (infected >= v.size * 0.8) out.push(`마을 사람 ${v.size}명 중 ${infected}명이 감염됐어요. 대부분이 걸리고 나서야 유행이 끝났어요.`);
  else out.push(`마을 사람 ${v.size}명 중 ${infected}명이 감염됐어요.`);
  return out;
}

// 역할에 맞는 결과 분석
function analyzeFor(v) {
  const m = activeMode();
  return m === 'epi' ? analyzeEpi(v) : m === 'citizen' ? analyzeCitizen(v) : m === 'medic' ? analyzeMedic(v) : analyzeRun(v);
}

// 의료진 모드: 병상과 우선순위 선택을 돌아본다
function analyzeMedic(v) {
  const out = [], dead = v.count(D), ed = elderDeaths(v), bought = v.params.beds - 3;
  out.push(`사망자 ${dead}명 (노인 ${ed}명). 중증 환자는 한꺼번에 가장 많을 때 ${v.peakSevere}명이었고 병상은 ${v.bedCap()}개였어요.`);
  out.push(v.bedShortDays > 0 ? `중증 환자가 병상보다 많았던 날(병상이 모자란 날)이 ${v.bedShortDays}일이었어요. 병상을 늘리면 이런 날을 줄일 수 있어요.` : '중증 환자가 병상보다 많았던 날이 없었어요.');
  out.push(bought > 0 ? `병상을 ${bought}개 늘렸어요 (예산 ${v.budget()} 남음). 병상을 늘리는 것이 사망을 줄이는 가장 확실한 방법이었어요.` : '병상을 늘리지 않았어요. 병상을 늘리면 대기 환자가 줄어서 사망을 크게 줄일 수 있어요.');
  out.push(ed > 0 ? `노인 환자 ${ed}명이 목숨을 잃었어요. 노인은 병상이 없을 때 위험이 2배라서 병상을 먼저 주는 것이 좋아요 (트리아지).` : '노인 환자를 모두 지켰어요. 위험이 큰 환자를 먼저 챙기는 트리아지가 잘 됐어요.');
  return out;
}

function finishScenario() {
  if (village.resultShown) return; // 같은 판의 결과를 두 번 기록하지 않는다
  village.resultShown = true;
  stop();
  const sc = currentScenario(), v = village, role = currentRole;
  if (v.hideStates) epiReveal(); // 역학조사관 모드: 이제 진짜 상태를 모두 공개한다
  const met = sc.goals.map(g => g.met(v));
  const stars = met.filter(Boolean).length, total = sc.goals.length;
  const before = passOf(role);
  const need = pendingQuizzes(role.key), gated = need.length > 0; // 아직 안 푼 필수 퀴즈
  recordResult(role, stars, gated);
  const nxt = nextRole(role), opened = stars === total && before < 2 && !gated;
  const starHtml = Array.from({ length: total }, (_, k) =>
    `<span class="${k < stars ? 'on' : 'off'}" style="animation-delay:${k * 0.3}s">${k < stars ? '★' : '☆'}</span>`).join('');
  const goalList = sc.goals.map((g, k) => `<li>${met[k] ? '✅' : '❌'} ${g.icon} ${g.text}</li>`).join('');
  const missing = sc.goals.filter((g, k) => !met[k]).map(g => `${g.icon} ${g.text}`).join(', ');
  const status = stars === total && gated
    ? `<p class="pass">🎉 별 ${stars}개! 아래 📝 필수 퀴즈 ${need.length}개를 풀면 <b>${TITLES[role.key]}</b> 칭호와 다음 단계가 열려요.</p>`
    : stars === total
    ? `<p class="pass">🎉 별 ${stars}개! <b>${TITLES[role.key]}</b> 칭호를 받았어요.${opened && nxt ? ` 🔓 다음 단계 <b>${nxt.icon} ${nxt.name}</b>이(가) 열렸어요!` : ''}${opened && !nxt ? ' 🏅 네 단계를 모두 깼어요! 수료증과 🧪 연구소가 열렸어요.' : ''}</p>`
    : `<p class="notyet">별 3개를 모으면 다음 단계가 열려요. 이번에는 ★ ${stars}개예요. 아쉬운 목표: ${missing} <small>(도전 ${triesOf(role)}/${PASS_TRIES})</small></p>`
      + (canPassWithTwo(role) ? '<p class="notyet">3번 도전했어요! 이제 ★★로도 다음 단계로 갈 수 있어요.</p>' : '');
  const html = `<h3>${sc.title} 결과</h3>
    <p class="stars">${starHtml}</p>
    ${status}
    <ul class="goals">${goalList}</ul>
    <p>${v.day}일 동안 진행했어요. 최고 기록: ${starText(Math.max(0, bestOf(role)), total)}</p>
    <h4>🔎 선택을 돌아보기</h4>
    <ul>${analyzeFor(v).map(t => `<li>${t}</li>`).join('')}</ul>`;
  showResult(html, sc.quiz);
  const row = document.createElement('div'); // 퀴즈를 풀지 않아도 바로 다음으로 갈 수 있다
  row.className = 'buttons';
  const add = (label, cls, fn, gate) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.className = cls;
    b.onclick = fn;
    if (gate && gated) { b.disabled = true; b.dataset.gate = '1'; } // 필수 퀴즈를 모두 풀면 켜진다
    row.appendChild(b);
  };
  if (stars === total) {
    if (nxt) add(`▶ 다음 단계: ${nxt.icon} ${nxt.name}`, '', () => pickRole(nxt.key), true);
    else add('🏅 수료증 보기', '', () => showCertificate(), true);
  } else if (canPassWithTwo(role)) {
    add(`★★로 통과하고 ${nxt ? '다음 단계로' : '마치기'} ▶`, '', () => { passWithTwo(role); if (nxt) pickRole(nxt.key); else showCertificate(); }, true);
  }
  add('🔄 다시 도전', stars === total ? 'ghost' : '', () => loadStage(current));
  add('🗺️ 단계 선택', 'ghost', () => showRoleSelect());
  const box = $('result'), det = box.querySelector('details');
  if (gated) { // 필수 퀴즈: 모두 풀어야 다음 단계 버튼이 켜지고, 별 3개였다면 그때 통과로 인정된다
    const rb = document.createElement('div');
    rb.className = 'reqbox';
    rb.innerHTML = `<h4>📝 필수 퀴즈 ${need.length}개 <small>(풀어야 다음 단계로 갈 수 있어요)</small></h4>`;
    let k = 0;
    const nextQ = () => {
      if (k < need.length) return renderQuiz(rb, need[k++], v, nextQ);
      rb.querySelector('h4').textContent = '✅ 필수 퀴즈를 모두 풀었어요!';
      row.querySelectorAll('button[data-gate]').forEach(b => { b.disabled = false; });
      if (stars === total) { completePass(role); sfx('unlock'); showToast(nxt ? `🔓 다음 단계 ${nxt.icon} ${nxt.name}이(가) 열렸어요!` : '🏅 모든 단계를 깼어요!'); }
    };
    if (det) box.insertBefore(rb, det); else box.appendChild(rb);
    nextQ();
  }
  if (det) box.insertBefore(row, det); else box.appendChild(row);
  // 보상 연출: 별을 받을 때마다 소리, 3개면 색종이와 해금 소리
  if (stars === total) { confetti(160); sfx('win'); if (opened) setTimeout(() => sfx('unlock'), 900); }
  else if (stars > 0) for (let k = 0; k < stars; k++) setTimeout(() => sfx('star', k), 300 * k);
  else sfx('oops');
}

// 역학조사관 모드: 찾아낸 것과 놓친 것을 돌아본다
function analyzeEpi(v) {
  const out = [], total = infectedTotal(v), foundCases = epiCases(v).length;
  if (v.controlDay != null) out.push(`🛡 새 확진자가 ${CONTROL_DAYS}일 연속 없어서 ${v.controlDay}일째에 유행이 통제되었다고 판단했어요.`);
  out.push(`마을 사람 ${v.size}명 중 ${total}명이 감염됐어요. 그중 확진으로 확인된 사람은 ${foundCases}명이고, 증상이 나타나기 전에 내가 찾아낸 사람은 ${v.foundHidden}명이에요.`);
  const missed = Math.max(0, total - foundCases);
  if (missed > 0) out.push(`${missed}명은 끝까지 확인하지 못했어요. 증상이 없거나 가벼워서 눈에 띄지 않은 감염자였어요. 눈에 보이는 환자는 빙산의 일각이에요.`);
  const rate = v.tests ? Math.round(v.positives / v.tests * 100) : 0;
  const tests12 = v.pos12 != null ? v.pos12Tests : v.tests;
  out.push(`검사 ${v.tests}회 중 양성 ${v.positives}명(양성률 ${rate}%). 12일째까지는 검사 ${tests12}회, 양성률 ${Math.round((v.pos12 != null ? v.pos12 : v.tests ? v.positives / v.tests : 0) * 100)}%였어요.`
    + (tests12 < MIN_TESTS_12 ? ' 검사 횟수가 너무 적어서 양성률을 믿기 어려워요. 키트를 아끼지 말고 쓰세요.'
      : earlyPositivity(v) < 0.15 ? ' 감염자와 접촉한 사람을 골라 검사하면 양성률을 높일 수 있어요.' : ' 검사할 사람을 잘 골랐어요.'));
  out.push(v.hints > 0 ? `💡 힌트를 ${v.hints}번 썼어요. 다음에는 힌트를 줄여서 도전해 보세요!` : '💡 힌트 없이 해냈어요!');
  const traces = v.tracedCase.filter(Boolean).length;
  out.push(traces === 0
    ? '접촉자 추적을 한 번도 쓰지 않았어요. 확진자가 만난 사람을 찾으면 증상 전 감염자를 더 빨리 찾을 수 있어요.'
    : `확진자 ${traces}명의 접촉자를 추적해서 ${v.traceLinks.length}개의 감염 경로를 밝혔어요.`);
  return out;
}

// 시민 모드: 우리 집의 R과 선택을 돌아본다
function analyzeCitizen(v) {
  const avg = v.rDays ? v.rSum / v.rDays : 0, u = v.useDays || { mask: 0, stay: 0, norest: 0 };
  const out = [];
  out.push(`우리 집 평균 R: ${avg.toFixed(2)}. ${avg < 1 ? 'R이 1보다 작아서 우리 집에서 밖으로 병이 퍼지지 않았어요.' : 'R이 1보다 커서 우리 집이 병을 퍼뜨릴 수 있었어요.'}`);
  out.push(`가족 ${v.members[v.myHouse].length}명 중 ${familyInfected(v)}명이 감염됐어요. 마을 전체로는 ${v.size - v.count(S) - v.count(V)}명이 감염됐어요.`);
  out.push(`마스크 ${u.mask}일, 집에만 있기 ${u.stay}일 동안 썼고, 일상 점수는 ${Math.round(v.life)}점이에요.`);
  if (v.predictStats.total) out.push(`🔮 R 예상: ${v.predictStats.total}번 중 ${v.predictStats.right}번 맞혔어요. 예상과 달랐던 건 직접 켜 보고 알게 된 거예요!`);
  if (u.norest > 0) out.push(`아픈데도 쉬지 않은 날이 ${u.norest}일 있었어요. 아파도 나다니면 병을 옮길 수 있는 기간이 길어져요.`);
  out.push('마스크는 "전파 확률", 집에 머물기는 "접촉 수", 아프면 쉬기는 "전파 가능 기간"을 줄여요. 일상 점수가 크게 드는 것(집에만 있기)은 마을에 감염자가 많은 때에만 쓰는 것이 좋아요.');
  return out;
}
