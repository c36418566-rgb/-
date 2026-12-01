// 만화풍 캐릭터 그리기 (코드로 그린 벡터): 공통 도구와 머리(얼굴, 머리카락, 표정)
const OUT = '#2a2233'; // 만화처럼 굵은 어두운 윤곽선
const SKINS = ['#ffd9b8', '#f6c79b', '#e8b080', '#c98f62'];
const HAIRS = ['#2b2118', '#5a3a22', '#8a5a2b', '#3a3a4a'];
const SHIRTS = ['#e86f6f', '#58b368', '#f2b84b', '#7b6fd6', '#e88fb6', '#4cb8c4'];
const IRISES = ['#3a2a20', '#5a3a22', '#2f4f7a', '#2f6a4a'];
const SPR_SCALE = 3; // 선명하게 보이도록 3배 크기로 미리 그려 둔다
const spriteCache = {};

// 색을 밝게(t>0, 흰색과 섞기) 또는 어둡게(t<0, 검정과 섞기). hex 색만 받는다
function mix(hex, t) {
  const n = parseInt(hex.slice(1), 16), to = t > 0 ? 255 : 0, k = Math.abs(t);
  const ch = s => Math.round(((n >> s) & 255) * (1 - k) + to * k);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

function shape(g, fill, stroke = OUT, lw = 1.3) {
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}

function ell(g, x, y, rx, ry, fill, stroke = OUT, lw = 1) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  shape(g, fill, stroke, lw);
}

function line(g, pts, color = OUT, lw = 1.4) {
  g.beginPath();
  pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.strokeStyle = color; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
  g.stroke();
}

function drop(g, x, y, s) { // 땀방울
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + 1.7 * s, y + 2.4 * s, x, y + 3.6 * s);
  g.quadraticCurveTo(x - 1.7 * s, y + 2.4 * s, x, y);
  shape(g, '#7ec8ff', OUT, 0.7);
  ell(g, x - 0.3 * s, y + 2.3 * s, 0.4 * s, 0.6 * s, '#fff', null);
}

function sparkle(g, x, y, s) { // 반짝이
  g.beginPath();
  g.moveTo(x, y - 2.4 * s); g.quadraticCurveTo(x, y, x + 2.4 * s, y);
  g.quadraticCurveTo(x, y, x, y + 2.4 * s); g.quadraticCurveTo(x, y, x - 2.4 * s, y);
  g.quadraticCurveTo(x, y, x, y - 2.4 * s);
  shape(g, '#fff3a0', OUT, 0.7);
}

function drawBackHair(g, c) {
  const dk = mix(c.hair, -0.25);
  if (c.hairStyle === 'long') {
    g.beginPath();
    g.moveTo(8, 14); g.bezierCurveTo(3.5, 22, 4.5, 30, 8, 33); g.lineTo(26, 33);
    g.bezierCurveTo(29.5, 30, 30.5, 22, 26, 14); g.closePath();
    shape(g, c.hair);
    line(g, [[7, 20], [7.4, 28]], dk, 0.7); line(g, [[27, 20], [26.6, 28]], dk, 0.7);
    line(g, [[6.2, 17], [5.8, 24]], mix(c.hair, 0.3), 0.8);
  } else if (c.hairStyle === 'pigtails') {
    for (const x of [5.4, 28.6]) { ell(g, x, 18, 3.4, 4.8, c.hair); line(g, [[x, 15], [x, 22]], dk, 0.6); }
  } else if (c.hairStyle === 'bun') {
    ell(g, 17, 4.6, 3.8, 3.4, c.hair);
    ell(g, 15.8, 3.6, 1.4, 0.8, mix(c.hair, 0.4), null);
  }
}

function drawFrontHair(g, c) {
  const st = c.hairStyle, hs = c.hs || 1;
  if (st === 'balding') { // 윗머리는 비고 옆머리만
    for (const x of [8.2, 25.8]) ell(g, x, 14, 2, 3.9, c.hair, OUT, 1);
    ell(g, 17, 6.4, 3, 1, 'rgba(255,255,255,.55)', null); // 반짝이는 정수리
    return;
  }
  const L = 17 - 8.5 * hs, Rr = 17 + 8.5 * hs;
  g.beginPath();
  g.moveTo(L, 14.5); g.bezierCurveTo(17 - 9.8 * hs, 2.5, 17 + 9.8 * hs, 2.5, Rr, 14.5);
  if (st === 'short' || st === 'tuft') { // 삐죽삐죽 앞머리
    g.lineTo(17 + 6.2 * hs, 11); g.lineTo(17 + 3.4 * hs, 13); g.lineTo(17 + 0.4 * hs, 10.2);
    g.lineTo(17 - 2.8 * hs, 12.8); g.lineTo(17 - 5.8 * hs, 10.6);
  } else if (st === 'pigtails') { // 일자 앞머리
    g.lineTo(17 + 7 * hs, 11.4); g.quadraticCurveTo(17, 14, 17 - 7 * hs, 11.4);
  } else { // 옆으로 넘긴 앞머리
    g.quadraticCurveTo(17 + 3 * hs, 8.6, 17 - 3 * hs, 9.4); g.quadraticCurveTo(17 - 7 * hs, 10.2, L, 14.5);
  }
  g.closePath();
  shape(g, c.hair);
  const dk = mix(c.hair, -0.3);
  for (const k of [-5, -2, 1.6, 5]) line(g, [[17 + k * hs, 5.8], [17 + k * 1.15 * hs, 10.4]], dk, 0.55); // 머리결
  g.beginPath(); g.ellipse(17 - 3.4 * hs, 6.3, 3.6 * hs, 1.1, -0.3, 0, Math.PI * 2);
  g.fillStyle = mix(c.hair, 0.38); g.fill();                                                          // 윤기 하이라이트
  if (st === 'tuft') { g.beginPath(); g.moveTo(15.2, 5.4); g.lineTo(18.6, 0.8); g.lineTo(20.2, 5.6); g.closePath(); shape(g, c.hair); }
  if (st === 'pigtails') for (const x of [8.2, 25.8]) ell(g, x, 12, 1.5, 1.5, '#ff7aa8', OUT, 0.8);
}

