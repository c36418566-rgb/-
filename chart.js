// 구획별 인원 변화 그래프
const CHART_LINES = [
  { key: 's', color: '#7bd88f', name: '건강' },
  { key: 'e1', color: '#f2a33a', name: '잠재기(전파 불가)' },
  { key: 'e2', color: '#a855c7', name: '증상 전 전파' },
  { key: 'i1', color: '#ef8a80', name: '경증' },
  { key: 'i2', color: '#b3202a', name: '중증' },
  { key: 'r', color: '#4e8fe8', name: '회복' },
  { key: 'd', color: '#444444', name: '사망' },
];

function drawChart(v) {
  const c = $('chart'), g = c.getContext('2d');
  const W = c.width, H = c.height, L = 34, B = 20, T = 8;
  const total = v.size;
  g.clearRect(0, 0, W, H);
  g.strokeStyle = '#cfd8e8';
  g.fillStyle = '#667';
  g.font = '11px sans-serif';
  g.beginPath();
  g.moveTo(L, T); g.lineTo(L, H - B); g.lineTo(W - 6, H - B);
  g.stroke();
  g.fillText(total, 4, T + 8);
  g.fillText('0', 18, H - B);
  const days = Math.max(20, v.history.length - 1);
  g.fillText(days + '일', W - 36, H - 6);
  const px = d => L + (d / days) * (W - L - 8);
  const py = n => H - B - (n / total) * (H - B - T);
  g.lineWidth = 2;
  for (const line of CHART_LINES) {
    g.strokeStyle = line.color;
    g.beginPath();
    v.history.forEach((h, d) => (d ? g.lineTo(px(d), py(h[line.key])) : g.moveTo(px(d), py(h[line.key]))));
    g.stroke();
  }
  g.lineWidth = 1;
}

// 그래프 아래 범례를 한 번만 만든다
function buildLegend() {
  $('legend').innerHTML = CHART_LINES
    .map(l => `<span><i style="background:${l.color}"></i>${l.name}</span>`).join('');
}
