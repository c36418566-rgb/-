// 사건 카드 (정책관리자 모드): 며칠마다 뉴스 속보가 뜨고, 선택지마다 득과 실이 갈린다.
// 정답이 하나로 굳지 않게, 같은 정책도 상황에 따라 판단이 달라지도록 한다.

const INCIDENT_DAYS = [5, 9, 13, 17]; // 사건이 일어나는 날. 사건 6개 중 4개가 무작위로 뽑힌다

const shuffled = a => a.slice().sort(() => Math.random() - 0.5);
const pickPeople = (v, n, test) => shuffled(v.home.map((_, i) => i).filter(test)).slice(0, n);
const infectSome = (v, list) => list.forEach(j => { if (v.state[j] === S) v.infect(j); });
const addCompliance = (v, d) => { v.compliance = Math.max(0, Math.min(100, v.compliance + d)); };

const INCIDENTS = [
  {
    id: 'variant', icon: '🧬', title: '새 변이 소식',
    text: '해외에서 전파력이 더 강한 변이가 들어왔다는 소식이에요. 이대로면 병이 옮을 확률이 35% 올라갑니다.',
    learn: '병원체가 변이하면 전파 확률이 달라지고, 그만큼 R도 달라집니다. 같은 정책도 더 강하게 써야 할 수 있어요.',
    onShow: v => { v.params.p *= 1.35; v.variant = true; },
    choices: [
      { label: '📢 경계 방송', cost: 6, desc: '시민들이 다시 긴장해요 (순응도 +20)', apply: v => addCompliance(v, 20) },
      { label: '그대로 지켜본다', cost: 0, desc: '아무것도 하지 않아요', apply: () => {} },
    ],
  },
  {
    id: 'school', icon: '🏫', title: '학교 집단 감염',
    text: '학교에서 아이 3명이 한꺼번에 감염됐어요! 학부모들이 불안해하고 있어요.',
    learn: '사람이 모이는 곳은 집단 감염이 일어나기 쉬워요. 하지만 문을 닫으면 교육과 돌봄의 비용이 생겨요.',
    onShow: v => { v.incKids = pickPeople(v, 3, j => v.role[j] === 'child' && v.state[j] === S); infectSome(v, v.incKids); },
    choices: [
      { label: '🏫 5일 임시 휴교', cost: 4, desc: '학교를 닫아요 (순응도 -10)', apply: v => { v.policy.school = true; v.autoOff.school = v.day + 5; addCompliance(v, -10); } },
      { label: '🧑‍⚕️ 방역 인력 파견', cost: 8, desc: '감염된 아이들을 바로 격리해요', apply: v => v.incKids.forEach(j => { v.isolated[j] = true; }) },
      { label: '그대로 둔다', cost: 0, desc: '아이들 2명이 더 감염될 수 있어요', apply: v => infectSome(v, pickPeople(v, 2, j => v.role[j] === 'child' && v.state[j] === S)) },
    ],
  },
  {
    id: 'festival', icon: '🎉', title: '지역 축제 개최 요청',
    text: '시민들이 지친 마음을 달래자며 마을 축제를 열게 해 달라고 요청해요. 하지만 사람이 많이 모이면 감염이 걱정돼요.',
    learn: '방역은 사람들의 협조(순응도)가 있어야 유지돼요. 안전과 일상 사이에서 균형을 잡는 것도 정책의 일이에요.',
    onShow: () => {},
    choices: [
      { label: '🎊 허용', cost: 0, desc: '순응도 +25, 하지만 4명이 감염돼요', apply: v => { addCompliance(v, 25); infectSome(v, pickPeople(v, 4, j => v.state[j] === S)); } },
      { label: '🎈 규모를 줄여 허용', cost: 3, desc: '순응도 +8, 1명이 감염돼요', apply: v => { addCompliance(v, 8); infectSome(v, pickPeople(v, 1, j => v.state[j] === S)); } },
      { label: '🚫 금지', cost: 0, desc: '순응도 -15', apply: v => addCompliance(v, -15) },
    ],
  },
  {
    id: 'hospital', icon: '🏥', title: '병원의 도움 요청',
    text: '병원장이 병상이 부족해질 것 같다며 지원을 요청해요. 병상을 늘리려면 예산이 들어요.',
    learn: '환자가 많아지면 병상이 모자라요. 병상을 미리 늘릴지, 예산을 아낄지 정해야 해요.',
    onShow: () => {},
    choices: [
      { label: '🛏 병상 +3', cost: 10, desc: '병상이 3개 늘어요', apply: v => { v.params.beds += 3; } },
      { label: '거절', cost: 0, desc: '예산을 아껴요', apply: () => {} },
    ],
  },
  {
    id: 'fakenews', icon: '📰', title: '"마스크는 소용없다" 가짜 뉴스',
    text: '마스크가 소용없다는 가짜 뉴스가 퍼지고 있어요. 시민들이 방역 수칙을 안 지킬 수 있어요.',
    learn: '잘못된 정보는 순응도를 떨어뜨려서 정책 효과를 줄여요. 정확한 정보를 알리는 것도 방역이에요.',
    onShow: () => {},
    choices: [
      { label: '📢 바로잡는 방송', cost: 5, desc: '순응도 +5', apply: v => addCompliance(v, 5) },
      { label: '그대로 둔다', cost: 0, desc: '순응도 -20', apply: v => addCompliance(v, -20) },
    ],
  },
  {
    id: 'nursing', icon: '🧓', title: '요양원 감염',
    text: '요양원에서 어르신 3분이 감염된 것으로 확인됐어요. 어르신들은 중증이 되기 쉬워요.',
    learn: '나이가 많거나 기저질환이 있는 사람은 중증 위험이 커서 먼저 보호해야 해요.',
    onShow: v => { v.incElders = pickPeople(v, 3, j => v.role[j] === 'elder' && v.state[j] === S); v.incElders.forEach(j => { v.state[j] = E2; v.timer[j] = 0; }); },
    choices: [
      { label: '🔒 요양원 봉쇄', cost: 6, desc: '감염된 어르신들을 격리해요', apply: v => v.incElders.forEach(j => { v.isolated[j] = true; }) },
      { label: '그대로 둔다', cost: 0, desc: '가족에게 퍼질 수 있어요', apply: () => {} },
    ],
  },
];

