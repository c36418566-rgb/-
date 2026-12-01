// 효과음과 잔잔한 배경음: 소리 파일 없이 브라우저가 직접 만든다 (WebAudio). 위쪽 🔊/🔇 버튼으로 끄고 켠다.
// 브라우저 규칙상 소리는 사용자가 한 번 누른 뒤부터 나온다.
const snd = { ctx: null, master: null, muted: localStorage.getItem('muted') === '1', started: false, timer: null, bar: 0 };

function audioCtx() {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!snd.ctx) {
    snd.ctx = new AC();
    snd.master = snd.ctx.createGain();
    snd.master.gain.value = 0.9;
    snd.master.connect(snd.ctx.destination);
  }
  if (snd.ctx.state === 'suspended') snd.ctx.resume();
  return snd.ctx;
}

// 음 하나: 높이(Hz), 시작 시각, 길이(초), 파형, 크기, (끝에서 도달할 높이)
function note(freq, at, dur, type = 'sine', vol = 0.1, slideTo = null) {
  const a = snd.ctx, o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g);
  g.connect(snd.master);
  o.start(at);
  o.stop(at + dur + 0.05);
}

const HZ = { C4: 261.6, E4: 329.6, G4: 392, A4: 440, C5: 523.3, D5: 587.3, E5: 659.3, G5: 784, A5: 880, C6: 1046.5 };
const SFX = {
  click: t => note(640, t, 0.05, 'triangle', 0.05),
  tick: t => note(210, t, 0.1, 'sine', 0.06),
  on: t => { note(HZ.E5, t, 0.08, 'triangle', 0.08); note(HZ.G5, t + 0.07, 0.1, 'triangle', 0.08); },
  off: t => { note(HZ.G5, t, 0.08, 'triangle', 0.07); note(HZ.E5, t + 0.07, 0.1, 'triangle', 0.07); },
  good: t => { note(HZ.C5, t, 0.1, 'sine', 0.1); note(HZ.E5, t + 0.09, 0.1, 'sine', 0.1); note(HZ.G5, t + 0.18, 0.16, 'sine', 0.1); },
  oops: t => note(260, t, 0.22, 'sine', 0.09, 170),
  coin: t => { note(HZ.A5, t, 0.07, 'square', 0.04); note(HZ.C6, t + 0.07, 0.14, 'square', 0.04); },
  alert: t => { note(740, t, 0.12, 'square', 0.05); note(740, t + 0.18, 0.12, 'square', 0.05); },
  death: t => note(220, t, 0.5, 'sawtooth', 0.06, 70),
  ding: t => { note(HZ.G5, t, 0.2, 'sine', 0.07); note(HZ.C6, t + 0.12, 0.3, 'sine', 0.06); },
  star: (t, k = 0) => { const f = [HZ.C5, HZ.E5, HZ.G5, HZ.C6][Math.min(k, 3)]; note(f, t, 0.3, 'triangle', 0.11); note(f * 2, t, 0.3, 'sine', 0.04); },
  win: t => [HZ.C5, HZ.E5, HZ.G5, HZ.C6, HZ.G5, HZ.C6].forEach((f, k) => note(f, t + k * 0.11, k > 4 ? 0.5 : 0.18, 'triangle', 0.1)),
  unlock: t => { note(400, t, 0.12, 'square', 0.04); note(800, t + 0.12, 0.3, 'triangle', 0.08, 1200); },
};

function sfx(name, arg) {
  if (snd.muted) return;
  const a = audioCtx();
  if (!a || !SFX[name]) return;
  SFX[name](a.currentTime + 0.01, arg);
}

// 잔잔한 배경음: 도-라-파-솔 화음을 한 마디(2.8초)씩 부드럽게 돌려 연주한다
const CHORDS = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 261.6, 349.2], [196, 246.9, 392]];
function playBar() {
  const a = audioCtx();
  if (!a || snd.muted) return;
  const t = a.currentTime + 0.05, ch = CHORDS[snd.bar++ % CHORDS.length];
  ch.forEach(f => note(f, t, 2.7, 'sine', 0.014));                   // 깔리는 소리
  note(ch[0] / 2, t, 2.6, 'triangle', 0.03);                          // 낮은 소리
  [0, 0.7, 1.4, 2.1].forEach((d, k) => note(ch[k % 3] * 2, t + d, 0.9, 'triangle', 0.018)); // 느린 멜로디
}

function startBgm() {
  if (snd.muted || snd.timer || !audioCtx()) return;
  playBar();
  snd.timer = setInterval(playBar, 2800);
}

function stopBgm() {
  clearInterval(snd.timer);
  snd.timer = null;
}

function setMuted(m) {
  snd.muted = m;
  localStorage.setItem('muted', m ? '1' : '0');
  $('btn-sound').textContent = m ? '🔇 소리 꺼짐' : '🔊 소리 켜짐';
  if (m) stopBgm(); else startBgm();
}

$('btn-sound').onclick = () => { setMuted(!snd.muted); if (!snd.muted) sfx('on'); };
$('btn-sound').textContent = snd.muted ? '🔇 소리 꺼짐' : '🔊 소리 켜짐';

// 처음 누르는 순간 배경음을 시작하고, 버튼을 누를 때마다 작은 소리를 낸다
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('click', e => {
    if (!snd.started) { snd.started = true; startBgm(); }
    const b = e.target && e.target.closest ? e.target.closest('button') : null;
    if (b && b.id !== 'btn-sound') sfx('click');
  });
}
