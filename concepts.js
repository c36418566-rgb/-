// 개념 도감: 게임 중 상황을 만나면 해금되고, 확인 문제를 맞히면 ⭐(완전 이해)가 된다
// 상태는 브라우저에 저장된다: { 개념id: 'seen' | 'mastered' }
const CONCEPTS = [
  {
    id: 'triage', name: '트리아지 (환자 분류)',
    short: '환자는 많은데 병상과 의료 자원이 모자랄 때, 위험이 더 큰 환자를 먼저 치료하도록 우선순위를 정하는 것.',
    example: '병상을 기다리는 노인 환자를 먼저 입원시키는 선택이 트리아지예요. 병상을 돌려쓰는 것도 같은 생각이에요.',
    hint: '병상이 모자라는데 기다리는 환자가 여럿일 때 만날 수 있어요.',
  },
  {
    id: 'rfactors', name: '전파를 정하는 세 요소',
    short: '병이 퍼지는 정도 R은 접촉 수, 전파 확률, 전파 가능 기간을 곱한 값이다. 셋 중 하나만 줄여도 R이 줄어든다.',
    formula: 'R = 접촉 수 × 전파 확률 × 전파 가능 기간',
    example: '마스크는 전파 확률을, 집에 머물기는 접촉 수를, 아프면 쉬기는 전파 가능 기간을 줄여요.',
    hint: '시민 모드에서 마스크, 집에만 있기, 아프면 쉬기를 켜 보면 만날 수 있어요.',
  },
  {
    id: 'closecontact', name: '밀접 접촉과 감염 위험',
    short: '감염자와 접촉했다고 모두 감염되는 것은 아니다. 같은 집에서 지내는 것처럼 접촉이 길고 잦을수록 감염 위험이 높아서, 접촉자 추적에서는 위험도가 높은 사람부터 검사한다.',
    example: '접촉자 목록에서 "같은 집에서 지냄"은 위험 높음, "최근 한 번 만남"은 위험 낮음이에요.',
    hint: '접촉자를 검사했는데 음성이 나오면 만날 수 있어요.',
  },
  {
    id: 'iceberg', name: '빙산의 일각 (숨은 감염자)',
    short: '증상이 있어 눈에 보이는 환자는 전체 감염자의 일부일 뿐이다. 증상이 없거나 아직 나타나지 않은 감염자가 훨씬 많을 수 있다.',
    example: '역학조사관 모드에서 검사하기 전의 사람들은 모두 건강해 보이지만, 그중 일부는 이미 감염자예요.',
    hint: '증상이 없는 감염자를 검사로 찾아내면 만날 수 있어요.',
  },
  {
    id: 'positivity', name: '양성률',
    short: '검사한 사람 중 양성이 나온 비율. 검사 대상을 잘 고를수록 높아진다.',
    formula: '양성률 = 양성 수 ÷ 검사 수 × 100',
    example: '아무나 검사하면 양성률이 낮고, 감염자와 접촉한 사람을 골라 검사하면 높아져요.',
    hint: '검사를 10번 이상 하면 만날 수 있어요.',
  },
  {
    id: 'compartment', name: '구획 모형 (SEIR 계열)',
    short: '사람을 병의 진행 상태별 칸(구획)으로 나누고, 시간이 지나며 각 칸의 인원이 어떻게 옮겨 가는지 계산하는 모형.',
    formula: '건강(S) → 잠복(E) → 감염(I) → 회복(R)   (이 게임은 E를 E1·E2로, I를 경증·중증으로 더 나눔)',
    example: '구획 모형 그림의 상자가 구획이고, 화살표가 이동이에요. 화살표 위 숫자(기간, 비율)가 이동 규칙입니다.',
    hint: '구획 모형 그림의 상자를 눌러 보면 만날 수 있어요.',
  },
  {
    id: 'presym', name: '증상 전 전파',
    short: '감염됐지만 아직 증상이 없는 사람이 다른 사람에게 병을 옮기는 것.',
    example: '이 게임의 보라색 단계(E2)가 바로 그 시기예요. 겉으로는 멀쩡해서 아무도 모릅니다.',
    hint: '첫 증상자가 나타나면 만날 수 있어요.',
  },
  {
    id: 'incubation', name: '잠복기', figure: true,
    short: '감염된 뒤 증상이 나타나기까지의 시간. 잠재기(E1)와 증상 전 전파 시기(E2)를 합친 시간이에요.',
    formula: '잠복기 = 잠재기(E1) + 증상 전 전파 기간(E2)',
    example: '주황색(E1)과 보라색(E2)을 합친 기간이에요. 증상이 나타나면 잠복기가 끝나요.',
    hint: '게임 2일째에 나오는 "용어 풀이"에서 만날 수 있어요.',
  },
  {
    id: 'latent', name: '잠재기', figure: true,
    short: '감염된 뒤 남에게 병을 옮길 수 있게 되기까지의 시간. 이 시기에는 감염됐어도 전파하지 못해요.',
    formula: '잠재기 = E1 기간 (잠재기 ≤ 잠복기)',
    example: '주황색(E1)이에요. 몸속에서 병원체가 아직 충분히 늘지 않아서 남에게 옮기지 못해요.',
    hint: '게임 2일째에 나오는 "용어 풀이"에서 만날 수 있어요.',
  },
  {
    id: 'infectious', name: '감염 가능 기간', figure: true,
    short: '남에게 병을 옮길 수 있는 기간. 증상이 나타나기 전부터 시작해서 회복할 때까지 이어질 수 있어요.',
    formula: '감염 가능 기간 = 증상 전 전파(E2) + 증상이 있는 시기',
    example: '보라색(E2)부터 빨간색(증상 시기)까지예요. 잠복기가 잠재기보다 길면(E2가 있으면) 증상이 없어도 옮길 수 있어요.',
    hint: '게임 2일째에 나오는 "용어 풀이"에서 만날 수 있어요.',
  },
  {
    id: 'r0', name: 'R0와 Rt (재생산수)',
    short: '감염자 1명이 평균 몇 명에게 병을 옮기는지. R0는 면역자가 없을 때, Rt는 지금 시점의 값.',
    formula: 'R = 전파 확률 × 접촉 수 × 전파 가능 기간.   R > 1 이면 확산, R < 1 이면 소멸',
    example: '브리핑의 "실제 R0"가 회복한 환자 1명이 실제로 옮긴 평균 수예요.',
    hint: '환자가 몇 명 회복하면 만날 수 있어요.',
  },
  {
    id: 'trace', name: '접촉자 추적과 검사',
    short: '감염자와 접촉한 사람을 찾아 검사하고 격리해서, 눈에 보이지 않는 전파를 끊는 방법.',
    example: '🔍와 🧪 카드가 이 방법이에요. 🔒가 붙은 사람이 찾아내 격리한 사람입니다.',
    hint: '접촉자 추적이나 검사 정책을 켜면 만날 수 있어요.',
  },
  {
    id: 'herd', name: '집단면역',
    short: '충분히 많은 사람이 면역을 가지면, 면역이 없는 사람도 간접적으로 보호되는 현상.',
    formula: '집단면역 임계치 = 1 − 1 / R0   (예: R0 = 4 이면 75%)',
    example: '백신으로 면역자가 늘면 감염자가 만나는 사람 중 걸릴 수 있는 사람이 줄어듭니다.',
    hint: '백신 접종을 하면 만날 수 있어요.',
  },
  {
    id: 'capacity', name: '의료 용량과 정점 낮추기',
    short: '병원이 동시에 치료할 수 있는 환자 수에는 한계가 있다. 환자가 몰리는 정점을 낮추고 늦춰서 그 한계 아래로 유지하는 것.',
    example: '병상이 가득 차면 입원하지 못한 중증 환자의 사망 위험이 8배(5% → 40%)가 돼요.',
    hint: '병상이 거의 찼을 때 만날 수 있어요.',
  },
  {
    id: 'cfr', name: '치명률',
    short: '병에 걸린 사람 중 사망한 사람의 비율.',
    formula: '치명률 = 사망자 ÷ 감염자 × 100',
    example: '인구 전체가 아니라 "감염된 사람"이 기준이에요. 의료 용량이 부족하면 치명률이 올라갑니다.',
    hint: '첫 사망자가 나오면 만날 수 있어요.',
  },
  {
    id: 'compliance', name: '순응도 (방역 피로)',
    short: '시민이 방역 수칙을 얼마나 잘 따르는지. 불편한 정책을 오래 유지하면 떨어져서 정책 효과가 줄어든다.',
    example: '순응도가 낮아지면 마스크를 안 쓰는 사람과 학교에 가는 아이가 늘어나요.',
    hint: '순응도가 많이 떨어지면 만날 수 있어요.',
  },
  {
    id: 'costeffect', name: '비용과 효과',
    short: '모든 정책에는 돈과 불편이라는 비용이 든다. 효과가 큰 정책을 골라 알맞은 때에 쓰고, 필요 없어지면 끄는 것이 중요하다.',
    example: '모든 정책을 항상 켜 두면 예산이 바닥나 정작 필요할 때 아무것도 못 해요.',
    hint: '예산이 줄어들면 만날 수 있어요.',
  },
];

