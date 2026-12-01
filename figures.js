// 지도 속 전신 캐릭터 (2.5등신). 36×54 칸, 발 위치는 아래쪽 원판(상태 색)의 중심 (18, 50)
const FIG_W = 36, FIG_H = 54;
const BOTTOMS = ['#3d4b6e', '#5b4a3a', '#47594a', '#6a5568'];

function drawLegs(g, c) {
  const pant = c.bottom;
  if (c.skirt) { // 치마와 맨다리
    for (const x of [14.2, 19]) { g.beginPath(); g.rect(x, 44, 2.9, 4.6); shape(g, c.skin, OUT, 0.9); }
    g.beginPath(); g.moveTo(11.2, 37.6); g.lineTo(9, 45.4); g.quadraticCurveTo(18, 47.4, 27, 45.4); g.lineTo(24.8, 37.6); g.closePath();
    shape(g, pant);
    line(g, [[14, 40], [13, 45.4]], 'rgba(0,0,0,.2)', 0.6); line(g, [[20, 40], [21, 45.6]], 'rgba(0,0,0,.2)', 0.6);
  } else if (c.shorts) { // 반바지
    for (const x of [13.8, 19]) { g.beginPath(); g.rect(x, 43, 3.2, 5.4); shape(g, c.skin, OUT, 0.9); }
    for (const x of [12.6, 18.2]) { g.beginPath(); g.rect(x, 37.8, 5.2, 6.4); shape(g, pant, OUT, 1); }
  } else { // 긴바지
    for (const x of [12.8, 18.2]) { g.beginPath(); g.rect(x, 38, 5, 10.4); shape(g, pant, OUT, 1); }
    line(g, [[20.4, 40], [20.4, 47.6]], 'rgba(0,0,0,.18)', 0.7);
  }
  for (const x of [15.2, 20.8]) ell(g, x, 49, 3.4, 1.9, '#3b3040', OUT, 1); // 신발
}

function drawFigTorso(g, c) {
  for (const s of [-1, 1]) { // 팔: 맨팔 + 반팔 소매
    line(g, [[18 + s * 7.4, 33], [18 + s * 8.8, 38.2]], OUT, 4.3);
    line(g, [[18 + s * 7.4, 33], [18 + s * 8.8, 38.2]], c.skin, 3);
    line(g, [[18 + s * 6.8, 29.6], [18 + s * 7.6, 33.4]], OUT, 4.8);
    line(g, [[18 + s * 6.8, 29.6], [18 + s * 7.6, 33.4]], c.cardigan || c.shirt, 3.6);
    ell(g, 18 + s * 8.9, 39.4, 1.9, 1.9, c.skin, OUT, 0.9);
  }
  g.beginPath(); g.rect(15.6, 25, 4.8, 4); shape(g, c.skin, OUT, 0.9); // 목
  const body = () => {
    g.beginPath();
    g.moveTo(11.6, 28.8); g.quadraticCurveTo(18, 26.6, 24.4, 28.8);
    g.lineTo(25, 39); g.quadraticCurveTo(18, 40.8, 11, 39); g.closePath();
  };
  body(); shape(g, c.shirt);
  g.save(); body(); g.clip();
  g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(19.5, 26, 8, 16);       // 오른쪽 그림자
  line(g, [[13.5, 33], [14.5, 37.6]], 'rgba(0,0,0,.2)', 0.7);          // 옷 주름
  line(g, [[22, 32], [21.4, 37.8]], 'rgba(0,0,0,.2)', 0.7);
  g.restore();
  if (c.cardigan) { // 노인의 카디건
    g.beginPath(); g.moveTo(11.6, 28.8); g.lineTo(16.2, 28); g.lineTo(15.4, 39.6); g.lineTo(11, 39); g.closePath(); shape(g, c.cardigan, OUT, 0.9);
    g.beginPath(); g.moveTo(24.4, 28.8); g.lineTo(19.8, 28); g.lineTo(20.6, 39.6); g.lineTo(25, 39); g.closePath(); shape(g, c.cardigan, OUT, 0.9);
  } else { // 둥근 티셔츠 목선
    g.beginPath(); g.moveTo(15.2, 28.2); g.quadraticCurveTo(18, 31.6, 20.8, 28.2); g.closePath(); shape(g, c.skin, OUT, 0.9);
  }
  if (c.cane) { line(g, [[27.4, 40], [28.2, 49.6]], '#7a5a3a', 1.8); line(g, [[26, 39.8], [27.8, 39.8]], '#7a5a3a', 1.8); }
}

