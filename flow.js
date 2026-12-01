// 구획 흐름도: 사람들이 병의 진행 상태(구획)를 따라 움직이는 모습을 그림으로 보여 준다
// 상자를 누르면 설명이 나오고, 지도에서 그 구획의 사람들이 강조된다
const FLOW_BOXES = [
  { s: S, id: 'S', x: 8, y: 70, w: 100, h: 52, name: '건강', sub: '감염 가능' },
  { s: E1, id: 'E1', x: 158, y: 70, w: 100, h: 52, name: '잠재기', sub: '전파 못 함' },
  { s: E2, id: 'E2', x: 308, y: 70, w: 100, h: 52, name: '증상 전', sub: '전파 가능' },
  { s: I1, id: 'I1', x: 478, y: 14, w: 100, h: 52, name: '경증', sub: '집에서 쉼' },
  { s: I2, id: 'I2', x: 478, y: 126, w: 100, h: 52, name: '중증', sub: '병상 필요' },
  { s: R, id: 'R', x: 648, y: 14, w: 100, h: 52, name: '회복', sub: '면역 생김' },
  { s: D, id: 'D', x: 648, y: 126, w: 100, h: 52, name: '사망', sub: '' },
  { s: V, id: 'V', x: 8, y: 148, w: 100, h: 40, name: '백신', sub: '' },
];

const STATE_HELP = {
  [S]: '건강한 사람 (S, Susceptible). 감염자와 접촉하면 "전파 확률"에 따라 E1이 돼요.',
  [E1]: '잠재기 (E1). 감염됐지만 아직 남에게 병을 옮기지 못하는 시기예요. 잠복기의 앞부분이에요.',
  [E2]: '증상 전 전파 시기 (E2). 증상은 아직 없지만 남에게 병을 옮길 수 있어요. 잠복기의 뒷부분이면서 감염 가능 기간이에요. 눈에 보이지 않는 전파의 주인공이에요!',
  [I1]: '경증 환자 (I1). 증상이 있어 집에서 쉬기 때문에 접촉이 줄어요.',
  [I2]: '중증 환자 (I2). 병상이 있으면 입원하고, 없으면 집에서 앓으며 사망 위험이 커져요.',
  [R]: '회복한 사람 (R, Recovered). 면역이 생겨 다시 걸리지 않아요.',
  [D]: '사망한 사람 (D). 중증 환자 중 일부가 이 구획으로 가요.',
  [V]: '백신을 맞은 사람 (V). 건강한 사람에서 곧바로 면역 상태가 되어 감염되지 않아요.',
};

const ARROW = 'marker-end="url(#arr)"';

function buildFlow() {
  const boxes = FLOW_BOXES.map(b => `
    <g class="fbox" data-state="${b.s}">
      <rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="10" fill="${COLORS[b.s]}" stroke="#2a2233" stroke-width="2"/>
      <text x="${b.x + b.w / 2}" y="${b.y + 17}" class="fname">${b.id} ${b.name}</text>
      <text x="${b.x + b.w / 2}" y="${b.y + b.h - 8}" class="fsub">${b.sub}</text>
      <text x="${b.x + b.w / 2}" y="${b.y + 34}" class="fcount" id="fc-${b.id}">0</text>
    </g>`).join('');
  $('flow-svg').innerHTML = `<defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M0,0 L10,5 L0,10 z" fill="#2a2233"/></marker></defs>
    <g class="farrows" stroke="#2a2233" stroke-width="2" fill="none">
      <line x1="108" y1="96" x2="156" y2="96" ${ARROW}/><line x1="258" y1="96" x2="306" y2="96" ${ARROW}/>
      <line x1="408" y1="86" x2="476" y2="42" ${ARROW}/><line x1="408" y1="106" x2="476" y2="150" ${ARROW}/>
      <line x1="578" y1="40" x2="646" y2="40" ${ARROW}/><line x1="578" y1="136" x2="646" y2="62" ${ARROW}/>
      <line x1="578" y1="154" x2="646" y2="154" ${ARROW}/><line x1="58" y1="122" x2="58" y2="146" ${ARROW}/>
    </g>
    <path d="M158 56 L158 50 L408 50 L408 56" stroke="#a855c7" stroke-width="2" fill="none"/>
    <text x="283" y="42" class="elabel" id="fl-incub"></text>
    <text x="133" y="136" class="elabel" id="fl-inf"></text>
    <text x="283" y="136" class="elabel" id="fl-e1"></text>
    <text x="400" y="62" class="elabel" id="fl-i1" text-anchor="end"></text>
    <text x="400" y="150" class="elabel" id="fl-i2" text-anchor="end"></text>
    <text x="613" y="32" class="elabel" id="fl-r1"></text>
    <text x="640" y="100" class="elabel" id="fl-r2" text-anchor="end"></text>
    <text x="613" y="172" class="elabel" id="fl-d"></text>
    <text x="64" y="138" class="elabel" id="fl-v" text-anchor="start"></text>${boxes}`;
  $('flow-svg').onclick = ev => {
    const g = ev.target.closest ? ev.target.closest('[data-state]') : null;
    if (g) focusState(Number(g.dataset.state));
  };
}

// 상자를 누르면 설명을 보여 주고, 지도에서 그 구획의 사람들을 강조한다 (다시 누르면 해제)
function focusState(st) {
  map.focus = map.focus === st ? null : st;
  $('flow-info').textContent = map.focus === null
    ? '상자를 눌러 보세요. 그 구획의 사람들이 지도에서 강조돼요.'
    : `${STATE_HELP[st]} (지금 ${shownCount(village, st)}명)`;
  if (map.focus !== null) markConcept('compartment', 'seen');
}

function showFlow(v) {
  for (const b of FLOW_BOXES) $('fc-' + b.id).textContent = shownCount(v, b.s) + '명';
  $('flow-unknown').hidden = !v.hideStates;
  if (v.hideStates) $('flow-unknown').textContent = `❓ 아직 상태를 모르는 사람 ${shownCount(v, -1)}명 (건강하거나, 감염됐지만 증상이 없거나, 회복한 사람이 섞여 있어요)`;
  const p = v.params, sev = Math.round(p.severe * 100);
  const txt = (id, t) => { $(id).textContent = t; };
  txt('fl-incub', `잠복기 ${p.e1 + p.e2}일 = 잠재기(E1) ${p.e1}일 + 증상 전(E2) ${p.e2}일`);
  $('timeline').innerHTML = timelineFigure(p); // 감염 후 시간 흐름 그림도 같이 갱신
  txt('fl-inf', '접촉 × 전파확률로 감염');
  txt('fl-e1', `${p.e1}일 뒤`);
  txt('fl-i1', `증상 시작: 경증 ${100 - sev}%`);
  txt('fl-i2', `증상 시작: 중증 ${sev}%`);
  txt('fl-r1', `${p.ill}일 뒤 회복`);
  txt('fl-r2', `${p.ill + SEVERE_EXTRA_DAYS}일 뒤 회복`);
  txt('fl-d', `${p.ill + SEVERE_EXTRA_DAYS}일 뒤 사망: 입원 ${Math.round(p.deathBed * 100)}% / 병상 없음 ${Math.round(p.deathNoBed * 100)}%`);
  txt('fl-v', '맞으면 면역');
  if (map.focus !== null) $('flow-info').textContent = `${STATE_HELP[map.focus]} (지금 ${shownCount(v, map.focus)}명)`;
}

$('btn-terms').onclick = () => showDiscovery(EVENTS.find(e => e.id === 'terms'), village); // 용어 풀이 다시 보기
