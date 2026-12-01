// 튜토리얼: 이장님이 마을을 소개하고, 직접 해 보게 하면서 기본 개념을 알려 준다
const TUTORIAL = [
  {
    say: '어서 오게, 반갑네! 나는 이 마을 이장이라네. 요즘 이웃 마을에서 이상한 병이 돈다는 소문이 있어 걱정이야. 자네가 우리 마을을 지키는 걸 도와주겠나?',
  },
  {
    say: '여기가 우리 마을이라네. 집 열두 채에 쉰네 명이 살지. 낮에는 아이들이 🏫 학교, 어른들이 🏢 직장에 가고, 밤에는 모두 집으로 돌아온다네. 많이 아프면 🏥 병원 신세를 지고.',
    target: '#village',
  },
  {
    say: '사람 한 명을 눌러 보게. 어떤 사람인지, 몸 상태가 어떤지 지도 아래에 나올 걸세.',
    target: '#village', wait: 'select', waitText: '👆 마을 사람을 눌러 보세요!',
  },
  {
    say: '이제 이웃 마을에서 병이 하나 들어왔다고 해 보세. 마을 사람 아무나 눌러 첫 환자를 만들어 보게.',
    target: '#village', wait: 'infect', waitText: '👆 첫 환자가 될 사람을 누르세요!',
    ok: v => v.active() > 0,
  },
  {
    say: '병에 걸린 사람은 아래 그림처럼 단계를 따라 변해 간다네. 이렇게 사람을 병의 진행 상태별 칸(구획)으로 나눈 것이 구획 모형이지. 🟧 잠재기(감염됐지만 아직 남에게 못 옮김) → 🟪 증상 전 전파 시기(증상은 없는데 옮길 수 있음!) → 🟥 경증 또는 중증 → 🟦 회복 혹은 💀. 무서운 건 보라색 단계라네. 아파 보이지 않는데 병을 퍼뜨리거든.',
    learn: '구획 모형은 사람을 상태별 칸으로 나눠 이동을 계산합니다. 잠복기(감염→증상)는 잠재기(전파 못 함)와 증상 전 전파 시기(전파 가능)로 나뉘어요. 증상이 없는데도 전파가 되는 시기가 있어서 병이 눈에 띄지 않게 퍼집니다.',
    target: '#flow', mood: 'worry',
  },
  {
    say: '그럼 하루가 지나는 걸 보세. "하루만" 버튼을 눌러 보게.',
    target: '#btn-step', wait: 'tick', waitText: '👆 "하루만"을 누르세요!',
  },
  {
    say: '좋아, 몇 번 더 눌러 보게. 선이 그어지면 병이 옮은 거라네. 보라색 선은 증상이 없을 때 옮긴 것이고, 빨간 선은 증상이 나타난 뒤에 옮긴 것이지.',
    target: '#btn-step', wait: 'tick', times: 4, waitText: '👆 "하루만"을 더 눌러 보세요!',
  },
  {
    say: '환자 한 명이 평균 몇 명에게 병을 옮기는지를 R0라고 한다네. 이론 R0는 계산한 값이고, 실제 R0는 환자들이 회복하고 나면 알 수 있지.',
    learn: 'R0가 1보다 크면 환자가 늘며 병이 퍼지고, 1보다 작으면 병이 점점 사라집니다. 방역의 목표는 R0를 1 아래로 낮추는 것입니다.',
    target: '#s-th',
  },
  {
    say: '중증 환자가 생기면 🏥 병원 병상이 필요하다네. 병상이 모자라면 집에서 앓다가 목숨이 위험해지지. 이 병상 숫자를 눈여겨보게.',
    learn: '병상 용량: 환자가 한꺼번에 몰려 병상이 모자라면 치료받지 못하는 중증 환자가 생겨 사망이 늘어납니다.',
    target: '#s-bed', mood: 'worry',
  },
  {
    say: '이제 우리도 손을 써 보세. 정책 카드가 있다네. 아무거나 하나 눌러 켜 보게. 카드마다 어떤 개념인지 알려 줄 걸세.',
    target: '#policies', wait: 'policy', waitText: '👆 정책 카드를 하나 켜 보세요!',
    ok: v => Object.values(v.policy).some(Boolean),
  },
  {
    say: '잘했네! 이제 ▶ 시작을 눌러 마을이 어떻게 되는지 지켜보게. 정책을 켜고 끄며 달라지는 걸 봐도 좋다네.',
    target: '#btn-start', wait: 'start', waitText: '👆 ▶ 시작을 누르세요!',
  },
];