const CONCEPT_KEY = 'concepts';

// 감염 후 시간 흐름 그림: 잠재기, 잠복기, 감염 가능 기간이 어디에서 어디까지인지 한눈에 보여 준다
function timelineFigure(p) {
  const { e1, e2, ill } = p, col = (n, w) => `minmax(${w}px, ${Math.max(n, 0.01)}fr)`;
  return `<div class="tl" style="grid-template-columns:${col(e1, 78)} ${col(e2, 78)} ${col(ill, 96)}">
    <div class="seg s1"><b>잠재기</b><small>전파 못 함<br>${e1}일 (E1)</small></div>
    <div class="seg s2"><b>증상 전 전파</b><small>증상은 없는데<br>옮길 수 있음 ${e2}일 (E2)</small></div>
    <div class="seg s3"><b>증상이 있는 시기</b><small>${ill}일</small></div>
    <div class="br b1" style="grid-column:1 / 3"><span>잠복기 = ${e1 + e2}일</span><small>감염 → 증상이 나타날 때까지</small></div>
    <div class="br b2" style="grid-column:1 / 2"><span>잠재기 = ${e1}일</span><small>감염 → 전파 시작까지</small></div>
    <div class="br b3" style="grid-column:2 / 4"><span>감염 가능 기간 = ${e2 + ill}일</span><small>남에게 옮길 수 있는 기간</small></div>
  </div>`;
}

