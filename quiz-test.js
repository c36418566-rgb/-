// 필수 퀴즈 점검: node tests/quiz-test.js
const t = require('./harness');
const { A, mk, store, flush } = t;
let fail = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fail++; };
const R = A.ROLES;
ok(A.REQ_QUIZZES.length === 8 && R.every(r => A.REQ_QUIZZES.filter(q => q.role === r.key).length === 2), '역할마다 필수 퀴즈 2개(총 8개)');
ok(A.REQ_QUIZZES.every(q => q.options.length === 4 && q.hint && q.why), '모든 퀴즈: 보기 4개, 힌트·해설 있음');
const longest = A.REQ_QUIZZES.filter(q => q.options[0].length > Math.max(...q.options.slice(1).map(o => o.length))).length;
ok(longest <= 4, `정답이 가장 긴 보기인 퀴즈 ${longest}/8 (절반 이하여야 눈치로 못 맞힘)`);
const shortest = A.REQ_QUIZZES.filter(q => q.options[0].length < Math.min(...q.options.slice(1).map(o => o.length))).length;
ok(shortest <= 3, `정답이 가장 짧은 보기인 퀴즈 ${shortest}/8`);
// 정답 위치 분포 (섞기 점검)
const sf = A.shuffleOptions || null;
const counts = [0, 0, 0, 0]; for (let i = 0; i < 2000; i++) { const s = (A.shuffleOptions || (()=>({answer:0})))({ options: ['a', 'b', 'c', 'd'], answer: 0 }); counts[s.answer]++; }
ok(counts.every(c => c > 380 && c < 620), '정답 위치 분포: ' + counts.join('/') + ' (2000회, 고르게 섞임)');

const forceGoals = n => A.currentScenario().goals.forEach((g, i) => { g.met = () => i < n; });
const btns = () => mk('result').children.flatMap(c => c.children || []);
const rightBtn = (q, wrap) => wrap.children.find(b => b.textContent === q.options[0]);
// 결과 화면 게이트
t.startRole('epi'); forceGoals(3); A.village.resultShown = false; A.finishScenario(); flush();
const next = btns().find(b => /다음 단계/.test(b.textContent || ''));
ok(next && next.disabled === true, '필수 퀴즈 전: 다음 단계 버튼 비활성');
ok(A.passOf(R[0]) < 2 && !A.isUnlocked(R[1]), '필수 퀴즈 전: 통과로 인정 안 됨(시민 잠김)');
ok(A.bestOf(R[0]) === 2, '필수 퀴즈 전: 기록은 ★2까지만');
ok(A.triesOf(R[0]) === 0, '별 3개 판은 도전 횟수에 안 셈');
const rb = mk('result').children.find(c => c.className === 'reqbox'); ok(!!rb, '필수 퀴즈 박스 표시');
const pend = A.pendingQuizzes('epi'); ok(pend.length === 2, '대기 퀴즈 2개');
let wrap = rb.children.find(c => c.className === 'rq');
const wrong = wrap.children.find(b => b.className === 'opt' && b.textContent !== pend[0].options[0]); wrong.onclick();
ok(wrong.disabled && /힌트/.test(wrap.children.find(c => c.className.startsWith('rq-msg')).textContent), '오답: 힌트 표시, 그 보기 막힘, 계속 풀 수 있음');
ok(!store['quiz.' + pend[0].id], '오답으로는 풀림 처리 안 됨');
rightBtn(pend[0], wrap).onclick();
ok(store['quiz.' + pend[0].id] === '1', '첫 퀴즈 정답 → 저장');
ok(next.disabled === true, '퀴즈 1개만 풀면 아직 비활성');
wrap = rb.children.filter(c => c.className === 'rq')[1]; ok(!!wrap, '둘째 퀴즈가 이어서 나옴');
rightBtn(pend[1], wrap).onclick();
ok(next.disabled === false, '둘 다 풀면 다음 단계 버튼 활성');
ok(A.passOf(R[0]) === 3 && A.isUnlocked(R[1]) && A.bestOf(R[0]) === 3, '퀴즈 완료 후 통과 인정, 시민 해금');
// 이미 푼 뒤 재도전은 퀴즈 없이 바로 통과
t.startRole('epi'); forceGoals(3); A.village.resultShown = false; A.finishScenario(); flush();
ok(!mk('result').children.some(c => c.className === 'reqbox'), '푼 뒤 재도전: 필수 퀴즈 안 나옴');
// 중간 퀴즈 트리거
for (const r of R) {
  t.startRole(r.key); const v = A.village;
  ok(A.midQuizDue(v) === null || r.key === 'x', `${r.key}: 시작 직후엔 중간 퀴즈 안 나옴`);
  v.day = 9; v.reqAsked = false; delete store['quiz.' + r.key.replace('citizen', 'cit').replace('medic', 'med').replace('policy', 'pol') + '-mid'];
  const q = A.midQuizDue(v); ok(q && q.kind === 'mid' && q.role === r.key, `${r.key}: 정해진 날이 되면 중간 퀴즈가 나옴`);
}
console.log(fail ? `\n실패 ${fail}건` : '\n전부 통과'); process.exit(fail ? 1 : 0);
