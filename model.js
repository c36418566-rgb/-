// 감염 시뮬레이션 모델 (구획 모델 + 마을 구조 + 의료 부담)
// S 건강 → E1 잠복(전파 불가) → E2 잠복(전파 가능, 증상 전)
//   → 증상: I1 경증(집에서 쉼) 또는 I2 중증(병상이 있으면 입원)
//   → R 회복 또는 D 사망
const S = 0, E1 = 1, E2 = 2, I1 = 3, R = 4, V = 5, I2 = 6, D = 7;

const HOUSE_SIZES = [5, 4, 5, 4, 5, 4, 5, 4, 5, 4, 5, 4]; // 집 12채, 54명
const VACCINE_DELAY = 4; // 백신 접종 후 면역이 생기기까지 걸리는 날
const SEVERE_EXTRA_DAYS = 3; // 중증은 경증보다 더 오래 앓는다

class Village {
  // p=한 번 만날 때 전파 확률, contacts=하루 접촉 수, e1/e2/ill=각 구획 기간(일),
  // sympContact=증상이 나타난 뒤 접촉이 남는 비율, severe=중증 비율, beds=병상 수,
  // deathBed/deathNoBed=중증 환자의 사망 확률 (병상이 있을 때 / 없을 때)
  params = {
    p: 0.2, contacts: 4, e1: 2, e2: 2, ill: 5, sympContact: 0.3,
    severe: 0.2, beds: 4, deathBed: 0.05, deathNoBed: 0.4, elderMult: 1, // elderMult: 노인 중증 환자의 사망 위험 배수
    dayRiskBed: 0, dayRiskNoBed: 0, // 의료진 모드: 중증 환자가 매일 사망할 위험(병상이 있을 때/없을 때). 0이면 쓰지 않는다
  };

  constructor() {
    this.buildPeople();
    this.reset();
  }

  // 사람 만들기: 집마다 어른 2명, 아이 2명, (5인 가족은) 노인 1명
  buildPeople() {
    this.home = [];       // 사람 → 집 번호
    this.role = [];       // 'adult' | 'child' | 'elder'
    this.members = [];    // 집 → 사람 목록
    this.school = [];     // 낮에 학교에 가는 사람
    this.work = [];       // 낮에 직장에 가는 사람
    HOUSE_SIZES.forEach((size, h) => {
      this.members.push([]);
      const roles = ['adult', 'adult', 'child', 'child', 'elder'].slice(0, size);
      for (const r of roles) {
        const id = this.home.length;
        this.home.push(h);
        this.role.push(r);
        this.members[h].push(id);
        if (r === 'child') this.school.push(id);
        if (r === 'adult') this.work.push(id);
      }
    });
    this.size = this.home.length;
  }

