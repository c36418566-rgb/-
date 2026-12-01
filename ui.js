// 화면 담당: 마을 그리기, 숫자판, 슬라이더, 퀴즈
const $ = id => document.getElementById(id);
const COLORS = {
  [S]: '#7bd88f', [E1]: '#f2a33a', [E2]: '#a855c7',
  [I1]: '#ef8a80', [I2]: '#b3202a', [R]: '#4e8fe8', [V]: '#f2c94c', [D]: '#444444',
  [-1]: '#cfd3dc', // 아직 모르는 사람 (역학조사관 모드)
};

// 잠깐 떴다 사라지는 알림
let toastTimer = null;
function showToast(text) {
  const t = $('toast');
  t.textContent = text;
  t.hidden = false;
  sfx('star');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 3800);
}

function showStats(v) {
  $('s-day').textContent = v.day;
  $('s-s').textContent = v.count(S);
  $('s-e1').textContent = v.count(E1);
  $('s-e2').textContent = v.count(E2);
  $('s-i1').textContent = v.count(I1);
  $('s-i2').textContent = v.count(I2);
  $('s-d').textContent = v.count(D);
  $('s-bed').textContent = `${v.bedsUsed()} / ${v.bedCap()}` + (v.waiting() ? ` (대기 ${v.waiting()})` : '');
  $('s-r').textContent = v.count(R);
  const r0 = v.measuredR(), pre = v.preShare();
  $('s-r0').textContent = r0 === null ? '-' : r0.toFixed(1);
  $('s-th').textContent = v.theoreticalR().toFixed(1);
  $('s-pre').textContent = pre === null ? '-' : Math.round(pre * 100) + '%';
  $('s-cost').textContent = v.cost;
}

// 슬라이더 목록을 만든다. specs: [{key,label,min,max,step,fmt}]
function buildControls(v, specs) {
  const box = $('controls');
  box.innerHTML = '';
  for (const s of specs) {
    const row = document.createElement('div');
    row.className = 'ctl';
    row.innerHTML = `<label>${s.label}</label>
      <input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${v.params[s.key]}">
      <b></b>`;
    const input = row.querySelector('input'), out = row.querySelector('b');
    const update = () => {
      v.params[s.key] = Number(input.value);
      out.textContent = s.fmt ? s.fmt(input.value) : input.value;
    };
    input.addEventListener('input', update);
    update();
    box.appendChild(row);
  }
}

// 단계가 끝나면 설명과 퀴즈를 보여 준다
// 퀴즈 보기를 무작위로 섞는다: 정답이 늘 같은 자리에 있지 않도록. 섞은 보기와 정답의 새 위치를 돌려준다
function shuffleOptions(quiz) {
  const order = quiz.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { // 피셔-예이츠: 모든 순서가 똑같은 확률로 나온다
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { options: order.map(i => quiz.options[i]), answer: order.indexOf(quiz.answer) };
}

function showResult(html, quiz, onDone) {
  const box = $('result');
  box.hidden = false;
  box.innerHTML = html;
  if (quiz) { // 확인 문제는 풀고 싶을 때만 펼쳐서 푼다 (풀지 않아도 다음으로 갈 수 있다)
    const det = document.createElement('details');
    det.className = 'optquiz';
    det.innerHTML = `<summary>🧠 확인 문제 풀어 보기 (선택)</summary><p><b>퀴즈.</b> ${quiz.q}</p>`;
    const shuffled = shuffleOptions(quiz);
    shuffled.options.forEach((text, n) => {
      const b = document.createElement('button');
      b.className = 'opt';
      b.textContent = text;
      b.onclick = () => {
        if (box.querySelector('.right')) return;
        if (n === shuffled.answer) {
          b.classList.add('right');
          const msg = document.createElement('p');
          msg.textContent = '⭕ 정답! ' + quiz.why;
          det.appendChild(msg);
          if (onDone) onDone(box);
        } else {
          b.classList.add('wrong');
        }
      };
      det.appendChild(b);
    });
    box.appendChild(det);
  }
  box.scrollIntoView({ behavior: 'smooth' });
}

function hideResult() {
  $('result').hidden = true;
  $('result').innerHTML = '';
}
