/* =========================================================================
 * MDI Safety Governance AI :: 규칙 기반 엔진 (window.MDIE)
 * -------------------------------------------------------------------------
 * - 모든 함수는 project 객체를 읽기만 한다(deriveTasks 등은 결과만 반환).
 * - 법적 규칙은 검증 전(verified:false)이므로 판단 결과는 "제안(잠정)"이다.
 * - 입력이 없거나 상충하면 비대상으로 판정하지 않고 "추가 확인 필요"를 반환한다.
 * ========================================================================= */
window.MDIE = (function () {
  'use strict';
  const M = window.MDI;

  /* ---------------- 날짜·반기 ---------------- */
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => iso(new Date());
  const hk = (y, h) => y + '-H' + h;
  const halfRange = (y, h) => (h === 1 ? { start: y + '-01-01', end: y + '-06-30' } : { start: y + '-07-01', end: y + '-12-31' });
  function halfState(y, h, t) {
    const r = halfRange(y, h); t = t || today();
    if (t < r.start) return 'future';
    if (t > r.end) return 'ended';
    return 'current';
  }
  const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
  function currentHalf() { const d = new Date(); return { year: d.getFullYear(), half: d.getMonth() < 6 ? 1 : 2 }; }
  const prevHalf = p => (p.half === 2 ? { year: p.year, half: 1 } : { year: p.year - 1, half: 2 });
  const num = v => { if (v === '' || v == null) return null; const n = Number(v); return isFinite(n) ? n : null; };
  const resMeta = v => M.RES.find(r => r.v === v);
  const appMeta = v => M.APP.find(a => a.v === v);
  const uid = pre => pre + Math.random().toString(36).slice(2, 8);

  /* ---------------- 프로젝트 ---------------- */
  function newWorkplace(name, type) {
    return { id: uid('w'), name: name || '본사', type: type || '본사', address: '', business: '', industry: '', ksic: '', workers: '', office: '', nonOffice: '',
      production: '', field: '', sales: '', daily: '', fixed: '', foreign: '', dispatch: '', subcontract: '', gig: '', shift: '', constAmount: '', manager: '',
      indep: '', works: [], officeQ: {}, officeNote: '' };
  }
  function newProject(name, virtual) {
    const c = currentHalf();
    return { id: uid('p'), name: name || '새 컨설팅 프로젝트', virtual: !!virtual, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      company: { name: '', ceo: '', rep: '', bizNo: '', orgType: '', industry: '', ksic: '', products: '', clients: '', workersTotal: '', manager: '', managerTitle: '', phone: '', email: '', diagDate: today(), projectName: '' },
      workplaces: [newWorkplace('본사', '본사')],
      override: {}, applLog: [], dx: {}, reviews: {}, tasks: [], snapshots: [], audit: [],
      period: { year: c.year, half: c.half } };
  }
  const log = (p, msg) => { p.audit.push({ at: new Date().toISOString(), msg: msg }); if (p.audit.length > 300) p.audit.shift(); };

  /* ---------------- 사무직 전용 12문항 ---------------- */
  function officeOnly(wp) {
    const q = wp.officeQ || {};
    const reasons = [];
    const miss = M.OFFICE_Q.filter(o => !q[o.n]).map(o => o.n);
    if (miss.length) return { r: 'check', label: '추가 확인 필요', reasons: ['미응답 문항: ' + miss.join(', ') + ' (' + miss.length + '/12) — 일부 응답만으로 전용 여부를 판단하지 않습니다.'] };
    const work = [2, 3, 4, 5, 6, 7, 8, 9].filter(n => q[n] === 'y');
    const nonOffice = num(wp.nonOffice);
    if (q[1] === 'n') return { r: 'no', label: '해당 아님(비사무직 업무 존재)', reasons: ['Q1: 모든 근로자가 사무업무에 종사하지 않음 — 사무직 일부 존재만으로 전용 사업장으로 보지 않습니다.'] };
    if (work.length) {
      const base = ['Q' + work.join(', Q') + ': 비사무 성격의 업무 수행 응답'];
      return q[1] === 'y'
        ? { r: 'check', label: '추가 확인 필요(응답 상충)', reasons: ['Q1은 "모두 사무업무"이나 ' + base[0] + ' — 실제 업무 확인 필요'] }
        : { r: 'no', label: '해당 아님(비사무직 업무 존재)', reasons: base };
    }
    if (nonOffice != null && nonOffice > 0) reasons.push('인원 구성의 비사무직 ' + nonOffice + '명 입력과 Q1 응답이 상충 — 확인 필요');
    if (q[12] === 'n') reasons.push('Q12: 직무기술서와 실제 업무가 불일치 — 실제 업무 기준 재확인 필요');
    if (q[10] === 'y' && (q[11] === 'ps' || q[11] === 'unk')) reasons.push('Q10·Q11: 분리된 현장·공장이 본사 지휘 하에 운영되거나 불명확 — 사업장 독립성·판단 단위 확인 필요');
    if (q[10] === 'y' && q[11] === 'none') reasons.push('Q10(분리됨)과 Q11(분리 사업장 없음) 응답이 상충');
    if (q[10] === 'n' && q[11] && q[11] !== 'none') reasons.push('Q10(분리 안 됨)과 Q11 응답이 상충');
    if (reasons.length) return { r: 'check', label: '추가 확인 필요', reasons: reasons };
    return { r: 'likely', label: '사무직 전용 해당 가능(잠정)', reasons: ['12개 문항 모두 사무직 전용과 일관됨 — 행정해석 원문·현재 유효성 및 실제 업무 확인 후 확정'] };
  }

  /* ---------------- 적용성 판단 (제안값) ---------------- */
  function applicability(p) {
    const wps = p.workplaces || [];
    const total = wps.reduce((s, w) => s + (num(w.workers) || 0), 0);
    const co = num(p.company.workersTotal);
    const compTotal = co != null && co > 0 ? co : total;
    const rows = wps.map(w => {
      const n = num(w.workers);
      let prop, why, rule = ['R-APP-001'];
      if (n == null) { prop = 'check'; why = '상시근로자 수 미입력 — 판단 불가'; }
      else if (n < 5) {
        if (compTotal >= 5) { prop = 'cond'; why = '사업장 ' + n + '명(5명 미만)이나 법인 전체 ' + compTotal + '명 — 판단 단위(사업/사업장) 확인 필요'; rule.push('R-APP-002'); }
        else { prop = 'exclude'; why = '상시근로자 ' + n + '명(5명 미만) — 적용 제외(제안)'; }
      } else { prop = 'apply'; why = '상시근로자 ' + n + '명(5명 이상) — 적용 대상(제안)'; }
      const off = officeOnly(w);
      let oh, ohWhy; const ohRule = ['R-OSH-001', 'R-OFF-001'];
      if (off.r === 'likely') { oh = 'cond'; ohWhy = '사무직 전용 해당 가능 → 산안법 일부 규정(안전보건관리체제·교육 등) 적용 제외 후보. 별표 1·업종·예외조항 대조 전까지 확정 불가 (산안법 전체 제외 아님)'; }
      else { oh = 'check'; ohWhy = (off.r === 'no' ? '사무직 전용 아님 → 별표 1의 다른 유형(업종·규모) 해당 여부는 DB 미구축으로 확인 필요' : '사무직 전용 여부 미확정 → 추가 확인 필요'); }
      const k1 = 'jc:' + w.id, k2 = 'oh:' + w.id;
      const o1 = p.override[k1], o2 = p.override[k2];
      return { wp: w, workers: n, office: off,
        jc: { prop: prop, why: why, rule: rule, key: k1, ov: o1 || null, eff: o1 ? o1.value : prop },
        oh: { prop: oh, why: ohWhy, rule: ohRule, key: k2, ov: o2 || null, eff: o2 ? o2.value : oh } };
    });
    let proj = 'check';
    if (rows.length) {
      const effs = rows.map(r => r.jc.eff);
      proj = effs.indexOf('apply') >= 0 ? 'apply' : effs.indexOf('cond') >= 0 ? 'cond' : effs.indexOf('check') >= 0 ? 'check' : 'exclude';
    }
    return { rows: rows, project: proj, compTotal: compTotal, total: total };
  }

  /* ---------------- 진단 지표 상태 ---------------- */
  const effApp = (p, id) => (p.dx[id] && p.dx[id].app) || M.IND_MAP[id].defApp;
  const effRes = (p, id) => (p.dx[id] && p.dx[id].res) || '';

  function metrics(p) {
    const m = { total: M.INDICATORS.length, apply: 0, cond: 0, exclude: 0, check: 0, applicable: 0, done: 0, met: 0, part: 0, unmet: 0, unk: 0, due: 0, na: 0, unrated: 0,
      denom: 0, rate: null, exclNoReason: 0, metNoEvid: 0, unmetLegal: [], partLegal: [], unkList: [], byArea: {}, tasksTotal: p.tasks.length,
      tasksDone: p.tasks.filter(t => t.status === 'done').length };
    M.AREAS.forEach(a => { if (a.key !== 'F') m.byArea[a.key] = { total: 0, applicable: 0, met: 0, part: 0, unmet: 0, unk: 0, due: 0, na: 0, unrated: 0, denom: 0, rate: null }; });
    M.INDICATORS.forEach(i => {
      const app = effApp(p, i.id), res = effRes(p, i.id), s = p.dx[i.id] || {}, a = m.byArea[i.area];
      m[app]++; a.total++;
      if (app === 'exclude') { if (!s.exclReason || !s.exclBasis) m.exclNoReason++; return; }
      if (app === 'check') return;
      m.applicable++; a.applicable++;
      if (res === '') { m.unrated++; a.unrated++; } else { m.done++; m[res]++; a[res]++; }
      if (res === 'met' && !s.evid) m.metNoEvid++;
      if (res === 'na' && (!s.exclReason || !s.exclBasis)) m.exclNoReason++;
      if (res === 'unmet' && i.kind === 'legal') m.unmetLegal.push(i.id);
      if (res === 'part' && i.kind === 'legal') m.partLegal.push(i.id);
      if (res === 'unk' || res === '') m.unkList.push(i.id);
    });
    const fin = o => { o.denom = o.applicable - o.due - o.na; o.rate = o.denom > 0 ? Math.round((o.met / o.denom) * 1000) / 10 : null; };
    fin(m); Object.keys(m.byArea).forEach(k => fin(m.byArea[k]));
    return m;
  }

  /* ---------------- 반기 점검 ---------------- */
  const getRev = (p, key) => p.reviews[key] || { items: {}, checks: {}, finalized: [], note: '' };
  const periodOf = key => { const m = /^(\d{4})-H([12])$/.exec(key); return { year: +m[1], half: +m[2] }; };

  function suggestVerdict(F, chk) {
    const st = { yes: 0, partial: 0, no: 0, unk: 0, na: 0, blank: 0 };
    F.checks.forEach(c => { const a = chk[c.n] || ''; if (a) st[a]++; else st.blank++; });
    const applicable = F.checks.length - st.na;
    let v;
    if (applicable === 0) v = 'na';
    else if (st.yes + st.partial + st.no + st.unk === 0) v = '';
    else if (st.no === 0 && st.partial === 0 && st.unk === 0 && st.blank === 0) v = 'met';
    else if (st.yes + st.partial === 0 && st.no > 0) v = 'unmet';
    else if (st.no > 0 || st.partial > 0) v = 'part';
    else v = 'unk';
    return { v: v, st: st, answered: F.checks.length - st.blank };
  }

  function itemInfo(p, key, fid) {
    const F = M.F_MAP[fid], rv = getRev(p, key), it = rv.items[fid] || {}, chk = rv.checks[fid] || {};
    const per = periodOf(key), hs = halfState(per.year, per.half);
    const app = it.app || F.defApp;
    const sg = suggestVerdict(F, chk);
    let sug = sg.v;
    if (app === 'exclude') sug = 'na';
    else if (app === 'check') sug = '';
    else if (hs === 'future') sug = 'due';
    else if (hs === 'current' && it.conducted !== 'yes' && sg.st.no === 0 && sug !== 'met') sug = 'due';
    const verdict = it.verdict || sug;
    let legal;
    if (app === 'exclude') legal = 'na';
    else if (sg.st.no > 0) legal = 'gap';
    else if (sg.st.partial > 0) legal = 'partial';
    else if (sg.answered === 0 || sg.st.unk > 0 || sg.st.blank > 0) legal = 'unk';
    else legal = 'met';
    const defSites = p.workplaces.length;
    const sitesTotal = num(it.sitesTotal) != null ? num(it.sitesTotal) : defSites;
    const sitesDone = num(it.sitesDone);
    const tT = num(it.targetsTotal), tD = num(it.targetsDone);
    const tasks = p.tasks.filter(t => t.source === 'rv:' + key + ':' + fid);
    return { F: F, it: it, chk: chk, app: app, st: sg.st, answered: sg.answered, suggested: sug, verdict: verdict, isSuggested: !it.verdict, legal: legal, hs: hs,
      sitesTotal: sitesTotal, sitesDone: sitesDone, sitesMiss: sitesDone != null ? Math.max(0, sitesTotal - sitesDone) : null,
      targetsTotal: tT, targetsDone: tD, targetsMiss: tT != null && tD != null ? Math.max(0, tT - tD) : null,
      tasks: tasks.length, tasksDone: tasks.filter(t => t.status === 'done').length };
  }
  const tagAns = (info, tag) => { const c = info.F.checks.find(x => x.k === tag); return c ? (info.chk[c.n] || '') : ''; };

  /* 누락 자동 검출 21종 */
  function detect(p, key) {
    const per = periodOf(key), hs = halfState(per.year, per.half), t = today();
    const out = [];
    const infos = {}; M.F_ITEMS.forEach(F => { infos[F.id] = itemInfo(p, key, F.id); });
    const active = M.F_ITEMS.filter(F => infos[F.id].app !== 'exclude');
    const mk = (no, fid, sev, detail, td) => {
      if (td !== false && hs === 'current' && sev !== 'ok') sev = 'pending';
      out.push({ no: no, fid: fid || null, sev: sev, detail: detail });
    };
    if (hs === 'future') return { hs: hs, list: [], infos: infos };
    const gapAns = (fid, tag, no, label, td) => {
      const inf = infos[fid]; if (inf.app === 'exclude') return;
      const a = tagAns(inf, tag);
      if (a === 'yes' || a === 'na') return;
      mk(no, fid, (a === 'no' || a === 'partial') ? 'confirmed' : 'unconfirmed', fid + ' — ' + label + ' (' + (a === 'no' ? '미충족 응답' : a === 'partial' ? '부분 응답' : '미확인/미응답') + ')', td);
    };
    // 1
    if (active.length && !active.some(F => infos[F.id].it.conducted === 'yes')) {
      const allNo = active.every(F => infos[F.id].it.conducted === 'no');
      mk(1, null, allNo ? 'confirmed' : 'unconfirmed', '이 반기에 점검 실시로 기록된 항목이 없습니다.');
    }
    // 2
    active.forEach(F => { const c = infos[F.id].it.conducted; if (c !== 'yes') mk(2, F.id, c === 'no' ? 'confirmed' : 'unconfirmed', F.id + ' — 점검 ' + (c === 'no' ? '미실시로 기록' : '실시 여부 미기재')); });
    // 3
    M.F_ITEMS.forEach(F => { const i = infos[F.id]; if (i.app === 'exclude' && (!i.it.exclReason || !i.it.exclBasis)) mk(3, F.id, 'confirmed', F.id + ' — 적용 제외이나 ' + (!i.it.exclReason ? '사유' : '법적 근거') + ' 미기재', false); });
    // 4
    active.forEach(F => {
      const i = infos[F.id];
      if (i.it.conducted !== 'yes' || i.sitesTotal <= 1) return;
      if (i.sitesDone == null) mk(4, F.id, 'unconfirmed', F.id + ' — 대상 ' + i.sitesTotal + '개 사업장 중 점검 완료 수 미입력');
      else if (i.sitesMiss > 0) mk(4, F.id, 'confirmed', F.id + ' — 사업장 ' + i.sitesMiss + '개소 점검 누락 (' + i.sitesDone + '/' + i.sitesTotal + ')');
    });
    // 5
    active.forEach(F => {
      const i = infos[F.id];
      if (i.it.conducted !== 'yes') return;
      if (F.id === 'F-02' && i.targetsTotal == null) mk(5, F.id, 'unconfirmed', 'F-02 — 평가 대상자 수 미입력');
      else if (i.targetsMiss > 0) mk(5, F.id, 'confirmed', F.id + ' — 평가 대상 ' + i.targetsTotal + '명 중 ' + i.targetsMiss + '명 평가 누락');
    });
    // 6
    gapAns('F-02', 'eval_criteria', 6, '직책별 법정 업무 반영 평가기준');
    // 7
    ['ra_first', 'ra_periodic'].forEach(tag => gapAns('F-01', tag, 7, tag === 'ra_first' ? '최초 위험성평가' : '정기 위험성평가'));
    // 8
    gapAns('F-01', 'ra_adhoc', 8, '수시평가 대상 평가 실시');
    // 9
    gapAns('F-01', 'ra_report', 9, '위험성평가 결과 경영책임자 보고');
    // 10
    gapAns('F-03', 'opinion_record', 10, '의견청취 결과 기록');
    // 11
    gapAns('F-04', 'halfcheck', 11, '매뉴얼 반기 점검');
    // 12
    gapAns('F-05', 'halfcheck', 12, '도급·용역·위탁 기준·절차 이행점검');
    // 13
    gapAns('F-06', 'comp_eval', 13, '개별 법적 의무 준수평가'); gapAns('F-06', 'halfcheck', 13, '의무이행 반기 점검');
    // 14, 15
    gapAns('F-07', 'special_tasks', 14, '특별교육 대상 작업 파악');
    gapAns('F-07', 'trainee_ident', 15, '교육 대상자 식별');
    // 16
    active.forEach(F => { const i = infos[F.id]; if (i.it.conducted === 'yes' && !i.it.reportDate) mk(16, F.id, 'unconfirmed', F.id + ' — 경영책임자 보고일 미기재'); });
    gapAns('F-06', 'comp_report', 16, '직접 점검하지 않은 경우 결과 보고'); gapAns('F-07', 'edu_report', 16, '직접 점검하지 않은 경우 결과 보고');
    // 17~21
    active.forEach(F => {
      const i = infos[F.id];
      const gap = i.verdict === 'part' || i.verdict === 'unmet' || i.legal === 'gap' || i.legal === 'partial';
      if (gap) {
        if (!i.it.followUp) mk(17, F.id, 'unconfirmed', F.id + ' — 미흡사항이 있으나 필요한 조치 내용 미기재', false);
        if (!i.it.actionOwner) mk(18, F.id, 'confirmed', F.id + ' — 개선 담당자 미지정', false);
        const b = i.it.budgetSecured;
        if (b === 'no') mk(19, F.id, 'confirmed', F.id + ' — 필요 예산 미확보', false);
        else if (b !== 'yes' && b !== 'na') mk(19, F.id, 'unconfirmed', F.id + ' — 필요 예산 확보 여부 미기재', false);
      }
      if (i.it.dueDate && i.it.dueDate < t && !i.it.completed) mk(20, F.id, 'confirmed', F.id + ' — 개선기한(' + i.it.dueDate + ') 초과, 완료 미기록', false);
      if (i.it.completed && !i.it.completionEvidence) mk(21, F.id, 'confirmed', F.id + ' — 개선 완료로 기록되었으나 증빙 미확인', false);
    });
    return { hs: hs, list: out, infos: infos };
  }

  function validateFinalize(p, key) {
    const d = detect(p, key), blocking = [];
    M.F_ITEMS.forEach(F => {
      const i = d.infos[F.id], it = i.it;
      if (i.app === 'check') { blocking.push(F.id + ': 적용성이 "추가 확인 필요" — 적용/제외를 확정하세요.'); return; }
      if (i.app === 'exclude') { if (!it.exclReason || !it.exclBasis) blocking.push(F.id + ': 적용 제외 사유·법적 근거 미기재'); return; }
      if (!it.conducted) blocking.push(F.id + ': 점검 실시 여부 미기재');
      if (!i.verdict || i.verdict === '') blocking.push(F.id + ': 법적 의무이행 판정 미결정');
      const gap = i.verdict === 'part' || i.verdict === 'unmet' || i.legal === 'gap' || i.legal === 'partial';
      if (gap && (!it.followUp || !it.actionOwner || !it.dueDate)) blocking.push(F.id + ': 미충족·부분충족 사항의 후속조치(내용·담당자·기한) 미기재');
    });
    return { blocking: blocking, warn: d.list.filter(x => x.sev !== 'pending').length, detect: d };
  }

  /* ---------------- 성숙도 (내부 기준) ---------------- */
  function maturity(p) {
    const m = metrics(p), A = m.byArea.A;
    const fin = Object.keys(p.reviews).filter(k => (p.reviews[k].finalized || []).length > 0);
    const finFull = fin.filter(k => M.F_ITEMS.every(F => { const i = itemInfo(p, k, F.id); return i.app === 'exclude' || i.it.conducted === 'yes'; }));
    const doneRate = p.tasks.length ? m.tasksDone / p.tasks.length : 0;
    const G = m.byArea.G;
    const crit = [
      { lv: 1, text: '진단 지표 중 충족·부분충족이 1건 이상 확인됨', ok: m.met + m.part > 0 },
      { lv: 2, text: 'A(체계 구축) 적용 지표의 70% 이상이 충족·부분충족', ok: A.applicable > 0 && (A.met + A.part) / A.applicable >= 0.7 },
      { lv: 3, text: 'G(기록·보존) 1건 이상 충족·부분충족 + 핵심 영역 충족률 60% 이상', ok: (G.met + G.part) > 0 && m.rate != null && m.rate >= 60 },
      { lv: 4, text: '반기 7대 점검을 전 항목 실시한 반기가 1회 이상 확정됨', ok: finFull.length >= 1 },
      { lv: 5, text: '확정된 반기 점검 2회 이상 + 개선과제 완료율 80% 이상 + 진단 이력 2회 이상', ok: fin.length >= 2 && p.tasks.length > 0 && doneRate >= 0.8 && p.snapshots.length >= 2 }
    ];
    let lv = 0;
    for (let i = 0; i < crit.length; i++) { if (crit[i].ok) lv = crit[i].lv; else break; }
    return { level: lv, label: M.MATURITY[lv], crit: crit, finalizedHalves: fin.length };
  }

  /* ---------------- 개선과제 ---------------- */
  function makeTask(p, extra, offset) {
    const max = p.tasks.reduce((s, t) => Math.max(s, Number((t.id || '').replace(/\D/g, '')) || 0), 0);
    return Object.assign({ id: 'T-' + String(max + 1 + (offset || 0)).padStart(3, '0'), source: '', indId: '', title: '', importance: 'general', legalBasis: '', confirm: '', need: '', reco: '', root: '추가 확인 필요(확인된 근본원인 없음)',
      fix: '', prevent: '', owner: '', budget: '', start: '', due: '', status: 'todo', doneDate: '', evidence: false, effect: '', consultant: '', ceo: '', urgentNote: '', createdAt: new Date().toISOString() }, extra);
  }
  function deriveTasks(p) {
    const out = [], have = {}; p.tasks.forEach(t => { have[t.source] = true; });
    M.INDICATORS.forEach(i => {
      const app = effApp(p, i.id), res = effRes(p, i.id), s = p.dx[i.id] || {};
      if (app === 'exclude' || app === 'check' || (res !== 'part' && res !== 'unmet')) return;
      const src = 'dx:' + i.id; if (have[src]) return;
      const area = M.AREAS.find(a => a.key === i.area);
      out.push(makeTask(p, { source: src, indId: i.id, title: i.id + ' ' + i.title + ' 개선',
        importance: res === 'unmet' ? (i.kind === 'legal' ? 'legal' : 'general') : (i.kind === 'legal' ? 'major' : 'reco'),
        legalBasis: area.ref + ' (기획안 기재 · 원문 대조 필요)', confirm: s.memo || '', need: res === 'unmet' ? '미충족: ' + i.q : '부분충족: ' + i.q }, out.length));
    });
    Object.keys(p.reviews).forEach(key => {
      M.F_ITEMS.forEach(F => {
        const i = itemInfo(p, key, F.id);
        if (i.app === 'exclude' || i.app === 'check') return;
        if (!(i.verdict === 'part' || i.verdict === 'unmet' || i.legal === 'gap')) return;
        const src = 'rv:' + key + ':' + F.id; if (have[src]) return;
        const bad = F.checks.filter(c => i.chk[c.n] === 'no' || i.chk[c.n] === 'partial').map(c => c.n);
        out.push(makeTask(p, { source: src, indId: F.id, title: key + ' ' + F.id + ' ' + F.title + ' 개선',
          importance: (i.legal === 'gap' || i.verdict === 'unmet') ? 'legal' : 'major', legalBasis: F.ref + ' (기획안 기재 · 원문 대조 필요)',
          confirm: i.it.ceoDirective ? '경영책임자 지시: ' + i.it.ceoDirective : '', need: bad.length ? '세부 확인사항 미흡 번호: ' + bad.join(', ') : '판정 ' + (resMeta(i.verdict) || {}).label,
          fix: i.it.followUp || '', owner: i.it.actionOwner || '', due: i.it.dueDate || '' }, out.length));
      });
    });
    return out;
  }

  /* ---------------- 경계값 시뮬레이션 ---------------- */
  function boundary(cur, next) {
    const rows = [];
    M.BOUNDS.forEach(b => {
      if ((cur < b) === (next < b)) return;
      rows.push({ b: b, dir: next >= b ? '증가(' + (b - 1) + '→' + b + ' 이상)' : '감소(' + b + ' 이상→' + (b - 1) + ' 이하)',
        note: b === 5 ? '중처법 적용 하한(기획안 기재) — 5명 미만 적용 제외 여부가 바뀝니다.' : '의무가 달라질 수 있는 경계. 업종별 차이가 있으며 규칙 DB(별표 대조) 구축 전까지 확인 영역만 표시합니다.' });
    });
    return rows;
  }

  /* ---------------- 스냅샷·비교 ---------------- */
  function snapshot(p, type, label) {
    const m = metrics(p), res = {};
    M.INDICATORS.forEach(i => { res[i.id] = { app: effApp(p, i.id), res: effRes(p, i.id) }; });
    const rv = {};
    Object.keys(p.reviews).forEach(k => { rv[k] = {}; M.F_ITEMS.forEach(F => { const i = itemInfo(p, k, F.id); rv[k][F.id] = { app: i.app, verdict: i.verdict, legal: i.legal }; }); });
    const n = p.snapshots.filter(s => s.type === type).length + 1;
    return { id: uid('s'), seq: p.snapshots.length + 1, type: type, label: label || (type + ' #' + n), at: new Date().toISOString(), diagDate: p.company.diagDate || today(),
      res: res, rv: rv, m: { applicable: m.applicable, met: m.met, part: m.part, unmet: m.unmet, unk: m.unk, due: m.due, unrated: m.unrated, rate: m.rate, exclude: m.exclude, check: m.check },
      tasks: { total: p.tasks.length, done: p.tasks.filter(t => t.status === 'done').length } };
  }
  function compare(a, b) {
    const rows = [];
    M.INDICATORS.forEach(i => {
      const x = a.res[i.id] || {}, y = b.res[i.id] || {};
      if ((x.res || '') !== (y.res || '') || (x.app || '') !== (y.app || '')) rows.push({ id: i.id, title: i.title, a: x, b: y });
    });
    return rows;
  }

  /* ---------------- AI 보조 (외부 AI 붙여넣기용) ---------------- */
  function mask(text) {
    return String(text == null ? '' : text)
      .replace(/\b\d{6}[-\s]?[1-4]\d{6}\b/g, '[주민등록번호 마스킹]')
      .replace(/\b0\d{1,2}[-\s]?\d{3,4}[-\s]?\d{4}\b/g, '[전화번호 마스킹]')
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[이메일 마스킹]')
      .replace(/\b\d{3}-\d{2}-\d{5}\b/g, '[사업자번호 마스킹]');
  }
  function aiPrompt(p, i) {
    const s = p.dx[i.id] || {};
    const L = [];
    L.push('[역할] 당신은 중대재해처벌법·산업안전보건법 컨설팅 보조 분석가입니다. 법적 판단을 확정하지 말고 확인사항·개선 초안만 작성하십시오.');
    L.push('[지표] ' + i.id + ' ' + i.title + ' / 구분: ' + M.KINDS[i.kind].label + ' / 근거 표기: ' + M.AREAS.find(a => a.key === i.area).ref + ' (원문 미대조)');
    L.push('[진단 질문] ' + i.q);
    L.push('[필요 증빙] ' + i.ev.join(', '));
    L.push('[컨설턴트 입력 — 개인정보 마스킹 적용]');
    L.push('- 증빙 위치/내용: ' + (mask(s.evNote) || '(없음)'));
    L.push('- 확인·현장 메모: ' + (mask(s.memo) || '(없음)'));
    L.push('- 현재 판정: ' + ((resMeta(s.res) || {}).label || '미진단'));
    L.push('[출력 형식] [확인사항] [개선필요사항] [권고사항] [근본원인] [시정조치] [재발방지] [완료일정] — 확인되지 않은 사실은 "확인되지 않음", 근본원인 미확인 시 "추정 또는 추가 확인 필요"로 표기. 법적 위반을 단정하지 말 것. 존재 여부가 불확실한 조문·행정해석은 [확인 필요]로 표시하고 임의로 만들지 말 것.');
    return L.join('\n');
  }

  return { today: today, iso: iso, hk: hk, halfRange: halfRange, halfState: halfState, daysBetween: daysBetween, currentHalf: currentHalf, prevHalf: prevHalf, periodOf: periodOf,
    num: num, resMeta: resMeta, appMeta: appMeta, uid: uid, newProject: newProject, newWorkplace: newWorkplace, log: log, officeOnly: officeOnly, applicability: applicability,
    effApp: effApp, effRes: effRes, metrics: metrics, getRev: getRev, suggestVerdict: suggestVerdict, itemInfo: itemInfo, tagAns: tagAns, detect: detect,
    validateFinalize: validateFinalize, maturity: maturity, makeTask: makeTask, deriveTasks: deriveTasks, boundary: boundary, snapshot: snapshot, compare: compare, mask: mask, aiPrompt: aiPrompt };
})();