// 판 시작: 이번 판에 일어날 사건 4개를 뽑는다
function incidentPlan(v) {
  v.incidents = shuffled(INCIDENTS).slice(0, INCIDENT_DAYS.length).map((c, k) => ({ id: c.id, day: INCIDENT_DAYS[k], shown: false }));
}

// 오늘 일어날 사건이 있으면 돌려준다 (사건의 즉시 효과도 이때 일어난다)
function incidentDue(v) {
  const it = (v.incidents || []).find(x => !x.shown && v.day >= x.day);
  if (!it) return null;
  it.shown = true;
  const card = INCIDENTS.find(c => c.id === it.id);
  card.onShow(v);
  return card;
}

// 선택지를 고른다. 예산이 모자라면 false
function incidentChoose(v, card, k) {
  const ch = card.choices[k];
  if (v.budget() !== null && v.budget() < ch.cost) return false;
  v.cost += ch.cost;
  v.incidentLog.push({ title: card.title, label: ch.label });
  ch.apply(v);
  return true;
}

// ---- 화면 ----

function showIncident(card) {
  refresh(); // 사건의 즉시 효과(새 감염 등)를 화면에 먼저 반영한다
  sfx('alert');
  $('inc-title').textContent = `${card.icon} ${card.title}`;
  $('inc-text').textContent = card.text;
  $('inc-result').textContent = '';
  $('inc-learn').textContent = '';
  $('inc-next').hidden = true;
  const box = $('inc-choices');
  box.innerHTML = '';
  card.choices.forEach((ch, k) => {
    const b = document.createElement('button');
    b.className = 'opt';
    b.innerHTML = `<b>${ch.label}</b><small>${ch.desc}${ch.cost ? ` · 예산 -${ch.cost}` : ''}</small>`;
    b.disabled = village.budget() !== null && village.budget() < ch.cost;
    b.onclick = () => {
      if (!incidentChoose(village, card, k)) return;
      for (const c of box.children) c.disabled = true;
      $('inc-result').textContent = `✅ "${ch.label}"을(를) 선택했어요. ${ch.desc}`;
      $('inc-learn').textContent = `💡 ${card.learn}`;
      $('inc-next').hidden = false;
      refresh();
    };
    box.appendChild(b);
  });
  $('incident').hidden = false;
}

$('inc-next').onclick = () => { $('incident').hidden = true; refresh(); };
