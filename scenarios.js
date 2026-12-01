// 시나리오 데이터: 병의 특성, 이장님 도입 대사, 목표(별), 퀴즈
const FLU_INF_LIMIT = 20; // 정책관리자 1번 목표: 감염자 상한 (난이도를 바꿀 때 여기를 고친다)
const SCENARIOS = [
  {
    id: 'flu',
    role: 'policy',
    title: '시나리오 1. 겨울 독감 소문',
    mission: '20일 동안 마을을 지켜 주세요! 퍼지는 속도를 늦추고, 병상과 예산, 시민의 협조를 잘 지켜야 해요.',
    eta: '20일 · 약 5분',
    how: '정책 카드를 켜고 끈 뒤 "다음 날로"를 눌러요. 며칠마다 뉴스 속보(사건 카드)가 오면 선택을 해야 해요.',
    maxDays: 20, budget: 70, initial: 2, bedLimit: 2, // bedLimit: 병상이 모자란 날 허용 일수(진행 표시용)
    // 연구소 모드의 기본값과 다른 부분만 적는다
    params: { p: 0.26, severe: 0.25, beds: 3, deathBed: 0.05, deathNoBed: 0.4 },
    intro: [
      {
        say: '큰일이야! 읍내 병원에서 열이 나는 환자가 나왔다는 소문이 들려왔다네. 겨울 독감 같은데, 우리 마을에도 벌써 한 명이 들어온 모양일세.',
        mood: 'worry',
      },
      {
        say: '20일 동안 마을을 지켜 주게. 목표는 세 가지야. 👥 감염자 20명 이하, 🛏 중증 환자가 병상보다 많았던 날 2일 이하, 💪 예산과 순응도를 지키며 감염자 28명 이하. 하나를 이룰 때마다 별을 하나씩 받는다네.',
        target: '#mission-bar',
      },
      {
        say: '정책 카드를 켜고 끈 뒤 "다음 날로"를 눌러 하루를 보내게. 예산은 한정되어 있으니 아껴 써야 하네. 며칠마다 뉴스 속보가 들어올 텐데, 그때마다 어려운 선택을 해야 한다네. 정답이 하나가 아니니 잘 판단하게!',
        target: '#policies',
        learn: '방역 정책은 효과, 비용, 시민의 협조(순응도)를 함께 봐야 합니다. 비싸거나 불편한 정책일수록 오래 유지하기 어렵습니다.',
      },
    ],
    goals: [
      { icon: '👥', text: `감염자 ${FLU_INF_LIMIT}명 이하`, limit: FLU_INF_LIMIT, met: v => infectedTotal(v) <= FLU_INF_LIMIT, failed: v => infectedTotal(v) > FLU_INF_LIMIT },
      { icon: '🛏', text: '중증 환자가 병상보다 많았던 날 2일 이하', met: v => v.bedShortDays <= 2, failed: v => v.bedShortDays > 2 },
      { icon: '💪', text: '예산 5·순응도 50 지키며 감염자 28명 이하',
        met: v => v.budget() >= 5 && v.compliance >= 50 && infectedTotal(v) <= 28,
        failed: v => v.budget() < 5 || infectedTotal(v) > 28 },
    ],
    quiz: {
      q: '증상이 나타난 환자를 보고 나서야 정책을 시작하면 늦기 쉬운 가장 큰 이유는?',
      options: ['증상이 없는 사람도 이미 병을 옮기고 있기 때문에', '정책은 켜자마자 효과가 100%라서', '증상이 나타나면 병이 저절로 사라져서'],
      answer: 0,
      why: '증상 전(E2)에도 전파가 일어나므로, 첫 증상자가 보일 때쯤엔 이미 여러 명에게 퍼져 있을 수 있습니다.',
    },
  },
  {
    id: 'cough',
    role: 'epi',
    title: '시나리오 2. 수상한 기침',
    // 증상이 나타나기 전(E2)에 이미 옮기는 병. 잠복기 3일(E1 1일 + E2 2일)로 판이 짧게 끝난다
    mission: '확진된 환자가 만난 사람을 찾아 유행을 10일 안에 막아요. 새 확진자가 3일 연속 없으면 클리어!',
    eta: '약 10일 · 3~5분',
    how: '확진자를 🔎 접촉자 추적 → 목록의 사람을 🧪 검사 → 하루 마무리로 "다음 날로". 막히면 💡 감염자는?',
    maxDays: 20,
    params: { p: 0.12, e1: 1, e2: 2, severe: 0.1, deathNoBed: 0.2 },
    kits: 5,      // 하루에 쓸 수 있는 검사 키트
    intro: [
      {
        say: '읍내에서 돌아온 사람이 기침을 하다가 병원에서 확진을 받았다네. 이 병은 증상이 나타나기 전에도 옮길 수 있어서, 이 사람이 만난 사람 중에 이미 감염된 사람이 있을지도 몰라.',
        mood: 'worry',
        target: '#village',
      },
      {
        say: '자네는 역학조사관이야. 확진자는 병원에 격리됐지만, 다른 사람들은 모두 건강해 보이지? 누가 감염됐는지는 검사해 봐야 안다네. 검사 키트는 하루에 5개뿐이야. 사람을 눌러 선택하고 🧪 검사 버튼으로 검사하게.',
        target: '#epi-panel',
      },
      {
        say: '먼저 확진자를 선택하고 🔎 접촉자 추적을 눌러 보게! 그 사람이 만난 사람들이 선으로 이어지고 접촉자로 표시된다네. 아무나 검사하는 것보다 접촉자를 먼저 검사하는 게 훨씬 효율적이지! 키트는 하루가 지나면 다시 채워진다네.',
        target: '#epi-panel',
        learn: '접촉자 추적은 감염자가 만난 사람을 찾아 검사하는 방법입니다. 감염자와 접촉한 사람은 감염되었을 가능성이 높아서 양성률이 올라갑니다.',
      },
    ],
    goals: [
      { icon: '👥', text: '감염자 15명 이하', met: v => infectedTotal(v) <= 15, failed: v => infectedTotal(v) > 15 },
      { icon: '🕵️', text: '증상 전에 감염자 4명 이상 찾기', met: v => v.foundHidden >= 4, failed: v => v.isOver() && v.foundHidden < 4, done: v => v.foundHidden >= 4 },
      { icon: '⏱', text: '10일 안에 유행 통제하기', met: v => (v.controlDay != null ? v.controlDay : v.day) <= 10, failed: v => v.day > 10 && (v.controlDay == null || v.controlDay > 10) },
    ],
    quiz: {
      q: '아무나 검사하는 것보다 접촉자를 먼저 검사하는 것이 효율적인 이유는?',
      options: ['감염자와 만난 사람 중에 감염자가 있을 가능성이 훨씬 높아서', '접촉자는 검사 비용이 싸서', '무작위 검사는 정확도가 낮아서'],
      answer: 0,
      why: '양성률(양성 ÷ 검사 수)이 높아져서, 같은 키트로 더 많은 감염자를 더 빨리 찾아낼 수 있어요.',
    },
  },
  {
    id: 'family',
    role: 'citizen',
    title: '시나리오 3. 우리 집 지키기',
    mission: '15일 동안 우리 집을 지켜요! 우리 집의 R을 1보다 작게 만들고, 일상 점수도 지켜야 해요.',
    eta: '15일 · 약 4분',
    how: '😷 🏠 🛌 세 가지를 켜고 끄며 R의 어떤 숫자가 바뀌는지 보세요. 그리고 "다음 날로"를 눌러요.',
    maxDays: 15,
    params: { p: 0.34, severe: 0.25, beds: 3 },
    intro: [
      {
        say: '마을에 병이 돌기 시작했다네. 노랗게 반짝이는 집이 자네네 집이야. 병은 한 사람이 평균 몇 명에게 옮기느냐, 즉 R에 따라 퍼지기도 하고 사라지기도 하지.',
        mood: 'worry', target: '#village',
      },
      {
        say: '자네가 할 일은 우리 집의 R을 1보다 작게 만드는 거라네. 마스크, 집에만 있기, 아프면 쉬기를 켜고 끄면서 R의 숫자가 어떻게 변하는지 잘 보게.',
        target: '#cit-panel',
        learn: 'R은 접촉 수 × 전파 확률 × 전파 가능 기간입니다. 셋 중 하나만 줄여도 R이 줄어듭니다.',
      },
      {
        say: '그런데 집에만 있으면 일상 점수가 크게 줄어든다네. 병을 막는 것과 일상을 지키는 것 사이에서 균형을 잡아 보게!',
        target: '#cit-life',
      },
    ],
    goals: [
      { icon: '🏠', text: '가족 감염자 1명 이하', met: v => familyInfected(v) <= 1, failed: v => familyInfected(v) > 1 },
      { icon: '🎒', text: '일상 점수 40 이상', met: v => v.life >= 40, failed: v => v.isOver() && v.life < 40 },
      { icon: '🔻', text: '우리 집 평균 R 1 미만', met: v => v.rDays > 0 && v.rSum / v.rDays < 1, failed: v => v.rDays >= 3 && v.rSum / v.rDays >= 1 },
    ],
    quiz: {
      q: 'R = 접촉 수 × 전파 확률 × 전파 가능 기간 에서, 마스크가 줄여 주는 것은?',
      options: ['접촉 수', '전파 확률', '전파 가능 기간'],
      answer: 1,
      why: '마스크는 한 번 만날 때 병이 옮을 확률(전파 확률)을 낮춰요. 집에 머물기는 접촉 수를, 아프면 쉬기는 전파 가능 기간을 줄여요.',
    },
  },
  {
    id: 'beds',
    role: 'medic',
    title: '시나리오 4. 병상 전쟁',
    mission: '15일 동안 중증 환자를 살려요! 병상을 위험이 큰 환자에게 먼저 주고, 병상을 늘려야 해요.',
    eta: '15일 · 약 4분',
    how: '🆘 환자 목록에서 🛏 입원을 누르고, 예산으로 병상을 늘려요. 그리고 "다음 날로"를 눌러요.',
    maxDays: 15, bedLimit: 5,
    // 중증 환자가 많은 병. 병상이 없으면 매일 사망 위험이 쌓이고, 노인은 위험이 2배
    params: { p: 0.30, severe: 0.35, beds: 3, elderMult: 2, dayRiskBed: 0.01, dayRiskNoBed: 0.07, deathBed: 0, deathNoBed: 0 },
    intro: [
      {
        say: '병원이 환자로 가득 차고 있다네! 중증 환자는 병상이 있어야 살 가능성이 높은데, 병상은 겨우 3개뿐이야.',
        mood: 'worry', target: '#village',
      },
      {
        say: '자네는 의료진이야. 오른쪽 목록에서 환자를 골라 🛏 입원시키게. 병상이 없는 중증 환자는 매일 사망 위험이 쌓이고, 노인은 위험이 두 배라네.',
        target: '#med-panel',
        learn: '의료 용량: 병원이 동시에 치료할 수 있는 환자 수에는 한계가 있고, 넘으면 치료받지 못하는 중증 환자가 생겨 사망이 늘어납니다.',
      },
      {
        say: '병상은 예산으로 늘릴 수 있지만 예산도 한정되어 있다네. 누구를 먼저 입원시킬지, 병상을 언제 늘릴지 잘 판단하게!',
        target: '#med-beds',
      },
    ],
    goals: [
      { icon: '💀', text: '사망자 1명 이하', met: v => v.count(D) <= 1, failed: v => v.count(D) > 1 },
      { icon: '🛏', text: '중증 환자가 병상보다 많았던 날 5일 이하', met: v => v.bedShortDays <= 5, failed: v => v.bedShortDays > 5 },
      { icon: '🧓', text: '노인 환자 사망 0명', met: v => elderDeaths(v) === 0, failed: v => elderDeaths(v) > 0 },
    ],
    quiz: {
      q: '병상이 모자랄 때 먼저 입원시켜야 하는 사람은?',
      options: ['병상이 없을 때 위험이 더 큰 환자(예: 노인)', '가장 먼저 도착한 환자만', '증상이 가장 가벼운 환자'],
      answer: 0,
      why: '병상이 모자랄 때는 병상이 없으면 위험이 더 커지는 환자에게 먼저 병상을 주는 것이 사망을 줄여요. 이렇게 우선순위를 정하는 것을 트리아지(환자 분류)라고 해요.',
    },
  },
];

// 목표 한 줄 표시: ✅ 달성이 확정됨(done), ❌ 이미 실패, 🟢 아직 가능(진행 중)
// done이 없는 목표는 끝나 봐야 알 수 있으므로 ✅가 나오지 않는다
function goalChip(g, v) {
  const done = !!(g.done && g.done(v)), failed = !done && g.failed(v);
  return `<span class="goal ${done ? 'done' : failed ? 'fail' : 'ok'}">${done ? '✅' : failed ? '❌' : '🟢'} ${g.icon} ${g.text}</span>`;
}

// 방금 달성이 확정된 목표가 있으면 알려 준다 (한 번씩만)
function checkGoalProgress(v) {
  if (!activeMode()) return;
  for (const g of currentScenario().goals) {
    if (g.done && g.done(v) && !v.goalsDone.has(g.text)) {
      v.goalsDone.add(g.text);
      if (v.day > 0) showToast(`🎉 목표 달성! ${g.icon} ${g.text}`);
    }
  }
}

// 지금 고른 역할에 맞는 시나리오
function currentScenario() {
  return SCENARIOS.find(s => currentRole && s.role === currentRole.key) || SCENARIOS[0];
}