  reset() {
    const n = this.size;
    this.state = new Array(n).fill(S);
    this.timer = new Array(n).fill(0);    // 현재 구획에 머문 날 수
    this.spread = new Array(n).fill(0);   // 이 사람이 옮긴 수
    this.inBed = new Array(n).fill(false); // 병상에 입원 중인가
    this.isolated = new Array(n).fill(false); // 검사·추적으로 찾아내 집에 격리했는가
    this.source = new Array(n).fill(-1);   // 누구에게 감염됐는가
    this.policy = {};                      // 켜 둔 방역정책 { 키: true }
    this.cost = 0;                         // 정책에 쓴 사회적 비용 누적
    this.vaccineUsed = false;
    this.vaccineDay = null;                // 백신 접종을 시작한 날
    this.vaccineDone = false;              // 면역이 실제로 생겼는가
    this.autoOff = {};                     // 정해진 날에 저절로 꺼지는 정책 { 키: 꺼지는 날 } (임시 휴교 등)
    this.variant = false;                  // 변이가 퍼졌는가 (사건 카드)
    this.budgetLimit = null;               // 예산 한도 (null이면 예산 없음: 연구소 모드)
    this.bankrupt = false;                 // 예산이 바닥나 정책이 중단됐는가
    this.complianceOn = false;             // 순응도 규칙을 쓰는가
    this.compliance = 100;                 // 시민 순응도 0~100
    this.pref = Array.from({ length: n }, () => Math.random()); // 사람마다 정해진 '말 잘 듣는 정도'
    this.newHistory = [];                  // 하루마다 새로 감염된 사람 수
    this.policyDays = {};                  // 정책별로 켜 둔 날 수
    this.maskP = new Array(n).fill(false); // 시민 모드: 이 사람이 마스크를 쓰는가
    this.stayP = new Array(n).fill(false); // 시민 모드: 이 사람이 집에만 머무는가
    this.workSick = new Array(n).fill(false); // 시민 모드: 아파도 쉬지 않고 나가는가
    this.manualAdmit = false;              // 의료진 모드: 입원을 직접 정한다
    this.myHouse = -1;                     // 시민 모드: 우리 집 번호
    this.incidents = [];                   // 이번 판에 일어날 사건 카드 계획 (정책관리자)
    this.incidentLog = [];                 // 내가 사건 카드에서 고른 선택들
    this.predicted = {};                   // 시민 모드: 이미 예상해 본 스위치
    this.predictNext = null;               // 정책관리자: 내일 신규 감염 예상 ('up' | 'same' | 'down')
    this.predictLast = null;               // 가장 최근 예상의 결과
    this.predictStats = { right: 0, total: 0 }; // 예상을 맞힌 횟수 / 해 본 횟수
    this.resultShown = false;              // 결과 화면을 이미 보여 줬는가
    this.reqAsked = false;                 // 이번 판에 중간 필수 퀴즈를 이미 냈는가
    this.lastDead = 0;                     // 직전까지의 사망자 수 (새 사망을 알아채려고)
    this.goalsDone = new Set();            // 이미 달성이 확정된 목표 (알림을 한 번만 보이려고)
    this.contactLog = Array.from({ length: n }, () => []); // 최근 5일간 만난 사람 기록 (접촉자 추적용)
    this.hideStates = false;               // 역학조사관 모드: 검사 전에는 병 상태가 보이지 않는다
    this.known = new Array(n).fill(false); // 검사나 증상 신고로 상태가 확인된 사람
    this.knownState = new Array(n).fill(S);// 확인한 시점의 상태 (그 뒤로 바뀌었을 수 있다)
    this.knownDay = new Array(n).fill(-1);
    this.traced = new Array(n).fill(false);// 접촉자 추적으로 '접촉자'로 지목된 사람
    this.tracedRisk = new Array(n).fill(null); // 접촉자 위험도 { level: 1~3, why: '같은 집' 등 }
    this.negTraced = 0;                    // 접촉자인데 음성이 나온 횟수
    this.tracedCase = new Array(n).fill(false); // 이미 추적을 마친 확진자
    this.traceLinks = [];                  // 추적으로 밝혀진 접촉 선 {from, to}
    this.kits = 0;                         // 하루에 쓸 수 있는 검사 키트
    this.kitsLeft = 0;
    this.tests = 0; this.positives = 0; this.foundHidden = 0; // 검사 수, 양성 수, 증상 없이 찾아낸 감염자 수
    this.firstPolicyDay = null;            // 처음 정책을 쓴 날
    this.minCompliance = 100;              // 가장 낮았던 순응도
    this.bankruptDay = null;               // 예산이 바닥난 날
    this.day = 0;
    this.finished = [];                   // 회복·사망한 사람이 옮긴 수 기록
    this.preCount = 0;                    // 증상 전(E2)에 일어난 전파 수
    this.totalSpread = 0;
    this.bedShortDays = 0;                // 중증 환자가 병상보다 많았던 날 수 (병상이 모자란 날)
    this.peakSevere = 0;                  // 한꺼번에 가장 많았던 중증 환자 수
    this.history = [];
    this.record();
  }

  infect(idx) {
    if (this.state[idx] !== S) return false;
    this.state[idx] = E1;
    this.timer[idx] = 0;
    return true;
  }

  vaccinate(idx) {
    if (this.state[idx] === S) this.state[idx] = V;
  }

  // 정책 효과의 강도: 순응도가 100이면 100%, 0이면 40%
  strength() {
    return this.complianceOn ? 0.4 + 0.6 * this.compliance / 100 : 1;
  }

  // 이 사람이 정책을 따르는가 (순응도가 낮을수록 따르지 않는 사람이 늘어난다)
  follows(i) {
    return this.pref[i] < this.strength();
  }