// ---- 역할별 튜토리얼 ----
// 역할을 처음 고르면 연습 판에서 직접 해 보면서 그 역할의 조작과 개념 하나를 익힌다.
// wait 단계는 사용자가 실제로 해야 넘어간다 (storyEvent로 알림)
const ROLE_TUTORIALS = {
  epi: [
    {
      say: '조사 본부에 온 걸 환영하네! 지도에 빨간 원으로 표시된 사람이 병원에서 확진된 첫 환자라네. 먼저 그 사람을 클릭해서 누구인지 확인해 보게.',
      target: '#village', callout: true, wait: 'select', waitText: '👆 빨간 원 안의 첫 확진자를 클릭하세요!',
      ok: v => map.selected === v.indexCase,
    },
    {
      say: '🔎 접촉자 추적 버튼을 눌러 보게. 확진자가 만난 사람들이 목록에 나타난다네.',
      target: '#btn-epi-trace', wait: 'trace', waitText: '👆 🔎 접촉자 추적을 누르세요!',
      ok: v => v.tracedCase.some(Boolean), already: v => v.tracedCase.some(Boolean),
    },
    {
      say: '빨간색 "위험 높음"은 같은 집에서 지낸 사람이라 감염 위험이 높다네. 목록 맨 위 사람의 🧪 검사 버튼을 눌러 보게.',
      target: '#epi-contacts-box', wait: 'test', waitText: '👆 목록 맨 위 사람을 🧪 검사하세요! (위쪽 🧪 검사 버튼을 눌러도 돼요)',
      ok: v => v.tests >= 1, already: v => v.tests >= 1,
    },
    {
      say: '검사 결과를 보게. 양성이면 아직 증상이 없어도 병을 가진 사람이라네. 몇 명 더 검사해 보세.',
      target: '#epi-contacts-box', wait: 'test', waitText: '👆 두 명 더 검사해 보세요!',
      ok: v => v.tests >= 3, already: v => v.tests >= 3,
      learn: '증상이 없는 감염자(숨은 감염자)는 검사해야만 알 수 있습니다. 접촉자 추적은 이런 사람을 증상 전에 찾는 방법입니다.',
    },
    {
      say: '키트는 하루에 5개뿐이라네. 이제 "다음 날로"를 눌러 하루를 보내게. 키트는 다시 채워진다네.',
      target: '#btn-epi-next', wait: 'tick', waitText: '👆 "다음 날로"를 누르세요!', already: v => v.day >= 1,
    },
    {
      say: '막힐 때는 💡 힌트를 눌러 보게. 아직 못 찾은 감염자가 누구인지 바로 알려 준다네. 지도에서 반짝이는 사람이 그 사람이야.',
      target: '#btn-epi-hint', wait: 'hint', waitText: '👆 💡 힌트를 눌러 보세요!', already: v => v.hints >= 1,
    },
    {
      say: '좋아, 연습은 여기까지일세! 이제 진짜 조사를 시작해 보세.',
      mood: 'happy',
    },
  ],
  medic: [
    {
      say: '자네는 병원을 지키는 의료진이야. 중증 환자는 병상에 입원해야 살 가능성이 높다네. 지도에서 병원 안의 침대 칸이 병상이지.',
      target: '#village',
    },
    {
      say: '오른쪽 목록에 병상을 기다리는 중증 환자들이 있지? 지도에서 🆘 표시가 붙은 사람들이야. 노인(🧓)의 🛏 입원 버튼을 눌러 보게.',
      target: '#med-list-box', wait: 'admit', waitText: '👆 🛏 입원을 누르세요!',
      ok: v => v.bedsUsed() >= 1, already: v => v.bedsUsed() >= 1,
    },
    {
      say: '병상은 3개뿐이라네. 한 명 더 입원시켜 보게. 병상이 없는 환자는 매일 사망 위험이 쌓이고, 노인은 두 배라네.',
      target: '#med-list-box', wait: 'admit', waitText: '👆 한 명 더 입원시키세요!',
      ok: v => v.bedsUsed() >= 2, already: v => v.bedsUsed() >= 2,
      learn: '의료 용량: 병상은 한정되어 있고, 병상이 모자라면 치료받지 못하는 중증 환자가 생겨 사망이 늘어납니다.',
    },
    {
      say: '예산으로 병상을 늘릴 수도 있다네. 🛏 병상 +1을 눌러 보게. 예산이 줄어드는 것도 보게나.',
      target: '#btn-med-buy', wait: 'buy', waitText: '👆 🛏 병상 +1을 누르세요!',
      ok: v => v.params.beds > 3, already: v => v.params.beds > 3,
    },
    {
      say: '"다음 날로"를 눌러 하루를 보내게. 환자가 회복하기도 하고 새 환자가 생기기도 한다네.',
      target: '#btn-med-next', wait: 'tick', waitText: '👆 "다음 날로"를 누르세요!', already: v => v.day >= 1,
    },
    {
      say: '좋아, 연습은 여기까지일세! 목표는 사망자 1명 이하, 중증 환자가 병상보다 많았던 날 5일 이하, 노인 사망 0명이야. 이제 진짜 시작해 보세.',
      mood: 'happy',
    },
  ],
  citizen: [
    {
      say: '자네는 이 마을 주민이야. 지도에서 노랗게 반짝이는 집이 우리 집이라네. 병은 한 사람이 평균 몇 명에게 옮기느냐, 즉 R에 따라 퍼지고 줄어들지. 우리 집의 R을 낮춰 보세.',
      target: '#village',
    },
    {
      say: 'R은 세 가지를 곱해서 정해진다네. 밖에서 만나는 수 × 전파 확률 × 전파 기간이지. 오른쪽 패널에 우리 집의 R이 계산되어 있지?',
      target: '#cit-r',
      learn: 'R = 접촉 수 × 전파 확률 × 전파 가능 기간. 셋 중 하나만 줄여도 R이 줄어듭니다.',
    },
    {
      say: '😷 마스크 쓰기를 켜 보게. 어느 숫자가 바뀌는지 잘 보게나! 바뀐 칸이 반짝인다네.',
      target: '#cit-mask', wait: 'toggle', waitText: '👆 😷 마스크 쓰기를 누르세요!',
      ok: v => v.famMask, already: v => v.famMask,
    },
    {
      say: '이번에는 🏠 집에만 있기를 켜 보게. 접촉 수가 어떻게 되지? 그런데 아래 일상 점수는 어떻게 되는지도 보게.',
      target: '#cit-stay', wait: 'toggle', waitText: '👆 🏠 집에만 있기를 누르세요!',
      ok: v => v.famStay, already: v => v.famStay,
    },
    {
      say: '"다음 날로"를 눌러 하루를 보내 보게. 집에만 있으면 일상 점수가 깎인다네. 점수가 40 아래로 내려가지 않게 조심하게!',
      target: '#btn-cit-next', wait: 'tick', waitText: '👆 "다음 날로"를 누르세요!', already: v => v.day >= 1,
    },
    {
      say: '좋아, 연습은 여기까지일세! 목표는 가족 감염 1명 이하, 일상 점수 40 이상, 평균 R 1 미만이야. 이제 진짜 시작해 보세.',
      mood: 'happy',
    },
  ],
  policy: [
    {
      say: '정책관리자의 일은 브리핑을 보고 정책을 정하는 것이라네. 신규 감염, 증상 환자, 병상 같은 숫자가 어떻게 움직이는지가 가장 중요하지.',
      target: '#briefing',
    },
    {
      say: '병원 그림도 보게나. 감염된 사람 중 일부는 중증이 되는데, 중증 환자는 병상(침대)이 있어야 살 가능성이 높다네. 우리 마을 병원에는 병상이 3개뿐이야. 중증 환자가 3명을 넘으면 나머지는 입원을 못 하고 집에서 앓게 되지. 그걸 병상이 모자라다고 한다네.',
      target: '#brief-hospital',
      learn: '병상이 모자란다 = 중증 환자 수가 병상 수보다 많아서, 일부가 입원하지 못하는 것. 입원하지 못한 중증 환자는 사망 위험이 훨씬 커요.',
    },
    {
      say: '정책 카드 중 😷 마스크를 켜 보게. 마스크를 쓰면 병이 옮을 확률이 줄어든다네.',
      target: '#policies', wait: 'policy', waitText: '👆 😷 마스크 카드를 누르세요!',
      ok: v => !!v.policy.mask, already: v => !!v.policy.mask,
    },
    {
      say: '정책의 효과는 며칠 뒤에야 나타난다네. "다음 날로"를 눌러 3일을 보내 보게.',
      target: '#btn-step', wait: 'tick', waitText: '👆 "다음 날로"를 3번 누르세요!',
      ok: v => v.day >= 3, already: v => v.day >= 3,
    },
    {
      say: '💰 예산은 정책을 켜 둔 날마다 줄고, 🤝 순응도는 불편한 정책일수록 떨어진다네. 순응도가 낮으면 같은 정책도 효과가 줄어들지.',
      target: '.gauges',
      learn: '방역 정책은 효과, 비용(예산), 시민의 협조(순응도)를 함께 봐야 합니다.',
    },
    {
      say: '🎯 위쪽 미션 막대에 별을 받는 조건이 있다네. 감염자 20명 이하, 중증 환자가 병상보다 많았던 날 2일 이하, 예산과 순응도를 지키며 감염자 28명 이하일세. 며칠마다 오는 뉴스 속보(사건 카드)에서 하는 선택도 중요하다네.',
      target: '#mission-bar',
    },
    {
      say: '좋아, 연습은 여기까지일세! 이제 진짜 방역을 시작해 보세.',
      mood: 'happy',
    },
  ],
};

const roleTutorialDone = key => !!localStorage.getItem('tut.' + key);

// 역할 튜토리얼을 연다. 끝나면 연습으로 바뀐 마을을 새로 시작하고, thenIntro면 시나리오 소개를 이어서 보여 준다
function startRoleTutorial(key, thenIntro) {
  const steps = ROLE_TUTORIALS[key];
  if (!steps) return false;
  startStory(steps, () => {
    localStorage.setItem('tut.' + key, '1');
    loadStage(current);
    if (thenIntro) startStory(currentScenario().intro.slice(0, 1), () => showMissionCard());
  });
  return true;
}

function startTutorial() {
  // 역할을 고른 상태면 그 역할의 튜토리얼을 다시 본다
  if (currentRole && currentRole.ready && startRoleTutorial(currentRole.key, false)) return;
  loadStage(current); // 마을을 처음 상태로 되돌린다
  startStory(TUTORIAL, showRoleSelect); // 끝나면(건너뛰어도) 바로 역할 선택 화면
}
