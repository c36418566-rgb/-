// 표지 화면의 네 역할 캐릭터
(function buildCover() {
  const box = $('cv-team');
  for (const r of ROLES) {
    const d = document.createElement('div');
    d.className = 'cv-mate';
    d.appendChild(portraitCanvas(r.key, 'normal', 104));
    const s = document.createElement('span');
    s.textContent = `${r.icon} ${r.name}`;
    d.appendChild(s);
    box.appendChild(d);
  }
})();
$('cover-go').onclick = () => {
  $('cover').hidden = true;
  if (localStorage.getItem('startSeen')) { $('start-screen').hidden = true; return; } // 해 본 사람은 방법 설명을 건너뛴다
  $('howto-box').hidden = false;
};
