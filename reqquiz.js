// 필수 퀴즈 화면: 중간 퀴즈는 가운데 창, 마무리 퀴즈는 결과 화면 안에 보여 준다. 틀리면 힌트를 보고 다시 고른다(감점 없음).
function renderQuiz(box, q, v, onSolved) {
  const wrap = document.createElement('div');
  wrap.className = 'rq';
  const sh = shuffleOptions({ options: q.options, answer: 0 }); // 정답 자리를 매번 섞는다
  wrap.innerHTML = `<div class="rq-tag">${q.tag}</div><p class="rq-ctx">${q.ctx(v)}</p><p class="rq-q"><b>${q.q}</b></p>`;
  const msg = document.createElement('p');
  msg.className = 'rq-msg';
  let solved = false;
  const btns = sh.options.map((text, n) => {
    const b = document.createElement('button');
    b.className = 'opt';
    b.textContent = text;
    b.onclick = () => {
      if (solved || b.disabled) return;
      if (n === sh.answer) {
        solved = true;
        b.classList.add('right');
        btns.forEach(x => { x.disabled = true; });
        msg.className = 'rq-msg good';
        msg.textContent = '⭕ 정답! ' + q.why;
        sfx('good');
        localStorage.setItem('quiz.' + q.id, '1');
        onSolved();
      } else {
        b.classList.add('wrong');
        b.disabled = true;
        msg.className = 'rq-msg bad';
        msg.textContent = '❌ 아쉬워요. 힌트: ' + q.hint;
        sfx('oops');
      }
    };
    wrap.appendChild(b);
    return b;
  });
  wrap.appendChild(msg);
  box.appendChild(wrap);
  return wrap;
}

// 플레이 중간 퀴즈: 풀어야 창이 닫힌다
function showRequiredQuiz(q) {
  stop();
  village.reqAsked = true;
  sfx('alert');
  const body = $('rq-body');
  body.innerHTML = '';
  const go = document.createElement('button');
  go.textContent = '계속하기 ▶';
  go.hidden = true;
  go.onclick = () => { $('reqquiz').hidden = true; };
  renderQuiz(body, q, village, () => { go.hidden = false; });
  body.appendChild(go);
  $('reqquiz').hidden = false;
}