  // 남은 예산 (예산이 없으면 null)
  budget() {
    return this.budgetLimit === null ? null : Math.max(0, this.budgetLimit - this.cost);
  }

  // 낮에 있는 곳: 입원 중이면 병원, 증상이 있거나 격리 중이거나 노인이면 집,
  // 아이는 학교(휴교면 집), 어른은 직장(재택이면 집)
  daytimePlace(i) {
    if (this.inBed[i]) return 'hospital';
    const st = this.state[i];
    if (this.stayP[i] || st === D || this.isolated[i] || this.role[i] === 'elder') return 'home';
    if ((st === I1 || st === I2) && !this.workSick[i]) return 'home';
    if (this.role[i] === 'child') return this.policy.school && this.follows(i) ? 'home' : 'school';
    return this.policy.remote && this.follows(i) ? 'home' : 'work';
  }

  // 마스크를 쓰면 한 번 만날 때 전파 확률이 40% 줄어든다
  effP() {
    return this.params.p * (1 - (this.policy.mask ? 0.3 * this.strength() : 0));
  }

  // 병상 증설 정책을 켜면 병상이 6개 늘어난다
  bedCap() {
    return this.params.beds + (this.policy.beds ? 6 : 0);
  }

  // 정책 켜고 끄기. 예산이 모자라면 켜지 못하고 false를 돌려준다.
  // 백신은 한 번만 접종할 수 있다 (건강한 사람의 30%가 면역)
  setPolicy(key, on) {
    if (on && this.bankrupt) return false;
    if (key === 'vaccine') {
      if (this.vaccineUsed || !on) return true;
      if (this.budgetLimit !== null && this.cost + POLICIES.find(p => p.key === 'vaccine').onceCost > this.budgetLimit) return false;
      this.vaccineUsed = true;
      this.policy.vaccine = true;
      this.vaccineDay = this.day; // 접종은 하루 이틀로 끝나지 않는다: VACCINE_DELAY일 뒤에 면역이 생긴다
      this.cost += POLICIES.find(p => p.key === 'vaccine').onceCost;
      return true;
    }
    this.policy[key] = on;
    return true;
  }

  // 증상이 나타난 사람 i와 접촉한 감염자(i를 감염시킨 사람, i가 감염시킨 사람)의 70%를 찾아 격리
  traceContacts(i) {
    for (let j = 0; j < this.size; j++) {
      const linked = this.source[j] === i || this.source[i] === j;
      if (linked && (this.state[j] === E1 || this.state[j] === E2) && Math.random() < 0.7 * this.strength()) this.isolated[j] = true;
    }
  }

  // 검사 확대: 증상 전 전파자(E2)를 하루 30%씩 찾아 격리
  runTests() {
    for (let i = 0; i < this.size; i++) {
      if (this.state[i] === E2 && Math.random() < 0.3 * this.strength()) this.isolated[i] = true;
    }
  }

  count(st) {
    return this.state.filter(v => v === st).length;
  }

  // 감염 중인 사람 수 (E1+E2+I1+I2)
  active() {
    return this.count(E1) + this.count(E2) + this.count(I1) + this.count(I2);
  }

  bedsUsed() {
    return this.inBed.filter(Boolean).length;
  }

  // 입원하지 못하고 집에서 앓는 중증 환자 수
  waiting() {
    return this.state.filter((st, i) => st === I2 && !this.inBed[i]).length;
  }

  // 소수 접촉 수는 확률로 반올림한다 (1.2 → 80%는 1명, 20%는 2명)
  contactsFor(st, i) {
    // 증상 전(E2)이거나, 아픈데도 쉬지 않고 나다니는 사람은 평소처럼 접촉한다. 격리된 사람은 가족만 만난다
    const full = (st === E2 || this.workSick[i]) && !this.isolated[i];
    const c = full ? this.params.contacts : this.params.contacts * this.params.sympContact;
    return Math.floor(c) + (Math.random() < c - Math.floor(c) ? 1 : 0);
  }

  // 접촉 기록: 최근 5일 동안 i가 만난 사람
  logContact(i, j) {
    const L = this.contactLog[i];
    L.push({ j, day: this.day });
    while (L.length && this.day - L[0].day > 5) L.shift();
  }

  pickFrom(list, self) {
    const others = list.filter(j => j !== self);
    return others.length ? others[Math.floor(Math.random() * others.length)] : -1;
  }

