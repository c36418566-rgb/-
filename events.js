// 스토리 이벤트: 게임 중 상황이 되면 이장님이 개념을 상황에 연결해 설명하고, 확인 문제를 낸다.
// 이벤트는 한 판에 한 번씩만 나오고, 게임 수치(예산 등)에는 영향을 주지 않는다
const EVENTS = [
  {
    id: 'beds-short', modes: ['policy'], concept: 'capacity', mood: 'worry',
    when: v => v.waiting() > 0,
    say: v => `병원에 자리가 모자라서 입원하지 못한 중증 환자가 ${v.waiting()}명 생겼다네! 우리 병원의 병상은 ${v.bedCap()}개인데 중증 환자가 ${v.count(I2)}명이거든. 이렇게 중증 환자가 병상 수보다 많아지는 것을 "병상이 모자란다"고 한다네. 입원하지 못한 환자는 집에서 앓다가 목숨이 위험해질 수 있지.`,
    quizzes: [
      {
        q: '"병상이 모자란다"는 말은 무슨 뜻일까요?',
        options: ['중증 환자가 병상 수보다 많아서 일부가 입원하지 못하는 것', '병원에 의사가 한 명도 없는 것', '병상이 너무 많아서 빈 침대가 남는 것'], answer: 0,
        why: '병상(침대)은 한정되어 있어서, 중증 환자가 그보다 많으면 입원하지 못하는 사람이 생겨요. 이때 사망 위험이 훨씬 커져요.',
      },
      {
        q: '병상이 모자랄 때 쓸 수 있는 방법으로 알맞은 것은?',
        options: ['감염을 늦춰서 환자가 한꺼번에 몰리지 않게 하거나, 병상을 늘린다', '병상이 모자란 건 어쩔 수 없으니 그대로 둔다', '중증 환자가 보이지 않도록 병원 문을 닫는다'], answer: 0,
        why: '환자가 한꺼번에 몰리는 정점을 낮추거나(정책), 병상을 늘리면(병상 증설 카드) 입원하지 못하는 환자를 줄일 수 있어요.',
      },
    ],
  },
  {
    id: 'terms', modes: ['policy', 'epi'], concept: 'incubation', also: ['latent', 'infectious'], masterAll: true, mood: 'normal',
    when: v => v.day >= 2,
    say: () => '잠깐, 헷갈리기 쉬운 말을 정리해 주겠네! 병에 걸리면 아래 그림처럼 시간이 차례로 지나간다네. 잠복기, 잠재기, 감염 가능 기간은 서로 다른 말이야. 그림을 잘 보고 아래 문제를 풀어 보게.',
    figure: v => timelineFigure(v.params) + `<ul class="terms">
      <li><b>잠복기</b>: 감염된 뒤 <u>증상이 나타날 때까지</u>의 시간 (잠재기 + 증상 전 전파 시기)</li>
      <li><b>잠재기</b>: 감염된 뒤 <u>남에게 옮길 수 있게 될 때까지</u>의 시간. 이때는 전파를 못 해요.</li>
      <li><b>감염 가능 기간</b>: <u>남에게 옮길 수 있는</u> 기간 (증상 전 전파 시기 + 증상이 있는 시기)</li>
      <li>💡 <b>잠복기가 잠재기보다 길면</b>, 그 차이만큼은 증상이 없는데도 옮길 수 있어요 → <b>증상 전 전파</b></li></ul>`,
    quizzes: [
      {
        q: '감염된 뒤 증상이 나타나기까지의 시간을 무엇이라고 할까요?',
        options: ['잠복기', '잠재기', '감염 가능 기간'], answer: 0,
        why: '증상이 나타날 때까지의 시간이 잠복기예요. 그림에서 주황색과 보라색을 합친 부분이에요.',
      },
      {
        q: '감염됐지만 아직 남에게 병을 옮기지 못하는 시기(주황색, E1)를 무엇이라고 할까요?',
        options: ['잠재기', '잠복기', '회복기'], answer: 0,
        why: '전파가 시작되기 전까지의 시간이 잠재기예요. 잠재기에는 감염됐어도 남에게 옮기지 못해요.',
      },
      {
        q: '증상은 없지만 남에게 옮길 수 있는 시기(보라색, E2)에 대한 설명으로 맞는 것은?',
        options: ['잠복기의 뒷부분이면서 감염 가능 기간에 속한다', '잠재기에 속해서 전파하지 못한다', '증상이 있는 시기라서 곧바로 격리된다'], answer: 0,
        why: '아직 증상이 없으니 잠복기이고, 이미 옮길 수 있으니 감염 가능 기간이에요. 그래서 눈에 안 보이는 전파가 일어나요.',
      },
      {
        q: '잠복기가 5일이고 잠재기가 2일인 병에서, 증상은 없는데 남에게 옮길 수 있는 기간은 며칠일까요?',
        options: ['3일', '5일', '2일', '7일'], answer: 0,
        why: '증상 전 전파 기간 = 잠복기 − 잠재기 = 5 − 2 = 3일이에요. 잠복기가 잠재기보다 길수록 증상 전 전파가 길어요.',
      },
    ],
  },
  {
    id: 'med-full', modes: ['medic'], concept: 'capacity', mood: 'worry',
    when: v => v.bedsUsed() >= v.bedCap() && v.waiting() > 0,
    say: v => `병상이 가득 찼는데 기다리는 중증 환자가 ${v.waiting()}명이나 있다네! 병상이 없으면 매일 위험이 쌓이지. 병원이 한꺼번에 치료할 수 있는 환자 수에는 한계가 있다는 걸 뼈저리게 느끼겠구먼.`,
    quiz: {
      q: '병상이 모자랄 때 사망이 늘어나는 이유는?',
      options: ['치료받지 못하는 중증 환자가 생겨서', '병이 더 독해져서', '환자 수가 줄어서'],
      answer: 0,
      why: '의료 용량(병상)을 넘는 환자는 제때 치료받지 못해서 사망 위험이 커져요.',
    },
  },
  {
    id: 'med-triage', modes: ['medic'], concept: 'triage', mood: 'normal',
    when: v => v.bedsUsed() >= v.bedCap() && v.state.some((s, i) => s === I2 && !v.inBed[i] && v.role[i] === 'elder'),
    say: () => '병상은 모자라고 기다리는 환자는 여럿이라네. 이럴 때는 누구를 먼저 입원시킬지 정해야 해. 병상이 없을 때 위험이 더 큰 환자, 그러니까 노인을 먼저 챙기는 게 좋지. 병상 안의 환자와 바꿔 줄 수도 있다네.',
    quiz: {
      q: '병상이 모자랄 때 먼저 입원시켜야 하는 사람은?',
      options: ['병상이 없을 때 위험이 더 큰 환자(예: 노인)', '가장 먼저 도착한 환자만', '증상이 가장 가벼운 환자'],
      answer: 0,
      why: '병상이 모자랄 때 위험이 더 큰 환자에게 먼저 병상을 주면 사망이 줄어요. 이런 우선순위 정하기를 트리아지라고 해요.',
    },
  },
  {
    id: 'cit-sick', modes: ['citizen'], concept: 'rfactors', mood: 'worry',
    when: v => familySick(v) > 0,
    say: () => '우리 가족 중에 아픈 사람이 생겼구먼. 아프면 집에서 쉬는 게 중요하다네. 쉬지 않고 나다니면 병을 옮길 수 있는 기간이 길어지지.',
    quiz: {
      q: '아파도 쉬지 않고 학교나 직장에 가면 늘어나는 것은?',
      options: ['병을 옮길 수 있는 기간(전파 가능 기간)', '마스크의 효과', '한 번 만날 때의 전파 확률 감소'],
      answer: 0,
      why: '증상이 나타난 뒤에도 나다니면 병을 옮길 수 있는 기간이 길어져서 R이 커져요.',
    },
  },
  {
    id: 'epi-negative', modes: ['epi'], concept: 'closecontact', mood: 'normal',
    when: v => v.negTraced >= 1,
    say: () => '접촉자인데 음성이 나왔구먼. 너무 실망하지 말게! 접촉했다고 모두 감염되는 건 아니라네. 같이 사는 가족처럼 오래, 자주 만난 사람일수록 위험이 높고, 한 번 스친 사람은 위험이 낮지. 그래서 위험도가 높은 사람부터 검사하는 거라네.',
    quiz: {
      q: '접촉자 중에서 감염 위험이 가장 높은 사람은?',
      options: ['같은 집에서 매일 함께 지내는 가족', '길에서 한 번 스친 사람', '접촉한 적이 전혀 없는 사람'],
      answer: 0,
      why: '접촉의 시간과 횟수가 많을수록 감염 위험이 높아요. 그래서 접촉자 추적에서는 위험도가 높은 사람부터 검사해요.',
    },
  },
  {
    id: 'epi-hidden', modes: ['epi'], concept: 'iceberg', also: ['presym'], mood: 'worry',
    when: v => v.foundHidden >= 1,
    say: v => {
      const hidden = v.count(E1) + v.count(E2), shown = v.count(I1) + v.count(I2);
      return `방금 찾은 사람은 아무 증상이 없는데도 양성이라네! 지금 마을에는 이런 숨은 감염자가 ${hidden}명이나 있고, 증상이 나타난 환자는 ${shown}명뿐이야. 눈에 보이는 환자는 빙산의 일각이라네.`;
    },
    quiz: {
      q: '증상이 있는 환자만 세면 실제 감염자 수는 어떻게 될까요?',
      options: ['실제보다 적게 센 것이다', '정확히 같다', '실제보다 많이 센 것이다'],
      answer: 0,
      why: '증상이 없거나 아직 나타나지 않은 감염자(E1·E2)는 보이지 않아서, 증상자만 세면 실제보다 적게 세게 돼요.',
    },
  },
  {
    id: 'epi-trace', modes: ['epi'], concept: 'trace', mood: 'normal',
    when: v => v.traceLinks.length > 0,
    say: () => '접촉자 추적을 시작했구먼! 확진자가 만난 사람들이 선으로 이어졌지? 이 선이 바로 감염 경로라네. 선을 따라가면 아직 증상이 없는 사람까지 찾을 수 있지.',
    quiz: {
      q: '접촉자 추적으로 얻을 수 있는 가장 큰 이점은?',
      options: ['증상이 없는 접촉자를 증상 전에 찾아 격리할 수 있다', '환자의 병이 빨리 낫는다', '검사 키트가 늘어난다'],
      answer: 0,
      why: '증상이 나타나기를 기다리지 않고 접촉자를 먼저 찾으면, 숨은 전파를 끊을 수 있어요.',
    },
  },
  {
    id: 'epi-positivity', modes: ['epi'], concept: 'positivity', mood: 'normal',
    when: v => v.tests >= 10,
    say: v => `지금까지 ${v.tests}번 검사해서 양성이 ${v.positives}명, 양성률은 ${Math.round(v.positives / v.tests * 100)}%라네. 아무나 검사하면 양성률이 낮고, 접촉자를 골라 검사하면 높아지지.`,
    quiz: {
      q: '양성률을 높이려면 어떻게 해야 할까요?',
      options: ['감염자와 접촉했을 가능성이 높은 사람을 먼저 검사한다', '마을 사람을 무작위로 검사한다', '증상이 있는 사람은 검사하지 않는다'],
      answer: 0,
      why: '감염 가능성이 높은 사람을 골라 검사하면 같은 키트로 더 많은 양성을 찾아내요.',
    },
  },
  {
    id: 'compartment', concept: 'compartment', mood: 'normal',
    when: v => v.day >= 1,
    say: () => '마을 사람들을 잘 보게. 병이 진행되는 단계에 따라 색이 달라지고 있지? 이렇게 사람을 상태별 칸(구획)으로 나누고, 칸 사이를 오가는 인원을 세는 방법이 구획 모형이라네. 아래 그림의 상자를 눌러 보면 그 구획 사람들이 지도에서 반짝인다네.',
    quiz: {
      q: '구획 모형에서 "구획"이란 무엇일까요?',
      options: ['사람을 병의 진행 상태별로 나눈 칸', '마을을 집 단위로 나눈 구역', '병원의 병상을 나눈 칸'],
      answer: 0,
      why: '구획 모형은 사람을 건강, 잠복, 감염, 회복 같은 상태별로 나누고, 상태 사이를 이동하는 규칙으로 유행을 계산해요.',
    },
  },
  {
    id: 'first-symptom', concept: 'presym', also: ['incubation'], mood: 'worry',
    when: v => v.count(I1) + v.count(I2) >= 1,
    say: v => {
      const pre = v.preShare();
      const stat = pre === null ? '' : ` 지금까지 일어난 전파의 ${Math.round(pre * 100)}%가 증상이 나타나기 전에 일어났다네.`;
      return `${v.day}일째, 열이 난다는 환자가 처음 나왔다네. 그런데 이 병은 증상이 나타나기 전에도 옮길 수 있어.${stat} 환자가 눈에 띄었을 때는 이미 늦은 걸세.`;
    },
    quiz: {
      q: '증상이 나타난 사람만 격리하면 이 병을 막을 수 있을까요?',
      options: ['충분히 막을 수 있다. 증상자가 전파의 전부이니까', '부족하다. 증상이 나타나기 전에 이미 전파가 일어나니까', '아무 효과가 없다'],
      answer: 1,
      why: '증상 전(E2)에도 전파가 일어나므로 증상 후 격리만으로는 이미 일어난 전파를 막지 못해요. 마스크, 검사, 접촉자 추적이 필요한 이유입니다.',
    },
  },
  {
    id: 'first-trace', concept: 'trace', mood: 'normal',
    when: v => !!(v.policy.trace || v.policy.test),
    say: () => '검사와 추적을 시작했구먼! 환자와 만난 사람을 찾아내 격리하면 증상이 없는 전파자도 끊을 수 있다네. 다만 시민이 협조해야 제대로 되지. 순응도가 낮으면 찾아내는 비율도 줄어든다네.',
    quiz: {
      q: '접촉자 추적이 증상 전 전파에 효과적인 이유는?',
      options: ['증상이 없어도 환자와 접촉한 사람을 찾아 미리 격리하기 때문에', '환자가 빨리 낫도록 돕기 때문에', '학교를 닫는 것과 같은 효과라서'],
      answer: 0,
      why: '증상이 나타나기를 기다리지 않고, 감염자와 접촉한 사람을 먼저 찾아 격리하므로 숨은 전파를 끊을 수 있어요.',
    },
  },
  {
    id: 'rt-known', concept: 'r0', mood: 'normal',
    when: v => v.finished.length >= 3,
    say: v => {
      const r = v.measuredR();
      return `회복한 환자들을 살펴보니 한 명이 평균 ${r.toFixed(1)}명에게 병을 옮겼다네. 이 숫자가 R일세. ${r > 1 ? '1보다 크니 이 병은 아직 퍼지고 있어.' : '1보다 작으니 이 병은 줄어들고 있어.'}`;
    },
    quiz: {
      q: 'R이 0.8이라면 앞으로 환자 수는 어떻게 될까요?',
      options: ['점점 더 빠르게 늘어난다', '서서히 줄어든다', '그대로 유지된다'],
      answer: 1,
      why: 'R이 1보다 작으면 환자 한 명이 한 명보다 적게 옮기므로, 세대가 지날수록 환자가 줄어요.',
    },
  },
  {
    id: 'beds-high', concept: 'capacity', mood: 'worry',
    when: v => v.bedCap() > 0 && v.bedsUsed() >= Math.max(1, Math.round(v.bedCap() * 0.7)),
    say: v => `병상이 ${v.bedsUsed()}/${v.bedCap()}개나 찼다네! 환자가 한꺼번에 몰리면 살릴 수 있는 사람도 놓치게 되지. 환자 수를 줄이는 것만큼, 몰리는 시점(정점)을 낮추고 늦추는 것도 중요하네.`,
    quiz: {
      q: '환자가 몰리는 정점을 낮추고 늦추면 좋은 이유는?',
      options: ['병원이 감당할 수 있는 한도 안에서 환자를 치료할 수 있어서', '정점이 높을수록 병이 빨리 끝나서', '환자 수가 반드시 0이 되어서'],
      answer: 0,
      why: '총 환자 수가 같더라도 시간에 걸쳐 나뉘면 병상이 모자라지 않아 중증 환자를 살릴 수 있어요.',
    },
  },
  {
    id: 'first-death', concept: 'cfr', mood: 'worry',
    when: v => v.count(D) >= 1,
    say: v => {
      const infected = v.size - v.count(S) - v.count(V), d = v.count(D);
      return `첫 사망자가 나왔다네… 안타깝구먼. 지금까지 감염된 ${infected}명 중 ${d}명이 세상을 떠났으니 치명률은 ${Math.round(d / infected * 100)}%일세.`;
    },
    quiz: {
      q: '치명률을 구하는 식은?',
      options: ['사망자 ÷ 감염자', '사망자 ÷ 마을 전체 인구', '회복자 ÷ 감염자'],
      answer: 0,
      why: '치명률은 병에 걸린 사람 중 사망한 사람의 비율이에요. 인구 전체가 기준이 아닙니다.',
    },
  },
  {
    id: 'low-compliance', concept: 'compliance', mood: 'worry',
    when: v => v.complianceOn && v.compliance < 50,
    say: v => `주민들이 슬슬 지쳐 가고 있다네. 불편한 정책을 오래 켜 두면 규칙을 안 지키는 사람이 늘어서 같은 정책도 효과가 떨어지지. 지금은 정책 효과가 ${Math.round(v.strength() * 100)}%밖에 안 나온다네.`,
    quiz: {
      q: '같은 정책의 효과가 시간이 지나면서 떨어지는 가장 알맞은 이유는?',
      options: ['시민이 지쳐서 따르는 사람이 줄어서', '병이 점점 약해져서', '정책이 저절로 사라져서'],
      answer: 0,
      why: '방역 피로로 순응도가 떨어지면 마스크를 안 쓰거나 모임에 나가는 사람이 늘어 정책 효과가 줄어요.',
    },
  },
  {
    id: 'vaccine-used', concept: 'herd', mood: 'happy',
    when: v => v.vaccineUsed,
    say: v => {
      const { contacts, e2, ill, sympContact, p } = v.params, r = p * contacts * (e2 + ill * sympContact);
      const need = r > 1 ? `이 병의 R이 약 ${r.toFixed(1)}이니 집단면역에 필요한 면역 비율은 약 ${Math.round((1 - 1 / r) * 100)}%라네.` : '';
      return `백신으로 마을 사람의 30%쯤이 면역을 얻었다네. 면역을 가진 사람이 충분히 많아지면, 맞지 않은 사람도 함께 지켜진다네. ${need}`;
    },
    quiz: {
      q: 'R0가 4인 병의 집단면역 임계치(1 − 1/R0)는 얼마일까요?',
      options: ['25%', '75%', '90%'],
      answer: 1,
      why: '1 − 1/4 = 0.75, 즉 75%예요. R0가 클수록 더 많은 사람이 면역을 가져야 해요.',
    },
  },
  {
    id: 'budget-low', concept: 'costeffect', mood: 'worry',
    when: v => v.budgetLimit !== null && !v.bankrupt && v.budget() < 30,
    say: v => `예산이 ${v.budget()}밖에 남지 않았다네. 비싼 정책을 오래 켜 둘수록 정작 필요할 때 쓸 돈이 없어지지. 효과가 큰 정책을 골라서 알맞은 때에 쓰는 게 중요하네.`,
    quiz: {
      q: '예산이 한정되어 있을 때 가장 좋은 판단은?',
      options: ['비용 대비 효과가 큰 정책을 고르고, 필요 없어지면 끈다', '가능한 모든 정책을 항상 켠다', '효과는 보지 않고 가장 싼 것만 쓴다'],
      answer: 0,
      why: '정책마다 비용과 효과가 달라요. 효과를 보면서 켜고 끄는 것이 예산을 아끼는 방법이에요.',
    },
  },
];

