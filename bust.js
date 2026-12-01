// 상체 초상: 이장님과 역할 캐릭터용. 34×34 칸에 그린다
function bodyPath(g) {
  g.beginPath();
  g.moveTo(1.5, 35); g.quadraticCurveTo(2.5, 25.2, 17, 24.8); g.quadraticCurveTo(31.5, 25.2, 32.5, 35); g.closePath();
}

function drawTorso(g, c) {
  const o = c.outfit;
  const base = o === 'coat' ? '#f6f8fc' : o === 'vest' ? '#f4f1e6' : c.shirt;
  bodyPath(g); shape(g, base);
  g.save(); bodyPath(g); g.clip(); // 오른쪽 그림자와 옷 주름
  g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(21, 24, 14, 12);
  line(g, [[6, 30], [8, 34]], 'rgba(0,0,0,.18)', 0.7); line(g, [[27, 29.5], [26, 34.5]], 'rgba(0,0,0,.18)', 0.7);
  g.restore();
  g.beginPath(); g.rect(14.3, 20.5, 5.4, 5.4); shape(g, c.skin, OUT, 1); // 목
  ell(g, 17, 25.4, 3.8, 1.3, 'rgba(0,0,0,.14)', null);                  // 턱 그림자
  if (o === 'tee') {
    g.beginPath(); g.moveTo(13.6, 25.2); g.quadraticCurveTo(17, 29.4, 20.4, 25.2); g.closePath(); shape(g, c.skin);
  } else if (o === 'scrubs') {
    g.beginPath(); g.moveTo(13, 25.1); g.lineTo(17, 30.2); g.lineTo(21, 25.1); g.closePath(); shape(g, c.skin);
  } else if (o === 'coat') { // 흰 가운 + 안쪽 셔츠
    g.beginPath(); g.moveTo(12.6, 25.2); g.lineTo(17, 33.5); g.lineTo(21.4, 25.2); g.closePath(); shape(g, c.inner);
    line(g, [[17, 33.5], [17, 35]], OUT, 1);
    line(g, [[12.6, 25.2], [10.4, 29]], OUT, 0.9); line(g, [[21.4, 25.2], [23.6, 29]], OUT, 0.9); // 옷깃
  } else if (o === 'suit') { // 정장 + 셔츠 + 넥타이
    g.beginPath(); g.moveTo(13.2, 25.1); g.lineTo(17, 32.5); g.lineTo(20.8, 25.1); g.closePath(); shape(g, '#fff');
    g.beginPath(); g.moveTo(16, 26.2); g.lineTo(18, 26.2); g.lineTo(18.9, 31.5); g.lineTo(17, 34); g.lineTo(15.1, 31.5); g.closePath(); shape(g, c.tie, OUT, 0.9);
    line(g, [[13.2, 25.1], [11.6, 32]], OUT, 1); line(g, [[20.8, 25.1], [22.4, 32]], OUT, 1);
    ell(g, 7, 31, 0.6, 0.6, '#f2d27a', OUT, 0.5);
  } else if (o === 'vest') { // 조끼
    g.beginPath(); g.moveTo(2.2, 35); g.quadraticCurveTo(3, 26, 12, 25.2); g.lineTo(15.4, 35); g.closePath(); shape(g, c.vest);
    g.beginPath(); g.moveTo(31.8, 35); g.quadraticCurveTo(31, 26, 22, 25.2); g.lineTo(18.6, 35); g.closePath(); shape(g, c.vest);
    for (const y of [29, 32]) ell(g, 16.2, y, 0.5, 0.5, '#3a2a1a', null); // 단추
  }
}

// 몸에 거는 소품: 청진기, 완장, 돋보기, 서류판
function drawBodyAcc(g, c) {
  if (c.acc === 'stethoscope') {
    line(g, [[11.4, 25.4], [10.6, 31.5], [14, 33.8], [20, 33.8], [23.4, 31.5], [22.6, 25.4]], '#444', 1.3);
    ell(g, 17, 33.6, 1.5, 1.5, '#cfd6e2', OUT, 0.9);
  } else if (c.acc === 'armband') {
    g.beginPath(); g.rect(1.6, 28, 6, 3.8); shape(g, '#d6363c', OUT, 0.9);
    line(g, [[3, 29.9], [6.2, 29.9]], '#fff', 0.9);
  } else if (c.acc === 'magnifier') {
    line(g, [[26.6, 25.6], [30.4, 30.6]], '#6b4a2a', 2.2);
    g.beginPath(); g.arc(25, 23.4, 3.6, 0, Math.PI * 2); shape(g, 'rgba(190,225,255,.7)', OUT, 1.2);
    line(g, [[23.2, 22], [24.6, 21]], '#fff', 0.8);
  } else if (c.acc === 'clipboard') {
    g.save(); g.translate(26.6, 28.2); g.rotate(0.2);
    g.beginPath(); g.rect(-3.4, -4.4, 6.8, 8.8); shape(g, '#f1d9a6', OUT, 1);
    line(g, [[-2, -1.6], [2, -1.6]], OUT, 0.7); line(g, [[-2, 0.4], [2, 0.4]], OUT, 0.7); g.restore();
  }
}

function drawBust(g, c, expr, o = {}) {
  drawBackHair(g, c);
  drawTorso(g, c);
  drawHead(g, c, expr, o);
  drawBodyAcc(g, c);
}

function roundPath(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// 만화 컷 같은 초상 액자: 그라데이션 배경 + 집중선 + 둥근 테두리
function portraitBust(c, expr, bg, px) {
  return makeCanvas(34, 34, g => {
    roundPath(g, 0.9, 0.9, 32.2, 32.2, 5);
    const gr = g.createLinearGradient(0, 0, 34, 34);
    gr.addColorStop(0, mix(bg, 0.55));
    gr.addColorStop(1, mix(bg, -0.06));
    g.fillStyle = gr; g.fill();
    g.save(); roundPath(g, 0.9, 0.9, 32.2, 32.2, 5); g.clip();
    for (let k = 0; k < 22; k++) { // 집중선
      const a = (k / 22) * Math.PI * 2, w = 0.07;
      g.beginPath(); g.moveTo(17, 15);
      g.lineTo(17 + Math.cos(a - w) * 40, 15 + Math.sin(a - w) * 40);
      g.lineTo(17 + Math.cos(a + w) * 40, 15 + Math.sin(a + w) * 40);
      g.closePath(); g.fillStyle = 'rgba(255,255,255,.28)'; g.fill();
    }
    drawBust(g, c, expr, { sparkle: expr === 'happy' });
    g.restore();
    roundPath(g, 0.9, 0.9, 32.2, 32.2, 5); g.strokeStyle = OUT; g.lineWidth = 1.8; g.stroke();
  }, px);
}