function conceptState() {
  try { return JSON.parse(localStorage.getItem(CONCEPT_KEY)) || {}; } catch (e) { return {}; }
}

// level: 'seen' 또는 'mastered'. 이미 더 높은 단계면 내리지 않는다
function markConcept(id, level) {
  const st = conceptState();
  if (st[id] === 'mastered' || (st[id] === 'seen' && level === 'seen')) return;
  st[id] = level;
  localStorage.setItem(CONCEPT_KEY, JSON.stringify(st));
  updateCodexButton();
}

function updateCodexButton() {
  const st = conceptState(), seen = Object.keys(st).length;
  $('btn-codex').textContent = `📖 개념 도감 (${seen}/${CONCEPTS.length})`;
}

function showCodex() {
  const st = conceptState();
  const mastered = Object.values(st).filter(x => x === 'mastered').length;
  $('codex-sub').textContent = `발견 ${Object.keys(st).length}/${CONCEPTS.length} · ⭐ 완전 이해 ${mastered}`;
  $('codex-cards').innerHTML = CONCEPTS.map(c => {
    const s = st[c.id];
    if (!s) return `<div class="ccard locked"><b>🔒 ???</b><p>${c.hint}</p></div>`;
    return `<div class="ccard ${s}"><b>${s === 'mastered' ? '⭐ ' : ''}${c.name}</b>
      <p>${c.short}</p>
      ${c.formula ? `<code>${c.formula}</code>` : ''}
      ${c.figure ? timelineFigure(village.params) : ''}
      <small>🎮 ${c.example}</small>
      ${EVENTS.some(e => e.concept === c.id) ? `<button class="mini" data-q="${c.id}">❓ 문제 풀어 보기 (선택)${s === 'mastered' ? '' : ' · 맞히면 ⭐'}</button>` : ''}</div>`;
  }).join('');
  $('codex').hidden = false;
}

$('btn-codex').onclick = showCodex;
// 도감 카드의 ❓ 버튼: 그 개념의 확인 문제를 연다 (풀고 싶을 때만)
$('codex-cards').onclick = ev => {
  const id = ev.target && ev.target.dataset && ev.target.dataset.q;
  const e = id && EVENTS.find(x => x.concept === id);
  if (!e) return;
  $('codex').hidden = true;
  showEvent(e, village);
};
$('codex-close').onclick = () => { $('codex').hidden = true; };