const BROW_RAISE = { normal: 0, happy: 0.6, worry: 2, sick1: 1.2, sick2: 2.4 };

function drawEye(g, c, x, ey, rx, ry, s, expr) {
  const iris = c.iris || IRISES[0];
  ell(g, x, ey, rx, ry, '#fff', OUT, 1.1);
  ell(g, x + s * 0.2, ey + 0.4, rx * 0.7, ry * 0.78, iris, null);
  ell(g, x + s * 0.2, ey + 1.3, rx * 0.5, ry * 0.4, mix(iris, 0.45), null); // 아래쪽 밝은 빛
  ell(g, x + s * 0.2, ey + 0.4, rx * 0.3, ry * 0.34, '#0e0a10', null);       // 동공
  ell(g, x - 0.6, ey - 0.8, rx * 0.34, rx * 0.34, '#fff', null);             // 큰 반짝임
  ell(g, x + 0.6, ey + 1, rx * 0.16, rx * 0.16, '#fff', null);               // 작은 반짝임
  g.beginPath(); g.ellipse(x, ey, rx, ry, 0, 1.02 * Math.PI, 1.98 * Math.PI); // 굵은 윗속눈썹
  g.strokeStyle = OUT; g.lineWidth = 1.7; g.lineCap = 'round'; g.stroke();
  if (expr === 'sick1') { // 반쯤 감긴 눈꺼풀
    g.beginPath(); g.ellipse(x, ey, rx + 0.3, ry + 0.3, 0, Math.PI, 2 * Math.PI); g.closePath(); shape(g, c.skin, OUT, 1);
  }
}

function drawFace(g, c, expr) {
  const hs = c.hs || 1, ex = 3.7 * hs, ey = 16, rx = 2.2 * hs, ry = 2.8 * hs;
  if (expr === 'sick2') ell(g, 17, 15.5, 8.1 * hs, 8.6 * hs, 'rgba(120,200,130,.38)', null);
  for (const s of [-1, 1]) { // 볼 (아프면 빨갛게)
    const blush = expr === 'sick1' ? 'rgba(255,80,80,.75)' : expr === 'sick2' ? null : 'rgba(255,130,130,.38)';
    if (blush) ell(g, 17 + s * 5.7 * hs, 19.2, 1.8 * hs, 1.1 * hs, blush, null);
  }
  for (const s of [-1, 1]) {
    const x = 17 + s * ex;
    if (expr === 'happy') { // ^ ^ 웃는 눈
      g.beginPath(); g.arc(x, ey + 0.8, rx * 0.95, 1.15 * Math.PI, 1.85 * Math.PI);
      g.strokeStyle = OUT; g.lineWidth = 1.7; g.lineCap = 'round'; g.stroke();
    } else if (expr === 'sick2') { // > < 꽉 감은 눈
      line(g, [[x - s * 1.9, ey - 1.7], [x + s * 1.3, ey], [x - s * 1.9, ey + 1.7]], OUT, 1.6);
    } else {
      drawEye(g, c, x, ey, rx, ry, s, expr);
    }
    const up = BROW_RAISE[expr] || 0; // 눈썹: 안쪽이 올라가면 걱정스러운 표정
    line(g, [[17 + s * (ex + 2.1), ey - 4.4], [17 + s * (ex - 2.1), ey - 4.4 - up]], c.brow || c.hair, c.bushy ? 2.8 : 1.7);
  }
  ell(g, 17, 18.5, 0.7, 0.5, 'rgba(170,100,80,.6)', null);
  if (expr === 'happy') {
    g.beginPath(); g.moveTo(14, 19.6); g.quadraticCurveTo(17, 25, 20, 19.6); g.closePath(); shape(g, '#8a2f3b', OUT, 1);
    ell(g, 17, 22, 1.3, 0.8, '#ff8aa0', null);
  } else if (expr === 'sick2' || expr === 'worry') {
    g.beginPath(); g.arc(17, 22.6, 2.4, 1.15 * Math.PI, 1.85 * Math.PI);
    g.strokeStyle = OUT; g.lineWidth = 1.3; g.stroke();
  } else if (expr === 'sick1') {
    line(g, [[15.2, 20.9], [17, 21.3], [18.8, 20.7]], OUT, 1.3);
  } else {
    g.beginPath(); g.arc(17, 19.8, 2.5, 0.2 * Math.PI, 0.8 * Math.PI);
    g.strokeStyle = OUT; g.lineWidth = 1.3; g.lineCap = 'round'; g.stroke();
  }
  if (expr === 'sick1') drop(g, 24.6, 9, 0.9);
  if (expr === 'sick2') { drop(g, 25, 9, 1); drop(g, 9.4, 11, 0.8); }
  if (expr === 'worry') drop(g, 25, 10, 0.9);
}