  // 접촉 상대 고르기. 증상자는 집에서 가족만 만난다.
  // 그 밖에는 가족 40%, 학교·직장 40%, 길에서 마주친 사람 20%
  pickPartner(i, st) {
    const family = { j: this.pickFrom(this.members[this.home[i]], i), kind: 'home' };
    if (this.stayP[i] || (st !== E2 && !this.workSick[i]) || this.isolated[i]) return family;
    const r = Math.random();
    if (r < 0.4) return family;
    // 휴교·재택이면 학교·직장 접촉은 집(가족)으로 바뀐다
    if (r < 0.8 && ((this.role[i] === 'child' && this.policy.school && this.follows(i)) || (this.role[i] === 'adult' && this.policy.remote && this.follows(i)))) return family;
    const group = this.role[i] === 'child' ? this.school : this.role[i] === 'adult' ? this.work : null;
    if (r < 0.8 && group) return { j: this.pickFrom(group, i), kind: 'place' };
    return { j: this.pickFrom(this.home.map((_, k) => k), i), kind: 'street' };
  }

  // 한 명을 입원시킨다 (의료진 모드). 빈 병상이 있고 대기 중인 중증 환자일 때만
  admit(i) {
    if (this.state[i] !== I2 || this.inBed[i] || this.bedsUsed() >= this.bedCap()) return false;
    this.inBed[i] = true;
    return true;
  }

  // 빈 병상이 있으면 입원 못 한 중증 환자를 차례로 입원시킨다
  admitWaiting() {
    if (this.manualAdmit) return; // 의료진이 직접 정한다
    let used = this.bedsUsed();
    for (let i = 0; i < this.size && used < this.bedCap(); i++) {
      if (this.state[i] === I2 && !this.inBed[i]) { this.inBed[i] = true; used++; }
    }
  }

