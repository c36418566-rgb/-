// 미션 막대(항상 보이는 목표와 진행)와 미션 카드(판을 시작할 때 보여 주는 안내)

// 이 판이 끝나는 날. 역할 없이 연구소에서 할 때는 사실상 제한이 없다
function maxDays() {
  return activeMode() ? currentScenario().maxDays : 200;
}

// 정해진 날수를 모두 채웠는가 (튜토리얼 연습 중에는 끝나지 않는다)
function timeUp() {
  return !!activeMode() && !story.active && village.day >= currentScenario().maxDays;
}

const NEXT_BUTTONS = [['btn-step', '다음 날로 ▶'], ['btn-epi-next', '다음 날로 ▶'], ['btn-cit-next', '다음 날로 ▶'], ['btn-med-next', '다음 날로 ▶']];

// "👉 지금 할 일": 상황에 맞게 다음에 무엇을 눌러야 하는지 한 줄로 알려 준다
function todoText(v) {
  const mode = activeMode();
  if (mode === 'epi') {
    if (v.kitsLeft === 0) return '오늘 키트를 다 썼어요 → "다음 날로 ▶"를 눌러 하루를 보내요';
    if (epiCases(v).some(i => !v.tracedCase[i])) return '🔎 "접촉자 추적"을 눌러 확진자가 만난 사람을 찾아요';
    if (epiNextContact(v) >= 0) return `🧪 "검사"를 눌러 위험한 접촉자부터 검사해요 (남은 키트 ${v.kitsLeft}개)`;
    return '더 검사할 사람이 없어요 → "다음 날로 ▶"를 눌러요 (막히면 💡 감염자는?)';
  }
  if (mode === 'policy') {
    if (v.day === 0 && !Object.values(v.policy).some(Boolean)) return '정책 카드를 하나 켜 보세요 (예: 😷 마스크). 그다음 "다음 날로 ▶"를 눌러요';
    if (v.waiting() > 0) return '🆘 입원 못 한 중증 환자가 있어요 → 🛏 병상 증설 카드를 켜 보세요';
    if (v.compliance < 40) return '🤝 순응도가 낮아요 → 불편한 정책(휴교·재택)을 꺼서 회복해요';
    if (v.budget() < 15) return '💰 예산이 얼마 안 남았어요 → 꼭 필요한 정책만 남기고 꺼요';
    return '브리핑을 보고 정책 카드를 켜고 끈 뒤 "다음 날로 ▶"를 눌러요';
  }
  if (mode === 'citizen') {
    if (!v.famMask && !v.famStay && v.day < 2) return '😷 마스크나 🏠 집에만 있기를 켜 보세요. 오른쪽 R 숫자가 어떻게 바뀌는지 봐요';
    if (!v.famRest && familySick(v) > 0) return '🛌 "아프면 쉬기"를 켜요 (아픈 가족이 나다니고 있어요)';
    if (v.famStay && v.life < 30) return '🎒 일상 점수가 낮아요 → "집에만 있기"를 꺼요';
    if (famR(v).r >= 1) return '우리 집 R이 1이 넘어요 → 😷 마스크나 🏠 집에만 있기를 켜요';
    return 'R이 1보다 작아요! "다음 날로 ▶"를 눌러 하루를 보내요';
  }
  if (mode === 'medic') {
    const wait = medicPatients(v).filter(p => !p.inBed), free = v.bedCap() - v.bedsUsed();
    if (wait.length && free > 0) return '🆘 기다리는 환자를 🛏 입원시켜요 (노인이 더 위험해요)';
    if (wait.length && v.budget() >= BED_PRICE) return '병상이 가득 찼어요 → 🛏 병상 +1로 늘려요 (예산을 써요)';
    if (wait.length) return '병상이 가득 찼어요 → 덜 위험한 환자를 퇴원시키고 위험한 환자를 입원시켜요';
    return '입원시킬 환자가 없어요 → "다음 날로 ▶"를 눌러요';
  }
  return '';
}

function showMissionBar(v) {
  const on = !!activeMode();
  $('mission-bar').hidden = !on;
  $('mission').hidden = on; // 긴 설명은 미션 카드로 옮겼다
  if (!on) return;
  const sc = currentScenario(), max = sc.maxDays, left = Math.max(0, max - v.day);
  $('mb-title').textContent = `${currentRole.icon} ${sc.title}`;
  $('todo-text').textContent = todoText(v);
  $('mb-fill').style.width = `${Math.min(100, v.day / max * 100)}%`;
  $('mb-day').textContent = `${v.day}일째 / ${max}일` + (isEpiMode() ? ' (10일 안에 막으면 ★)' : '');
  $('mb-goals').innerHTML = '<b>🎯 목표 (하나 달성할 때마다 ★)</b>' + sc.goals.map(g => goalChip(g, v)).join('');
  for (const [id, label] of NEXT_BUTTONS) $(id).textContent = `${label} (${isEpiMode() ? '최대 ' : ''}${left}일 남음)`;
}

function showMissionCard() {
  const sc = currentScenario();
  $('mc-title').textContent = `${currentRole.icon} ${currentRole.name} · ${sc.title}`;
  $('mc-mission').textContent = sc.mission;
  $('mc-goals').innerHTML = sc.goals.map(g => `<li>${g.icon} ${g.text}</li>`).join('');
  $('mc-eta').textContent = `⏱ ${sc.eta}`;
  $('mc-how').textContent = `🎮 ${sc.how}`;
  $('mission-card').hidden = false;
}

$('mc-start').onclick = () => { $('mission-card').hidden = true; };
$('btn-mission').onclick = () => showMissionCard();
