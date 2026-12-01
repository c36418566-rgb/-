// 방역정책 카드: 정책 목록과 카드 화면
// cost = 하루 비용(예산), fatigue = 하루 순응도 감소량(불편한 정책일수록 큼), onceCost = 한 번만 드는 비용(백신), learn = 이 정책으로 배우는 개념
const POLICIES = [
  {
    key: 'mask', icon: '😷', name: '마스크 착용 의무', cost: 1, fatigue: 0.5,
    effect: '만날 때 전파 확률 30% 감소',
    learn: '증상이 없는 사람(E2)도 병을 옮기기 때문에, 마스크는 아픈 사람만이 아니라 모두가 써야 효과가 큽니다.',
  },
  {
    key: 'school', icon: '🏫', name: '학교 폐쇄(휴교)', cost: 2, fatigue: 2.5,
    effect: '아이들이 집에 머묾 (학교 접촉이 가족 접촉으로)',
    learn: '사람이 모이는 장소를 닫으면 전파 경로가 줄지만, 교육 공백과 돌봄 부담 같은 사회적 비용이 생깁니다.',
  },
  {
    key: 'remote', icon: '🏢', name: '재택근무', cost: 2, fatigue: 2.5,
    effect: '어른들이 집에서 일함 (직장 접촉이 가족 접촉으로)',
    learn: '거리두기는 접촉 수를 줄여 R0를 낮춥니다. 대신 가족 안에서의 전파는 막지 못합니다.',
  },
  {
    key: 'trace', icon: '🔍', name: '접촉자 추적·격리', cost: 2, fatigue: 1,
    effect: '증상이 나타난 사람과 접촉한 감염자의 70%를 찾아 격리',
    learn: '증상 전 전파를 막으려면 증상이 나타난 뒤가 아니라, 그 사람과 접촉한 사람을 빨리 찾아야 합니다.',
  },
  {
    key: 'test', icon: '🧪', name: '검사 확대', cost: 3, fatigue: 1,
    effect: '증상 전 전파자(E2)를 하루 30%씩 찾아 격리',
    learn: '검사를 늘리면 증상이 없는 감염자도 찾아낼 수 있어, 눈에 보이지 않는 전파를 줄입니다.',
  },
  {
    key: 'vaccine', icon: '💉', name: '백신 접종 (1회)', cost: 0, onceCost: 20, once: true,
    effect: '접종 4일 뒤 건강한 사람의 30%가 면역',
    learn: '면역자가 많아지면 감염자가 만나는 사람 중 감염될 수 있는 사람이 줄어듭니다. 이것이 집단면역의 원리입니다.',
  },
  {
    key: 'beds', icon: '🛏', name: '병상 증설', cost: 2,
    effect: '병상 +6개',
    learn: '환자 수를 줄이지 못해도 병상을 늘리면 중증 환자를 살릴 수 있습니다. 의료 용량이 방역의 마지막 방어선입니다.',
  },
];

// 카드를 만든다. 누르면 켜고 끄고, 바뀔 때마다 onChange()를 부른다
function buildPolicyCards(v, onChange) {
  const box = $('policies');
  box.innerHTML = '';
  for (const pol of POLICIES) {
    const b = document.createElement('button');
    b.className = 'card';
    b.dataset.key = pol.key;
    const costText = pol.once ? `비용 ${pol.onceCost} (1회)` : `비용 ${pol.cost}/일` + (pol.fatigue ? ` · 순응도 -${pol.fatigue}/일` : '');
    b.innerHTML = `<b>${pol.icon} ${pol.name}</b><span>${pol.effect}</span><small>${costText}</small>`;
    b.onclick = () => {
      if (pol.once && v.vaccineUsed) return;
      if (v.setPolicy(pol.key, !v.policy[pol.key]) === false) {
        $('hint').textContent = '💸 예산이 모자라서 이 정책은 켤 수 없어요.';
        sfx('oops');
        return;
      }
      $('hint').textContent = `💡 ${pol.learn}`;
      sfx(v.policy[pol.key] ? 'on' : 'off');
      markPolicyCards(v);
      onChange();
      if (typeof storyEvent === 'function') storyEvent('policy');
    };
    box.appendChild(b);
  }
  markPolicyCards(v);
}

// 켜진 카드를 표시한다
function markPolicyCards(v) {
  for (const b of $('policies').children) {
    const pol = POLICIES.find(p => p.key === b.dataset.key);
    b.classList.toggle('on', !!v.policy[pol.key]);
    const left = v.budget(), need = pol.once ? pol.onceCost : pol.cost;
    b.disabled = !!(pol.once && v.vaccineUsed) || (!v.policy[pol.key] && left !== null && (v.bankrupt || left < need));
  }
}
