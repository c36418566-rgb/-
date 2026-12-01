// 시작 화면: 처음 열면 게임이 무엇이고 어떻게 하는지부터 보여 준다 (❓ 게임 방법 버튼으로 언제든 다시 본다)
function showStart(first) {
  $('start-screen').hidden = false;
  $('cover').hidden = !first; // 처음에는 표지부터, ❓ 게임 방법으로 열 때는 설명만
  $('howto-box').hidden = first;
  $('start-go').hidden = !first;
  $('start-close').hidden = first;
}

$('start-go').onclick = () => {
  localStorage.setItem('startSeen', '1');
  $('start-screen').hidden = true; // 뒤에 이미 역할 선택 화면이 준비되어 있다
};
$('start-close').onclick = () => { $('start-screen').hidden = true; };
$('btn-help').onclick = () => showStart(false);