let eventsSeen = new Set(); // 이번 판에 이미 나온 이벤트

function resetEvents() {
  eventsSeen = new Set();
}

// 지금 나와야 할 이벤트를 하나 찾는다 (정책관리자 모드에서만)
function pendingEvent(v) {
  const mode = activeMode(); // 이벤트는 역할 모드에서만, 튜토리얼 중에는 나오지 않는다
  if (!mode || story.active) return null;
  const ev = EVENTS.find(e => (e.modes || ['policy']).includes(mode) && !eventsSeen.has(e.id) && e.when(v));
  if (ev) eventsSeen.add(ev.id);
  return ev || null;
}

function showEvent(ev, v, onClose) {
  const concept = CONCEPTS.find(c => c.id === ev.concept);
  markConcept(ev.concept, 'seen');
  (ev.also || []).forEach(id => markConcept(id, 'seen'));
  const face = $('event-face'), g = face.getContext('2d');
  g.clearRect(0, 0, face.width, face.height);
  g.drawImage(portraitCanvas('mayor', ev.mood || 'normal', 88), 0, 0, face.width, face.height);
  $('event-text').textContent = ev.say(v);
  $('event-concept').innerHTML = `<b>📖 새로 만난 개념: ${concept.name}</b><br>${concept.short}` +
    (concept.formula ? `<br><code>${concept.formula}</code>` : '');
  $('event-figure').innerHTML = ev.figure ? ev.figure(v) : '';
  const quizzes = ev.quizzes || [ev.quiz];
  const box = $('event-opts');
  let qi = 0;
  const ask = () => { // qi번째 문제를 낸다 (보기는 매번 무작위로 섞는다)
    const src = quizzes[qi], quiz = shuffleOptions(src);
    $('event-q').textContent = `❓ ${quizzes.length > 1 ? `(${qi + 1}/${quizzes.length}) ` : ''}${src.q}`;
    $('event-why').textContent = '';
    $('event-next').hidden = true;
    box.innerHTML = '';
    quiz.options.forEach((text, n) => {
      const b = document.createElement('button');
      b.className = 'opt';
      b.textContent = text;
      b.onclick = () => {
        if ($('event-next').hidden === false) return;
        if (n === quiz.answer) {
          b.classList.add('right');
          const last = qi + 1 >= quizzes.length;
          if (last) {
            markConcept(ev.concept, 'mastered');
            if (ev.masterAll) (ev.also || []).forEach(id => markConcept(id, 'mastered'));
          }
          $('event-why').textContent = '⭕ 정답! ' + (last ? '⭐ 도감에 완전 이해로 기록했어요. ' : '') + src.why;
          $('event-next').textContent = last ? '계속하기 ▶' : '다음 문제 ▶';
          $('event-next').hidden = false;
        } else {
          b.classList.add('wrong');
          $('event-why').textContent = '❌ 다시 생각해 보세요.';
        }
      };
      box.appendChild(b);
    });
  };
  ask();
  $('event-next').onclick = () => {
    if (qi + 1 < quizzes.length) { qi++; ask(); return; }
    $('event').hidden = true;
    if (onClose) onClose();
  };
  $('event').hidden = false;
}

// 발견 알림: 게임을 멈추지 않는 작은 카드. 개념은 '발견함'으로 도감에 기록되고, 퀴즈는 원할 때만 푼다(❓ 버튼)
let discoveryTimer = null;

function showDiscovery(ev, v) {
  sfx('ding');
  markConcept(ev.concept, 'seen');
  (ev.also || []).forEach(id => markConcept(id, 'seen'));
  const concept = CONCEPTS.find(c => c.id === ev.concept);
  $('dc-title').textContent = `💡 방금 발견! · ${concept.name}`;
  $('dc-text').textContent = ev.say(v);
  $('dc-figure').innerHTML = ev.figure ? ev.figure(v) : '';
  $('dc-quiz').onclick = () => { $('discovery').hidden = true; showEvent(ev, v); };
  $('discovery').hidden = false;
  clearTimeout(discoveryTimer);
  discoveryTimer = setTimeout(() => { $('discovery').hidden = true; }, ev.figure ? 30000 : 18000);
}

$('dc-close').onclick = () => { $('discovery').hidden = true; };