function drawMask(g) { // 마스크
  g.beginPath();
  g.moveTo(9.4, 17.6); g.quadraticCurveTo(17, 16.2, 24.6, 17.6);
  g.quadraticCurveTo(24.2, 25.2, 17, 25.8); g.quadraticCurveTo(9.8, 25.2, 9.4, 17.6);
  shape(g, '#eaf4ff', OUT, 1.1);
  for (const y of [20.2, 22.4]) line(g, [[11.6, y], [22.4, y]], '#9db4d8', 0.7);
  line(g, [[9.4, 17.6], [8.2, 15.4]], OUT, 0.9); line(g, [[24.6, 17.6], [25.8, 15.4]], OUT, 0.9);
}

// 머리에 쓰는 것: 콧수염, 안경, 수술 모자
function drawHeadAcc(g, c) {
  const hs = c.hs || 1, ex = 3.7 * hs;
  if (c.mustache) for (const x of [15.1, 18.9]) ell(g, x, 19, 2.2, 1.1, c.hair, OUT, 0.7);
  if (c.glasses) {
    for (const s of [-1, 1]) {
      g.beginPath(); g.arc(17 + s * ex, 16, 2.2 * hs + 1.2, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,.22)'; g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.1; g.stroke();
      line(g, [[17 + s * ex - 1.6, 14.3], [17 + s * ex + 0.6, 13.6]], 'rgba(255,255,255,.8)', 0.6); // 렌즈 반사
    }
    line(g, [[17 - ex + 3.2, 16], [17 + ex - 3.2, 16]], OUT, 1);
  }
  if (c.acc === 'cap') {
    g.beginPath(); g.moveTo(8.7, 11.6); g.bezierCurveTo(7.6, 1.8, 26.4, 1.8, 25.3, 11.6); g.quadraticCurveTo(17, 9.2, 8.7, 11.6);
    shape(g, '#4cb8c4');
  }
}

function skinGrad(g, c, hs) {
  const gr = g.createRadialGradient(14.5, 11.5, 1, 17, 15, 11 * hs);
  gr.addColorStop(0, mix(c.skin, 0.38));
  gr.addColorStop(0.55, c.skin);
  gr.addColorStop(1, mix(c.skin, -0.14));
  return gr;
}

// 머리 전체(뒷머리는 제외: 몸 뒤에 그려야 해서 따로 부른다). 머리 중심은 (17, 15)
function drawHead(g, c, expr, o = {}) {
  const hs = c.hs || 1;
  for (const s of [-1, 1]) ell(g, 17 + s * 8.5 * hs, 16.4, 1.6, 2.1, c.skin, OUT, 1); // 귀
  g.beginPath(); g.ellipse(17, 15, 8.3 * hs, 8.8 * hs, 0, 0, Math.PI * 2);
  shape(g, skinGrad(g, c, hs), OUT, 1.4);                                              // 얼굴
  ell(g, 17, 12.8, 7.3 * hs, 1.8, 'rgba(110,60,30,.16)', null);                        // 앞머리가 드리운 그림자
  drawFace(g, c, expr);
  if (o.mask) drawMask(g);
  if (o.plaster) { // 백신 접종 반창고
    g.save(); g.translate(22.4, 20); g.rotate(-0.5);
    g.beginPath(); g.rect(-2.4, -1.1, 4.8, 2.2); shape(g, '#ffd9a0', OUT, 0.7); g.restore();
  }
  drawFrontHair(g, c);
  drawHeadAcc(g, c);
  if (o.sparkle) { sparkle(g, 28.5, 6.5, 1); sparkle(g, 5, 9, 0.8); }
}

// 캔버스 만들기: 가로 w, 세로 h(논리 단위)를 SPR_SCALE배로 그린다. cssPx가 있으면 화면 크기도 정한다
function makeCanvas(w, h, draw, cssW) {
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * SPR_SCALE);
  cv.height = Math.round(h * SPR_SCALE);
  if (cssW) { cv.style.width = cssW + 'px'; cv.style.height = Math.round(cssW * h / w) + 'px'; }
  const g = cv.getContext('2d');
  g.scale(SPR_SCALE, SPR_SCALE);
  draw(g);
  return cv;
}
