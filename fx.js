// 화면 효과: 색종이(축하)와 번쩍임(경고)
let confettiRun = 0;

function confetti(n = 120) {
  const c = $('fx'), g = c.getContext('2d');
  const W = c.width = typeof window !== 'undefined' ? window.innerWidth : 800;
  const H = c.height = typeof window !== 'undefined' ? window.innerHeight : 600;
  const colors = ['#f2b01e', '#e5484d', '#4e8fe8', '#2a9d4b', '#a855c7', '#ff7aa8'];
  const ps = Array.from({ length: n }, () => ({
    x: Math.random() * W, y: -20 - Math.random() * H * 0.5, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4,
    s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, col: colors[Math.floor(Math.random() * colors.length)],
  }));
  const id = ++confettiRun;
  let frames = 0;
  const step = () => {
    if (id !== confettiRun) return;
    g.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vy += 0.05;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.col; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore();
    }
    if (++frames < 200) requestAnimationFrame(step); else g.clearRect(0, 0, W, H);
  };
  step();
}

// 화면 전체가 잠깐 색깔로 번쩍인다 (사망, 경고 등)
function flash(color = '#d33') {
  const f = $('flash');
  f.style.background = color;
  f.classList.remove('go');
  void f.offsetWidth; // 같은 애니메이션을 다시 시작하려고
  f.classList.add('go');
}
