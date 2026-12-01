// 이장님과 역할 캐릭터 초상
const PORTRAITS = {
  mayor: { skin: '#f2c9a0', hair: '#e2e2ea', hairStyle: 'balding', shirt: '#f4f1e6', outfit: 'vest', vest: '#7a5a3a',
    mustache: true, glasses: true, bushy: true, brow: '#f0f0f4', acc: 'armband', hs: 1, bg: '#ffe9b8' },
  citizen: { skin: '#f6c79b', hair: '#5a3a22', hairStyle: 'tuft', shirt: '#58b368', outfit: 'tee', hs: 1, bg: '#d9f2dc' },
  epi: { skin: '#ffd9b8', hair: '#2b2118', hairStyle: 'short', shirt: '#f6f8fc', outfit: 'coat', inner: '#6aa0d8',
    glasses: true, acc: 'magnifier', hs: 1, bg: '#dbe8fb' },
  medic: { skin: '#e8b080', hair: '#2b2118', hairStyle: 'long', shirt: '#4cb8c4', outfit: 'scrubs',
    acc: 'stethoscope', hs: 1, bg: '#d6f2f4' },
  policy: { skin: '#f6c79b', hair: '#3a3a4a', hairStyle: 'short', shirt: '#2f3d63', outfit: 'suit', tie: '#c0392b',
    acc: 'clipboard', hs: 1, bg: '#e6e0f5' },
};

// 표정: normal(기본) / worry(걱정) / happy(기쁨)
function portraitCanvas(kind, expr = 'normal', px = 84) {
  const c = PORTRAITS[kind];
  return portraitBust(c, expr, c.bg, px);
}

const mayorCache = {};

// 말풍선 속 이장님 표정을 바꾼다
function setMayor(mood = 'normal') {
  const el = document.getElementById('mayor-face');
  if (!el) return;
  mayorCache[mood] = mayorCache[mood] || portraitCanvas('mayor', mood, 88);
  const g = el.getContext('2d');
  g.clearRect(0, 0, el.width, el.height);
  g.drawImage(mayorCache[mood], 0, 0, el.width, el.height);
}