  // 하루 진행: 전파 → 구획 이동 → 입원 → 새 감염자 등록. 새 감염 목록을 돌려준다
  step() {
    const { e1, e2, ill, severe, deathBed, deathNoBed } = this.params;
    for (const k of Object.keys(this.autoOff)) { // 임시 정책이 끝나는 날
      if (this.day >= this.autoOff[k]) { this.policy[k] = false; delete this.autoOff[k]; }
    }
    if (this.vaccineDay !== null && !this.vaccineDone && this.day >= this.vaccineDay + VACCINE_DELAY) {
      this.vaccineDone = true; // 건강한 사람의 30%가 면역을 얻는다
      const healthy = [];
      this.state.forEach((st, i) => { if (st === S) healthy.push(i); });
      healthy.sort(() => Math.random() - 0.5);
      healthy.slice(0, Math.round(healthy.length * 0.3)).forEach(i => this.vaccinate(i));
    }
    const p = this.effP();
    const newly = [];
    for (let i = 0; i < this.size; i++) {
      const st = this.state[i];
      if (st !== E2 && st !== I1 && st !== I2) continue; // E1은 전파하지 못한다
      if (this.inBed[i]) continue;                        // 입원 환자는 격리되어 있다
      const n = this.contactsFor(st, i);
      for (let c = 0; c < n; c++) {
        const { j, kind } = this.pickPartner(i, st);
        if (j >= 0) this.logContact(i, j);
        const away = j >= 0 && kind !== 'home' && this.stayP[j]; // 집에 머무는 사람은 밖에서 만날 수 없다
        const maskMult = j >= 0 ? (this.maskP[i] ? 0.6 : 1) * (this.maskP[j] ? 0.6 : 1) : 1;
        if (j >= 0 && !away && this.state[j] === S && !newly.some(o => o.to === j) && Math.random() < p * maskMult) {
          newly.push({ from: i, to: j, pre: st === E2, kind });
        }
      }
    }
    if (this.policy.test) this.runTests();
    for (let i = 0; i < this.size; i++) {
      const st = this.state[i];
      if (st !== E1 && st !== E2 && st !== I1 && st !== I2) continue;
      this.timer[i]++;
      if (st === I2 && this.params.dayRiskNoBed > 0) { // 중증 환자는 매일 위험이 쌓이고, 병상이 없으면 훨씬 크다
        const m = this.role[i] === 'elder' ? this.params.elderMult : 1;
        if (Math.random() < Math.min(0.9, (this.inBed[i] ? this.params.dayRiskBed : this.params.dayRiskNoBed) * m)) {
          this.state[i] = D; this.inBed[i] = false; this.finished.push(this.spread[i]);
          continue;
        }
      }
      if (st === E1 && this.timer[i] >= e1) { this.state[i] = E2; this.timer[i] = 0; }
      else if (st === E2 && this.timer[i] >= e2) {
        this.state[i] = Math.random() < severe ? I2 : I1; // 증상이 나타나며 경증·중증이 갈린다
        this.timer[i] = 0;
        if (this.policy.trace) this.traceContacts(i);
      } else if (st === I1 && this.timer[i] >= ill) {
        this.state[i] = R;
        this.finished.push(this.spread[i]);
      } else if (st === I2 && this.timer[i] >= ill + SEVERE_EXTRA_DAYS) {
        const mult = this.role[i] === 'elder' ? this.params.elderMult : 1; // 노인은 더 위험하다
        const die = Math.random() < Math.min(0.95, (this.inBed[i] ? deathBed : deathNoBed) * mult);
        this.state[i] = die ? D : R;
        this.inBed[i] = false;
        this.finished.push(this.spread[i]);
      }
    }
    this.admitWaiting();
    if (this.count(I2) > this.bedCap()) this.bedShortDays++; // 병상보다 중증 환자가 많으면 모자란 날 (직접 입원시키는 모드에서 '아직 입원 안 시킨 사람'을 세면 안 된다)
    this.peakSevere = Math.max(this.peakSevere, this.count(I2));
    for (const o of newly) {
      this.infect(o.to);
      this.source[o.to] = o.from;
      this.spread[o.from]++;
      this.totalSpread++;
      if (o.pre) this.preCount++;
    }
    this.day++;
    this.newHistory.push(newly.length);
    this.kitsLeft = this.kits;
    if (typeof POLICIES !== 'undefined') {
      let fatigue = 0;
      for (const pol of POLICIES) {
        if (!this.policy[pol.key]) continue;
        this.cost += pol.cost;
        fatigue += pol.fatigue || 0;
        this.policyDays[pol.key] = (this.policyDays[pol.key] || 0) + 1;
        if (this.firstPolicyDay === null) this.firstPolicyDay = this.day;
      }
      // 불편한 정책을 오래 켜 둘수록 순응도가 떨어지고, 정책이 없으면 조금씩 회복된다
      if (this.complianceOn) {
        this.compliance = Math.min(100, Math.max(0, this.compliance - fatigue + 1.5));
        this.minCompliance = Math.min(this.minCompliance, this.compliance);
      }
    }
    if (this.budgetLimit !== null && this.cost >= this.budgetLimit && !this.bankrupt) {
      this.bankrupt = true; // 예산이 바닥나면 모든 정책이 중단된다
      this.bankruptDay = this.day;
      this.policy = {};
    }
    this.record();
    return newly;
  }

  record() {
    this.history.push({
      s: this.count(S), e1: this.count(E1), e2: this.count(E2),
      i1: this.count(I1), i2: this.count(I2), r: this.count(R),
      d: this.count(D), v: this.count(V), bed: this.bedsUsed(),
    });
  }

  // 초기에 끝난(회복·사망) 환자 최대 10명이 평균 몇 명에게 옮겼는지 (실제 R0).
  // 유행 끝까지 평균하면 항상 1에 가까워지므로, 아직 면역자가 적은 초기만 본다
  measuredR() {
    if (this.finished.length === 0) return null;
    const early = this.finished.slice(0, 10);
    return early.reduce((a, b) => a + b, 0) / early.length;
  }

  // 이론값: 확률 × 접촉 수 × (증상 전 전파 기간 + 증상 기간 × 접촉 비율). E1은 전파가 없으므로 빠진다
  theoreticalR() {
    const { contacts, e2, ill, sympContact } = this.params;
    return this.effP() * contacts * (e2 + ill * sympContact);
  }

  // 전체 전파 중 증상이 나타나기 전에 일어난 비율 (0~1)
  preShare() {
    return this.totalSpread === 0 ? null : this.preCount / this.totalSpread;
  }

  isOver() {
    return this.day > 0 && this.active() === 0;
  }
}