function drawFigure(g, c, expr, o) {
  const k = c.height || 1, K = 1.15;
  ell(g, 18, 50, 13.8, 4.2, o.bg, OUT, 1.3);                  // 상태 색 바닥 원판
  ell(g, 16, 49.2, 8, 1.5, 'rgba(255,255,255,.32)', null);
  g.save();
  g.translate(18, 50); g.scale(k, k); g.translate(-18, -50);  // 아이는 키를 줄인다
  const withHead = draw => {
    g.save();
    if (expr === 'sick2') { g.translate(18, 27); g.rotate(0.1); g.translate(-18, -27); } // 힘없이 기운 고개
    g.translate(18 - 17 * K, 17 - 15 * K); g.scale(K, K);
    draw();
    g.restore();
  };
  withHead(() => drawBackHair(g, c));
  drawLegs(g, c);
  drawFigTorso(g, c);
  withHead(() => drawHead(g, c, expr, o));
  g.restore();
}

function drawGrave(g) { // 사망: 작은 비석 (34칸 기준)
  ell(g, 17, 31.6, 12, 2.6, '#7bb36a', OUT, 1);
  g.beginPath(); g.moveTo(9, 32); g.lineTo(9, 14); g.quadraticCurveTo(9, 5.5, 17, 5.5);
  g.quadraticCurveTo(25, 5.5, 25, 14); g.lineTo(25, 32); g.closePath(); shape(g, '#b8bcc8', OUT, 1.5);
  g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(19.5, 8, 5.5, 24);
  line(g, [[17, 10.5], [17, 19]], OUT, 1.5); line(g, [[13.4, 13.6], [20.6, 13.6]], OUT, 1.5);
  ell(g, 11.5, 31.2, 1.3, 1.3, '#ff9ec0', OUT, 0.6); ell(g, 23, 31.2, 1.3, 1.3, '#ffe27a', OUT, 0.6);
}

const EXPR_OF = { [-1]: 'normal', [S]: 'normal', [E1]: 'normal', [E2]: 'normal', [I1]: 'sick1', [I2]: 'sick2', [R]: 'happy', [V]: 'normal' };
const lookCache = [];

// 집과 가족 구성에 따라 사람마다 다른 생김새
function lookOf(v, i) {
  if (lookCache[i]) return lookCache[i];
  const h = v.home[i], m = v.members[h].indexOf(i), role = v.role[i];
  const base = {
    skin: SKINS[(h * 3 + 1) % 4], hair: HAIRS[(h * 5 + 2 + (m === 1 ? 1 : 0)) % 4],
    shirt: SHIRTS[(h + m * 2) % 6], outfit: 'tee', hs: 1,
    iris: IRISES[(h + m) % 4], bottom: BOTTOMS[(h * 2 + m) % 4],
  };
  let look;
  if (role === 'adult') look = { ...base, hairStyle: m === 0 ? 'short' : 'long', skirt: m === 1 && h % 2 === 0 };
  else if (role === 'child') look = { ...base, hairStyle: m === 2 ? 'tuft' : 'pigtails', hs: 1.12, height: 0.84, shorts: m === 2, skirt: m === 3 };
  else look = { ...base, shirt: '#efe6d2', cardigan: '#a69c8a', hair: '#dcdce4', hairStyle: h % 2 ? 'balding' : 'bun',
    glasses: h % 2 === 1 || h % 4 === 0, mustache: h % 2 === 1, height: 0.95, cane: true, skirt: h % 2 === 0 };
  return (lookCache[i] = look);
}

function personSprite(v, i) {
  const st = displayState(v, i); // 역학조사관 모드에서는 검사 전의 상태가 보이지 않는다
  const masked = !!v.policy.mask && v.follows(i) && st !== D;
  const key = `${i}|${st}|${masked ? 1 : 0}`;
  if (!spriteCache[key]) {
    spriteCache[key] = st === D
      ? makeCanvas(FIG_W, FIG_H, g => { g.save(); g.translate(1, 18.4); drawGrave(g); g.restore(); })
      : makeCanvas(FIG_W, FIG_H, g => drawFigure(g, lookOf(v, i), EXPR_OF[st],
        { bg: COLORS[st], mask: masked, plaster: st === V, sparkle: st === R }));
  }
  return spriteCache[key];
}
