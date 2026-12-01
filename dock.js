// 정책관리자 모드의 아래 고정 막대: 스크롤을 내려도 핵심 숫자와 "다음 날로" 버튼이 늘 보인다
function updateDock(v) {
  const sc = currentScenario(), limit = sc.goals.find(g => g.limit);
  $('dock-day').textContent = `📅 ${v.day}일째`;
  $('dock-inf').textContent = `🦠 감염 ${infectedTotal(v)}명` + (limit ? ` / ${limit.limit}명 이하` : '');
  $('dock-bed').textContent = `🛏 ${v.bedsUsed()} / ${v.bedCap()}`;
  $('dock-money').textContent = `💰 ${v.budget()}`;
  $('dock-next').disabled = !!v.resultShown;
  $('dock-inf').classList.toggle('warn', !!(limit && infectedTotal(v) > limit.limit));
}
$('dock-next').onclick = () => $('btn-step').onclick();
