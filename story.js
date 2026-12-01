// 이야기 진행 엔진: 이장님 말풍선을 한 글자씩 보여 주고, 사용자가 직접 해 봐야 다음으로 넘어가는 단계를 지원한다
// 단계 형식: { say, learn?, target?, wait?, waitText?, times?, ok? }
//   say=대사, learn=배우는 개념 한 줄, target=강조할 요소(CSS 선택자),
//   wait=기다릴 행동 이름(storyEvent로 알림), times=필요한 횟수, ok=조건 함수(village를 받음)
const story = { steps: [], i: -1, onDone: null, left: 0, typer: null, active: false, busy: false, poll: null };

function startStory(steps, onDone) {
  story.steps = steps;
  story.i = -1;
  story.onDone = onDone;
  story.active = true;
  story.busy = false;
  clearInterval(story.poll);
  story.poll = setInterval(() => storyEvent('__poll'), 800); // 이미 한 일이면 기다리지 않도록 주기적으로 확인
  document.body.classList.add('story-on');
  $('story').hidden = false;
  nextStep();
}

function clearSpot() {
  document.querySelectorAll('.spot').forEach(e => e.classList.remove('spot'));
}

// 대사를 한 글자씩 보여 준다. 말풍선을 누르면 한 번에 다 보인다
function typeText(el, text) {
  clearInterval(story.typer);
  el.textContent = '';
  let n = 0;
  story.typer = setInterval(() => {
    el.textContent = text.slice(0, ++n);
    if (n >= text.length) clearInterval(story.typer);
  }, 22);
  el.onclick = () => { clearInterval(story.typer); el.textContent = text; };
}

function nextStep() {
  clearSpot();
  story.busy = false;
  story.i++;
  if (story.i >= story.steps.length) return endStory(true);
  const st = story.steps[story.i], last = story.i === story.steps.length - 1;
  story.left = st.times || 1;
  typeText($('story-text'), st.say);
  setMayor(st.mood || 'normal');
  $('story-learn').hidden = !st.learn;
  $('story-learn').textContent = st.learn ? '💡 배운 개념: ' + st.learn : '';
  $('story-next').hidden = !!st.wait;
  $('story-next').textContent = last ? '끝내기 ✔' : '다음 ▶';
  $('story-wait').hidden = !st.wait;
  $('story-wait').textContent = st.waitText || '👆 직접 해 보세요!';
  if (st.callout) map.callout = village.indexCase; // 지도에서 사람을 크게 가리키는 단계 (그 사람을 누르면 꺼진다)
  if (st.target) {
    const el = document.querySelector(st.target);
    if (el) {
      const d = el.closest ? el.closest('details') : null; // 접힌 "자세히 보기" 안이면 펼쳐 준다
      if (d) d.open = true;
      el.classList.add('spot');
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
}

// 게임에서 일어난 행동을 알린다. 기다리던 행동이면 다음 단계로 간다
function storyEvent(name) {
  if (!story.active || story.busy) return;
  const st = story.steps[story.i];
  if (!st || !st.wait) return;
  if (st.already && st.already(village)) return advanceStep('👍 이미 했네요!'); // 미리 해 둔 일은 기다리지 않는다
  if (st.wait !== name) return;
  if (st.ok && !st.ok(village)) return;
  if (--story.left > 0) {
    $('story-wait').textContent = `${st.waitText || '👆 직접 해 보세요!'} (${story.left}번 더)`;
    return;
  }
  advanceStep('👍 잘했어요!');
}

// 이 단계를 마친 것으로 보고 잠깐 칭찬한 뒤 다음으로 넘어간다
function advanceStep(msg) {
  story.busy = true;
  $('story-wait').textContent = msg;
  setMayor('happy');
  setTimeout(nextStep, 900);
}

// 지금 사용자가 첫 환자를 만들어도 되는 때인가
function storyAllowsInfect() {
  if (!story.active) return true;
  const st = story.steps[story.i];
  return !!st && st.wait === 'infect';
}

function endStory(done) {
  clearInterval(story.typer);
  clearInterval(story.poll);
  clearSpot();
  story.active = false;
  $('story').hidden = true;
  document.body.classList.remove('story-on');
  if (done) localStorage.setItem('tutorialDone', '1');
  if (story.onDone) story.onDone(done);
}

$('story-next').onclick = nextStep;
$('story-skip').onclick = () => endStory(false);
