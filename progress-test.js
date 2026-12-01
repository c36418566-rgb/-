// 잠금·별·보상·소리 점검: node tests/progress-test.js
const t = require('./harness');
const { A, mk, store, sounds, flush, clickHandlers } = t;
let fail = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fail++; };
const R = A.ROLES;
A.REQ_QUIZZES.forEach(q => { store['quiz.' + q.id] = '1'; }); // 기존 규칙 점검은 필수 퀴즈를 이미 푼 상태에서 한다(퀴즈 점검은 quiz-test.js)
const forceGoals = (role, n) => { const sc = A.currentScenario(); sc.goals.forEach((g, i) => { g._m = g._m || g.met; g.met = () => i < n; }); };
const play = (role, n) => { t.startRole(role.key); forceGoals(role, n); A.village.resultShown = false; A.finishScenario(); flush(); };
const btnLabels = () => mk('result').children.flatMap(c => c.children || []).map(b => b.textContent);

// 1. 처음 상태
ok(A.isUnlocked(R[0]) && !A.isUnlocked(R[1]) && !A.isUnlocked(R[2]) && !A.isUnlocked(R[3]), '처음엔 1단계만 열림');
ok(!A.allPassed(), '처음엔 연구소 잠김');
A.showRoleSelect();
ok(mk('btn-lab').disabled === true, '연구소 버튼 비활성');

// 2. 별 2개 (1회차)
play(R[0], 2);
ok(A.triesOf(R[0]) === 1 && A.bestOf(R[0]) === 2 && !A.isUnlocked(R[1]), '★2: 도전 1회, 다음 단계 안 열림');
ok(!btnLabels().some(l => /통과/.test(l)), '1회차엔 ★★로 통과 버튼 없음');
// 같은 판 중복 기록 없음
A.finishScenario();
ok(A.triesOf(R[0]) === 1, '같은 판 결과 이중 기록 안 됨');
play(R[0], 1); play(R[0], 2);
ok(A.triesOf(R[0]) === 3 && A.canPassWithTwo(R[0]), '3회 도전 후 ★★ 통과 가능');
ok(btnLabels().some(l => /★★로 통과/.test(l)), '★★로 통과 버튼 표시');
const b = mk('result').children.flatMap(c => c.children || []).find(x => /★★로 통과/.test(x.textContent)); b.onclick(); flush();
ok(A.passOf(R[0]) === 2 && A.isUnlocked(R[1]), '★★로 통과 → 시민 해금');

// 3. 별 3개
play(R[1], 3);
ok(A.passOf(R[1]) === 3 && A.isUnlocked(R[2]), '★3 → 의료진 해금');
ok(btnLabels().some(l => /다음 단계/.test(l)), '다음 단계 버튼 표시');
ok(!A.isUnlocked(R[3]), '정책관리자는 아직 잠김');
// 별 0개
play(R[2], 0);
ok(A.triesOf(R[2]) === 1 && !A.canPassWithTwo(R[2]), '★0: 통과 불가');
play(R[2], 3);
play(R[3], 3);
ok(A.allPassed(), '네 단계 통과 → 연구소 열림');
A.showRoleSelect();
ok(mk('btn-lab').disabled !== true && mk('btn-cert').hidden === false, '연구소 버튼 활성, 수료증 버튼 표시');
A.showCertificate();
ok(mk('certificate').hidden === false, '수료증 표시');
mk('cert-name').value = '민지'; mk('cert-name').oninput();
ok(store.playerName === '민지', '이름 저장');
mk('cert-print').onclick();
ok(sounds.some(s => s.print), '인쇄 호출');

// 4. unlock=all
t.env.location.search = '?unlock=all';
Object.keys(store).filter(k => /^(best|pass|tries)\./.test(k)).forEach(k => delete store[k]);
ok(R.every(r => A.isUnlocked(r)), '?unlock=all이면 모두 열림');
t.env.location.search = '';
ok(!A.isUnlocked(R[1]), '주소 옵션 없으면 다시 잠김');

// 5. 소리
const names = Object.keys(A.SFX);
sounds.length = 0;
names.forEach(n => { const before = sounds.length; A.sfx(n, 1); if (sounds.length === before) { ok(false, 'sfx 무음: ' + n); } });
ok(names.length >= 13, `효과음 ${names.length}종 모두 소리 생성`);
ok(sounds.some(s => s.type === 'sawtooth'), 'death는 톱니파');
sounds.length = 0; A.setMuted(true);
A.sfx('good'); ok(sounds.length === 0 && store.muted === '1', '음소거: 소리 없음, 설정 저장');
A.setMuted(false); ok(store.muted === '0', '음소거 해제 저장');
ok(clickHandlers.length > 0, '문서 클릭 리스너 등록됨');
clickHandlers.forEach(f => f({ target: { id: 'x', closest: () => ({ id: 'x' }) } }));
ok(A.snd.started, '첫 클릭에 배경음 시작');
A.snd.timer && clearInterval(A.snd.timer);
console.log(fail ? `\n실패 ${fail}건` : '\n전부 통과');
process.exit(fail ? 1 : 0);
