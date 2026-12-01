// 정책관리자 난이도 확인: 여러 전략으로 N판씩 돌려 평균 별 수를 본다 (node polsim.js [판수])
const t = require('./harness'); const A = t.A;
const N = Number(process.argv[2] || 150);
const strategies = {
  '정책 없음': () => {},
  '마스크만': (v) => { v.setPolicy('mask', true); },
  '마스크+백신': (v) => { v.setPolicy('mask', true); if (!v.vaccineUsed) v.setPolicy('vaccine', true); },
  '마스크+백신+추적': (v) => { v.setPolicy('mask', true); v.setPolicy('trace', true); if (!v.vaccineUsed) v.setPolicy('vaccine', true); },
  '똑똑한 운영': (v) => { // 필요할 때 켜고 병상 증설
    v.setPolicy('mask', true); if (!v.vaccineUsed) v.setPolicy('vaccine', true);
    if (v.day >= 2) v.setPolicy('trace', true);
    if (v.day >= 4 && v.count(6) >= v.bedCap() - 1 && !v.policy.beds) v.setPolicy('beds', true);
    if (v.compliance < 55) { v.setPolicy('trace', false); v.setPolicy('test', false); }
  },
};
for (const [name, act] of Object.entries(strategies)) {
  let stars = 0, three = 0, inf = 0;
  for (let n = 0; n < N; n++) {
    t.startRole('policy'); const v = A.village;
    while (!v.isOver() && v.day < 20) { act(v); v.step(); }
    const sc = A.currentScenario(); const s = sc.goals.filter(g => g.met(v)).length;
    stars += s; if (s === 3) three++; inf += v.size - v.count(0) - v.count(5);
  }
  console.log(name.padEnd(14), '평균 ★', (stars / N).toFixed(2), '| ★★★ 비율', Math.round(three / N * 100) + '%', '| 평균 감염', (inf / N).toFixed(1));
}
process.exit(0);
