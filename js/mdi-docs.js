/* =========================================================================
 * MDI Safety Governance AI :: 산출물 생성기 (window.MDID)
 * -------------------------------------------------------------------------
 * 문서를 "블록 배열"로 만든 뒤 Markdown / HTML / Word 호환(.doc) / CSV 로 변환한다.
 * 모든 문서는 초안이며, 입력되지 않은 사실은 "미입력/미확인"으로 표기한다.
 * ========================================================================= */
window.MDID = (function () {
  'use strict';
  const M = window.MDI, E = window.MDIE;

  const nz = v => (v == null || v === '') ? '(미입력)' : String(v);
  const yn = v => v === 'yes' ? '예' : v === 'no' ? '아니오' : '미기재';
  const resL = v => { const r = E.resMeta(v); return r ? r.label : '미진단'; };
  const appL = v => { const a = E.appMeta(v); return a ? a.label : '-'; };
  const ansL = v => { const a = M.ANS.find(x => x.v === v); return a ? a.label : '미응답'; };
  const LEGAL = { met: '충족', partial: '부분(미이행 요소 응답 있음)', gap: '미충족 응답 있음', unk: '미확인', na: '해당 없음' };
  const halfLabel = key => { const p = E.periodOf(key); return p.year + '년 ' + (p.half === 1 ? '상반기' : '하반기'); };
  const H = (l, x) => ({ t: 'h' + l, x: x });
  const P = x => ({ t: 'p', x: x });
  const UL = x => ({ t: 'ul', x: x });
  const TB = (head, rows) => ({ t: 'table', head: head, rows: rows });
  const NT = x => ({ t: 'note', x: x });
  const pad = (n, w) => String(n).padStart(w || 2, '0');

  const DRAFT = '본 문서는 규칙 엔진이 입력 데이터로 생성한 초안이며 기업 승인 전까지 확정본이 아닙니다. 법령 규칙은 원문 대조 전(미검증) 상태이므로 최종 판단은 최신 법령 확인과 전문가 검토 후 이루어져야 합니다. 본 문서는 법적 면책이나 책임 부존재를 보장하지 않습니다.';

  function find(no) {
    for (const g of M.DOC_GROUPS) for (const it of g.items) if (it[0] === no) return { no: it[0], name: it[1], gen: it[2], group: g.name };
    return null;
  }
  function canGenerate(no) { const d = find(no); return !!(d && d.gen); }
  function genCount() { let n = 0; M.DOC_GROUPS.forEach(g => g.items.forEach(it => { if (it[2]) n++; })); return n; }

  function pcount(w) { return M.WP_COUNTS.map(c => [c[1], nz(w[c[0]])]); }
  function sitesTxt(i) { return i.it.conducted !== 'yes' ? '-' : (i.sitesDone == null ? '완료 수 미입력/대상 ' + i.sitesTotal : i.sitesDone + '/' + i.sitesTotal + (i.sitesMiss ? ' (누락 ' + i.sitesMiss + ')' : '')); }
  function targetsTxt(i) { return i.targetsTotal == null ? '-' : (i.targetsDone == null ? '대상 ' + i.targetsTotal + ' / 완료 미입력' : i.targetsDone + '/' + i.targetsTotal + (i.targetsMiss ? ' (누락 ' + i.targetsMiss + ')' : '')); }

  function fDetail(p, key, fid) {
    const i = E.itemInfo(p, key, fid), F = i.F, it = i.it, b = [];
    b.push(H(2, fid + ' ' + F.title));
    b.push(P('법적 근거 표기: ' + F.ref + ' (기획안 기재 · 원문 대조 필요)'));
    b.push(TB(['항목', '내용'], [
      ['적용성', appL(i.app) + (i.app === 'exclude' ? ' — 사유: ' + nz(it.exclReason) + ' / 근거: ' + nz(it.exclBasis) : '')],
      ['점검 실시 여부', yn(it.conducted)], ['점검일', nz(it.checkDate)], ['점검 담당자', nz(it.checker)], ['점검방법', nz(it.method)],
      ['법적 의무이행 판정', resL(i.verdict) + (i.isSuggested && i.verdict ? ' (엔진 제안값)' : '')],
      ['세부 확인사항 응답 기준 법적 상태', LEGAL[i.legal]], ['점검 사업장', sitesTxt(i)], ['평가·점검 대상자', targetsTxt(i)],
      ['주요 미흡사항', nz(it.gaps)], ['증빙자료', it.evid ? '등록(' + nz(it.evidNote) + ')' : '미등록'],
      ['경영책임자 보고일', nz(it.reportDate)], ['경영책임자 확인', it.ceoConfirm ? '확인' : '미확인'], ['경영책임자 지시사항', nz(it.ceoDirective)],
      ['후속조치', nz(it.followUp)], ['개선 담당자', nz(it.actionOwner)], ['필요 예산', nz(it.budget)], ['예산 확보', nz(it.budgetSecured)],
      ['개선 완료기한', nz(it.dueDate)], ['실제 개선 완료일', nz(it.completed)], ['개선 완료 증빙', it.completionEvidence ? '있음' : '미확인'], ['개선 효과성 확인', nz(it.effect)]
    ]));
    b.push(H(3, '세부 확인사항 (' + i.answered + '/' + F.checks.length + ' 응답)'));
    b.push(TB(['번호', '확인사항', '응답'], F.checks.map(c => [c.n, c.t, ansL(i.chk[c.n])])));
    b.push(NT('유의: ' + F.cautions.join(' / ')));
    return b;
  }

  function body(gen, p, key) {
    const b = [], m = E.metrics(p), ap = E.applicability(p), c = p.company;
    switch (gen) {
      case 'co':
        b.push(TB(['항목', '내용'], [['회사명', nz(c.name)], ['대표자명', nz(c.rep)], ['경영책임자명', nz(c.ceo) + ' (명칭만으로 경영책임자 해당 여부를 확정하지 않음 — 실질 권한·책임 검토 필요)'], ['사업자등록번호', nz(c.bizNo)],
          ['법인·개인 구분', nz(c.orgType)], ['주업종', nz(c.industry)], ['한국표준산업분류 코드', nz(c.ksic) + ' (업종 DB 미구축 — 직접 입력값)'], ['주요 제품·서비스', nz(c.products)], ['주요 고객사', nz(c.clients)],
          ['기업 전체 상시근로자 수', nz(c.workersTotal)], ['담당자', nz(c.manager) + ' / ' + nz(c.managerTitle)], ['연락처', nz(c.phone)], ['이메일', nz(c.email)], ['진단일', nz(c.diagDate)], ['컨설팅 프로젝트명', nz(c.projectName || p.name)]]));
        break;
      case 'wp':
        p.workplaces.forEach(w => {
          b.push(H(2, nz(w.name) + ' (' + w.type + ')'));
          b.push(TB(['항목', '내용'], [['주소', nz(w.address)], ['실제 사업내용', nz(w.business)], ['업종', nz(w.industry)], ['KSIC 코드', nz(w.ksic)], ['상시근로자 수', nz(w.workers)]]
            .concat(pcount(w)).concat([['교대근무', nz(w.shift)], ['건설공사 금액', nz(w.constAmount)], ['관리 책임자', nz(w.manager)], ['사업장 독립성·본사 관계', nz(w.indep)], ['작업·설비', (w.works || []).join(', ') || '(미선택)']])));
        });
        b.push(NT('상시근로자 수와 전체 종사자 수를 혼동하지 않습니다. 중처법과 산안법의 근로자 산정기준은 구분하여 확인해야 합니다.'));
        break;
      case 'jc':
        b.push(TB(['사업장', '상시근로자', '중처법 적용성(제안)', '확정(컨설턴트)', '사유', '규칙 ID', '검증상태'],
          ap.rows.map(r => [r.wp.name, nz(r.workers), appL(r.jc.prop), r.jc.ov ? appL(r.jc.ov.value) + ' — ' + r.jc.ov.reason : '미확정', r.jc.why, r.jc.rule.join(', '), '미검증'])));
        b.push(P('프로젝트 종합(보수적): ' + appL(ap.project) + ' / 법인 전체 상시근로자 ' + ap.compTotal + '명(기업 입력값 우선)'));
        b.push(H(2, '변경 이력'));
        b.push(p.applLog.length ? TB(['일시', '사업장', '구분', '변경 전', '변경 후', '사유', '법적 근거', '변경자', '승인자'],
          p.applLog.map(l => [l.at.slice(0, 16).replace('T', ' '), l.wp, l.kind, l.before, l.after, l.reason, l.basis, l.by, nz(l.approver)])) : P('변경 이력 없음'));
        b.push(NT('경영책임자 해당 여부, 사업/사업장 판단 단위, 종사자 범위, 전담조직 설치 의무, 기록·보존 예외(소상공인)는 본 프로토타입이 판정하지 않으며 컨설턴트 확인이 필요합니다.'));
        break;
      case 'office':
        ap.rows.forEach(r => {
          const w = r.wp, q = w.officeQ || {};
          b.push(H(2, w.name + ' — ' + r.office.label));
          b.push(TB(['번호', '질문', '응답'], M.OFFICE_Q.map(o => [o.n, o.t, o.type === 'opt' ? ((M.OFFICE_OPT.find(x => x.v === q[o.n]) || {}).label || '미응답') : (q[o.n] === 'y' ? '예' : q[o.n] === 'n' ? '아니오' : '미응답')])));
          b.push(UL(r.office.reasons));
          if (w.officeNote) b.push(P('컨설턴트 메모: ' + w.officeNote));
        });
        b.push(NT('사무직이 일부 존재한다는 이유만으로 전용 사업장으로 판단하지 않습니다. 전용 사업장이어도 산업안전보건법 전체가 제외되는 것이 아니며, 산안법 일부 적용 제외와 중처법 적용 여부는 독립적으로 판단합니다. 행정해석(산재예방정책과-5529, 2018.12.03)은 원문과 현재 유효성 확인 전입니다.'));
        break;
      case 'half': {
        b.push(H(2, halfLabel(key) + ' (' + E.halfRange(E.periodOf(key).year, E.periodOf(key).half).start + ' ~ ' + E.halfRange(E.periodOf(key).year, E.periodOf(key).half).end + ')'));
        b.push(TB(['번호', '점검 항목', '적용성', '점검 실시', '점검일', '법적 의무이행 판정', '세부응답 기준 법적 상태', '점검 사업장', '평가 대상자', '증빙', '경영책임자 보고일', '개선과제(완료)'],
          M.F_ITEMS.map(F => { const i = E.itemInfo(p, key, F.id); return [F.id, F.title, appL(i.app), yn(i.it.conducted), nz(i.it.checkDate), resL(i.verdict) + (i.isSuggested && i.verdict ? '(제안)' : ''), LEGAL[i.legal], sitesTxt(i), targetsTxt(i), i.it.evid ? '등록' : '미등록', nz(i.it.reportDate), i.tasks + '(' + i.tasksDone + ')']; })));
        b.push(NT('"점검 완료"와 "법적 의무 충족"은 독립적으로 관리합니다. 점검을 실시했더라도 법적 미충족사항은 남을 수 있으며, 미충족·후속조치 미기재 상태에서는 종합점검을 확정할 수 없습니다.'));
        const rv = E.getRev(p, key);
        b.push(P('확정 이력: ' + ((rv.finalized || []).length ? rv.finalized.map(f => f.at.slice(0, 16).replace('T', ' ') + ' ' + f.by).join(' / ') : '확정 기록 없음')));
        break;
      }
      case 'eval-resp': case 'eval-sup': case 'eval-gen': {
        const name = gen === 'eval-resp' ? '안전보건관리책임자' : gen === 'eval-sup' ? '관리감독자' : '안전보건총괄책임자';
        const i = E.itemInfo(p, key, 'F-02');
        b.push(P('평가 대상 직책: ' + name + ' (기획안 기재 법정 평가 대상 — 시행령 제4조제5호, 원문 대조 필요). 이 문서는 빈 서식(양식)입니다.'));
        b.push(P('F-02 입력 현황 — 평가 대상자 ' + (i.targetsTotal == null ? '미입력' : i.targetsTotal + '명') + ' / 평가 완료 ' + (i.targetsDone == null ? '미입력' : i.targetsDone + '명')));
        const rows = []; for (let k = 1; k <= 6; k++) rows.push([k, '', '', '', '', '', '', '']);
        b.push(TB(['No', '평가 대상자', '사업장', '재임기간', '평가일', '평가 결과(서술)', '미흡사항', '개선조치·확인일'], rows));
        b.push(NT('직책별 법정 업무를 반영한 평가기준은 기업이 정의합니다. 법령에서 정하지 않은 평가 배점이나 합격점수를 법적 기준으로 표현하지 않습니다. 반기 중 신규 선임·직책 변경·퇴직은 실제 재임기간을 기재하십시오.'));
        break;
      }
      case 'report': {
        const per = E.periodOf(key), rng = E.halfRange(per.year, per.half);
        const det = E.detect(p, key);
        const NOD = '해당 내용을 관리하는 모듈은 이 프로토타입에 구현되어 있지 않아 데이터가 없습니다(설계만). 별도 자료로 보완하십시오.';
        const sec = (n, extra) => { b.push(H(2, n + '. ' + M.REPORT_TOC[n - 1])); (extra || []).forEach(x => b.push(x)); };
        sec(1, [P('본 보고서는 ' + nz(c.name) + '의 ' + halfLabel(key) + ' 안전보건 확보의무 이행 점검·평가 결과를 경영책임자에게 보고하기 위한 초안입니다.'), P('법령상 직접 요구되는 보고와 컨설팅 차원의 권장 종합보고·서명절차는 구분합니다.')]);
        sec(2, [P(halfLabel(key) + ': ' + rng.start + ' ~ ' + rng.end + ' (반기를 독립 관리기간으로 운영)')]);
        sec(3, [TB(['사업장', '유형', '상시근로자', '중처법 적용성(제안/확정)'], ap.rows.map(r => [r.wp.name, r.wp.type, nz(r.workers), appL(r.jc.prop) + (r.jc.ov ? ' / 확정: ' + appL(r.jc.ov.value) : '')]))]);
        sec(4, [P(NOD + ' (Engine 02)')]); sec(5, [P(NOD + ' (선임 기준 자료 판독 불가로 규칙 미구축)')]);
        sec(6, [P(NOD)]); sec(7, [P(NOD)]); sec(8, [P(NOD)]);
        sec(9, fDetail(p, key, 'F-01').slice(0, 0).concat([TB(['번호', '항목', '적용성', '점검 실시', '판정', '세부응답 기준 법적 상태'], M.F_ITEMS.map(F => { const i = E.itemInfo(p, key, F.id); return [F.id, F.title, appL(i.app), yn(i.it.conducted), resL(i.verdict), LEGAL[i.legal]]; }))]));
        const sm = fid => { const i = E.itemInfo(p, key, fid); return [P(fid + ' · 적용성 ' + appL(i.app) + ' · 점검 ' + yn(i.it.conducted) + ' · 판정 ' + resL(i.verdict) + ' · 응답 ' + i.answered + '/' + i.F.checks.length), P('주요 미흡사항: ' + nz(i.it.gaps))]; };
        const i2 = E.itemInfo(p, key, 'F-02');
        sec(10, sm('F-02').concat([P('평가 대상자 ' + targetsTxt(i2))]));
        sec(11, sm('F-01')); sec(12, sm('F-03')); sec(13, sm('F-04')); sec(14, sm('F-05')); sec(15, sm('F-06')); sec(16, sm('F-07'));
        sec(17, [TB(['지표', '진단 결과'], M.INDICATORS.filter(x => x.area === 'B').map(x => [x.id + ' ' + x.title, E.effApp(p, x.id) === 'exclude' ? '해당 없음/적용 제외' : resL(E.effRes(p, x.id))]))]);
        sec(18, [TB(['지표', '진단 결과'], M.INDICATORS.filter(x => x.area === 'C').map(x => [x.id + ' ' + x.title, E.effApp(p, x.id) === 'exclude' ? '해당 없음/적용 제외' : resL(E.effRes(p, x.id))]))]);
        const gaps = []; M.F_ITEMS.forEach(F => { const i = E.itemInfo(p, key, F.id); if (i.app !== 'exclude' && (i.legal === 'gap' || i.verdict === 'unmet')) gaps.push([F.id, F.title, 'F 반기 점검', nz(i.it.gaps)]); });
        m.unmetLegal.forEach(id => gaps.push([id, M.IND_MAP[id].title, '진단 지표', nz((p.dx[id] || {}).memo)]));
        sec(19, [gaps.length ? TB(['번호', '항목', '출처', '비고'], gaps) : P('입력 데이터 기준 확인된 법적 미이행 응답 없음 (미입력·미확인 항목은 별도 — 이행으로 간주하지 않음).')]);
        const unk = det.list.filter(x => x.sev === 'unconfirmed').map(x => [x.no, M.DETECT[x.no - 1][1], x.detail]);
        sec(20, [P('진단 지표 미확인·미진단 ' + m.unkList.length + '건'), unk.length ? TB(['No', '유형', '내용'], unk) : P('반기 점검 미확인 검출 없음')]);
        sec(21, [p.tasks.length ? TB(['ID', '과제', '중요도', '담당', '기한', '상태'], p.tasks.map(t => [t.id, t.title, (M.IMPORTANCE.find(x => x.v === t.importance) || {}).label, nz(t.owner), nz(t.due), (M.TASK_STATUS.find(x => x.v === t.status) || {}).label])) : P('등록된 개선과제 없음')]);
        const bud = []; M.F_ITEMS.forEach(F => { const i = E.itemInfo(p, key, F.id); if (i.it.budget || i.it.budgetSecured === 'no') bud.push([F.id, nz(i.it.budget), nz(i.it.budgetSecured), nz(i.it.actionOwner)]); });
        sec(22, [bud.length ? TB(['항목', '필요 예산', '확보 여부', '담당'], bud) : P('입력된 필요 인력·예산 없음 (미입력 ≠ 불필요)')]);
        const dec = []; M.F_ITEMS.forEach(F => { const i = E.itemInfo(p, key, F.id); if (i.app !== 'exclude' && (i.legal === 'gap' || i.legal === 'partial' || i.verdict === 'part' || i.verdict === 'unmet') && !i.it.ceoDirective) dec.push([F.id, F.title, '미흡사항에 대한 경영책임자 지시·의사결정 미기재']); });
        sec(23, [dec.length ? TB(['항목', '제목', '요청사항'], dec) : P('의사결정 요청 대상 없음(입력 기준)')]);
        const dir = []; M.F_ITEMS.forEach(F => { const i = E.itemInfo(p, key, F.id); if (i.it.ceoDirective) dir.push([F.id, i.it.ceoDirective, nz(i.it.reportDate)]); });
        sec(24, [dir.length ? TB(['항목', '지시사항', '보고일'], dir) : P('기록된 지시사항 없음')]);
        const fu = []; M.F_ITEMS.forEach(F => { const i = E.itemInfo(p, key, F.id); if (i.it.followUp) fu.push([F.id, i.it.followUp, nz(i.it.actionOwner), nz(i.it.dueDate), i.it.completed ? '완료 ' + i.it.completed : '진행/미완료']); });
        sec(25, [fu.length ? TB(['항목', '후속조치', '담당', '기한', '상태'], fu) : P('기록된 후속조치 없음')]);
        const rec = []; M.F_ITEMS.forEach(F => { const i = E.itemInfo(p, key, F.id); rec.push([F.id, nz(i.it.reportDate), i.it.ceoConfirm ? '확인' : '미확인']); });
        sec(26, [TB(['항목', '경영책임자 보고일', '경영책임자 확인'], rec), P('작성: ______  검토: ______  승인: ______ (확인서명은 내부 입증·관리수단이며, 모든 법적 의무에 직접 서명이 필요하다고 판단하지 않습니다.)')]);
        break;
      }
      case 'directive': {
        const rows = [];
        Object.keys(p.reviews).sort().forEach(k => M.F_ITEMS.forEach(F => { const i = E.itemInfo(p, k, F.id); if (i.it.ceoDirective) rows.push([halfLabel(k), F.id, i.it.ceoDirective, nz(i.it.reportDate), i.it.ceoConfirm ? '확인' : '미확인', nz(i.it.followUp)]); }));
        b.push(rows.length ? TB(['반기', '항목', '지시사항', '보고일', '확인', '후속조치'], rows) : P('기록된 경영책임자 지시사항 없음'));
        break;
      }
      case 'followup': {
        const rows = [];
        Object.keys(p.reviews).sort().forEach(k => M.F_ITEMS.forEach(F => { const i = E.itemInfo(p, k, F.id); if (i.it.followUp || i.it.actionOwner || i.it.dueDate) rows.push([halfLabel(k), F.id, nz(i.it.followUp), nz(i.it.actionOwner), nz(i.it.budget), nz(i.it.dueDate), nz(i.it.completed), i.it.completionEvidence ? '있음' : '미확인', nz(i.it.effect)]); }));
        b.push(rows.length ? TB(['반기', '항목', '후속조치', '담당', '필요 예산', '기한', '완료일', '완료 증빙', '효과성'], rows) : P('기록된 후속조치 없음'));
        break;
      }
      case 'missing': {
        const d = E.detect(p, key);
        b.push(P(halfLabel(key) + ' — 누락 자동 검출 결과 (' + (d.hs === 'future' ? '반기 시작 전: 기한 미도래' : d.hs === 'current' ? '반기 진행 중: 일부는 "진행 중"으로 표시' : '반기 종료') + ')'));
        const SEV = { confirmed: '누락 확인(입력 기준)', unconfirmed: '미확인', pending: '반기 진행 중' };
        b.push(d.list.length ? TB(['No', '검출 유형', '항목', '구분', '내용'], d.list.map(x => [x.no, M.DETECT[x.no - 1][1], x.fid || '-', SEV[x.sev], x.detail])) : P('검출된 항목 없음'));
        b.push(NT('"누락 확인"은 입력 기록 기준입니다. 입력하지 않은 사실은 "미확인"으로 구분하며 법적 위반으로 단정하지 않습니다.'));
        break;
      }
      case 'evreq': {
        const rows = [];
        M.INDICATORS.forEach(i => { const app = E.effApp(p, i.id), s = p.dx[i.id] || {}; if (app === 'exclude') return; if (E.effRes(p, i.id) === 'met' && s.evid) return; rows.push([i.id, i.title, i.ev.join(' / '), s.evid ? '확인' : '미확인', appL(app)]); });
        b.push(rows.length ? TB(['지표', '제목', '요청 증빙', '증빙 확인', '적용성'], rows) : P('요청할 증빙 없음'));
        b.push(NT('다른 회사 상호가 포함된 자료, 양식만 있고 실제 기록이 없는 문서는 이행 증빙으로 인정하지 않도록 확인하십시오(자동 검출은 미구현).'));
        break;
      }
      case 'dxlist':
        b.push(TB(['지표', '영역', '구분', '진단 질문', '필요 증빙', '적용성', '결과'],
          M.INDICATORS.map(i => [i.id, i.area, M.KINDS[i.kind].label, i.q, i.ev.join(' / '), appL(E.effApp(p, i.id)), resL(E.effRes(p, i.id))])));
        break;
      case 'need': case 'reco': {
        const f = gen === 'need' ? 'need' : 'reco';
        const rows = p.tasks.filter(t => t[f]).map(t => [t.id, t.title, t[f], (M.IMPORTANCE.find(x => x.v === t.importance) || {}).label]);
        b.push(rows.length ? TB(['ID', '과제', gen === 'need' ? '개선필요사항' : '권고사항', '중요도'], rows) : P('등록된 내용 없음. 법적 의무와 권고사항은 구분하여 작성합니다.'));
        break;
      }
      case 'taskreg':
        b.push(p.tasks.length ? TB(['ID', '관련 지표', '과제', '중요도', '확인사항', '개선필요사항', '근본원인', '시정조치', '재발방지', '담당', '예산', '기한', '상태', '완료일', '증빙', '효과성'],
          p.tasks.map(t => [t.id, t.indId, t.title, (M.IMPORTANCE.find(x => x.v === t.importance) || {}).label, nz(t.confirm), nz(t.need), nz(t.root), nz(t.fix), nz(t.prevent), nz(t.owner), nz(t.budget), nz(t.due), (M.TASK_STATUS.find(x => x.v === t.status) || {}).label, nz(t.doneDate), t.evidence ? '있음' : '미확인', nz(t.effect)])) : P('등록된 개선과제 없음'));
        break;
      case 'compare': {
        const s = p.snapshots;
        if (s.length < 2) { b.push(P('비교하려면 저장된 진단 스냅샷이 2개 이상 필요합니다. (현재 ' + s.length + '개)')); break; }
        const a = s[s.length - 2], z = s[s.length - 1], diff = E.compare(a, z);
        b.push(P('비교 대상: [' + a.label + ' / ' + a.at.slice(0, 10) + '] → [' + z.label + ' / ' + z.at.slice(0, 10) + '] — 동일한 지표번호로 연결, 기존 결과는 덮어쓰지 않음'));
        b.push(TB(['지표', '충족', '부분', '미충족', '미확인', '충족률'], [[a.label, a.m.met, a.m.part, a.m.unmet, a.m.unk, a.m.rate == null ? '-' : a.m.rate + '%'], [z.label, z.m.met, z.m.part, z.m.unmet, z.m.unk, z.m.rate == null ? '-' : z.m.rate + '%']]));
        b.push(diff.length ? TB(['지표', '제목', '이전', '이후'], diff.map(d => [d.id, d.title, appL(d.a.app) + ' / ' + resL(d.a.res), appL(d.b.app) + ' / ' + resL(d.b.res)])) : P('변경된 지표 없음'));
        break;
      }
      case 'gaps': {
        const rows = [];
        M.INDICATORS.forEach(i => { const app = E.effApp(p, i.id), r = E.effRes(p, i.id); if (app === 'exclude') return; if (app === 'check') { rows.push([i.id, i.title, '적용성 미확정', M.AREAS.find(a => a.key === i.area).ref]); return; } if (r === 'unmet') rows.push([i.id, i.title, i.kind === 'legal' ? '미충족(법적 의무)' : '미충족(권고·확인)', M.AREAS.find(a => a.key === i.area).ref]); else if (r === 'unk' || r === '') rows.push([i.id, i.title, r === '' ? '미진단' : '미확인(법적 미이행 아님)', M.AREAS.find(a => a.key === i.area).ref]); });
        M.F_ITEMS.forEach(F => { const i = E.itemInfo(p, key, F.id); if (i.app === 'exclude') return; if (i.legal === 'gap') rows.push([F.id, F.title, halfLabel(key) + ' 미충족 응답 있음', F.ref]); else if (i.legal === 'unk') rows.push([F.id, F.title, halfLabel(key) + ' 미확인', F.ref]); });
        b.push(rows.length ? TB(['번호', '항목', '구분', '근거 표기(원문 대조 필요)'], rows) : P('해당 없음'));
        b.push(NT('미확인은 증빙·정보 부족 상태이며 법적 미이행으로 확정하지 않습니다. 증빙 미제출만으로 법적 위반을 확정하지 않습니다.'));
        break;
      }
      default:
        if (gen && gen.indexOf('f-') === 0) { fDetail(p, key, gen.slice(2)).forEach(x => b.push(x)); }
    }
    return b;
  }

  function build(no, p, key) {
    const d = find(no);
    if (!d || !d.gen) return null;
    const date = E.today();
    const blocks = [H(1, d.name),
      P('문서번호 MDI-SGA-' + pad(no) + '-' + date.replace(/-/g, '') + ' · 개정 0 · 기준기간 ' + halfLabel(key) + ' · 생성일 ' + date),
      P('기업/프로젝트: ' + nz(p.company.name) + ' / ' + p.name + (p.virtual ? ' — [가상 테스트 데이터]' : '')),
      NT(DRAFT)];
    body(d.gen, p, key).forEach(x => blocks.push(x));
    return { no: no, title: d.name, blocks: blocks };
  }

  /* ---------------- 렌더러 ---------------- */
  const hesc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mdc = s => String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\n/g, ' ');

  function toMd(doc) {
    const L = [];
    doc.blocks.forEach(b => {
      if (b.t === 'h1') L.push('# ' + b.x, '');
      else if (b.t === 'h2') L.push('## ' + b.x, '');
      else if (b.t === 'h3') L.push('### ' + b.x, '');
      else if (b.t === 'p') L.push(b.x, '');
      else if (b.t === 'note') L.push('> ' + b.x, '');
      else if (b.t === 'ul') { b.x.forEach(x => L.push('- ' + x)); L.push(''); }
      else if (b.t === 'table') {
        L.push('| ' + b.head.map(mdc).join(' | ') + ' |', '| ' + b.head.map(() => '---').join(' | ') + ' |');
        b.rows.forEach(r => L.push('| ' + r.map(mdc).join(' | ') + ' |')); L.push('');
      }
    });
    return L.join('\n');
  }
  function toHtml(doc) {
    return doc.blocks.map(b => {
      if (/^h[123]$/.test(b.t)) return '<' + b.t + '>' + hesc(b.x) + '</' + b.t + '>';
      if (b.t === 'p') return '<p>' + hesc(b.x) + '</p>';
      if (b.t === 'note') return '<p class="doc-note">' + hesc(b.x) + '</p>';
      if (b.t === 'ul') return '<ul>' + b.x.map(x => '<li>' + hesc(x) + '</li>').join('') + '</ul>';
      if (b.t === 'table') return '<div class="table-wrap"><table class="tbl tbl--sm"><thead><tr>' + b.head.map(h => '<th>' + hesc(h) + '</th>').join('') + '</tr></thead><tbody>' +
        b.rows.map(r => '<tr>' + r.map(c => '<td>' + hesc(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
      return '';
    }).join('\n');
  }
  function toDoc(doc) {
    const css = 'body{font-family:"Malgun Gothic","맑은 고딕",sans-serif;font-size:10pt;line-height:1.5}h1{font-size:18pt}h2{font-size:13pt;margin-top:16pt}h3{font-size:11pt}table{border-collapse:collapse;width:100%;margin:6pt 0}th,td{border:1px solid #666;padding:3pt 5pt;vertical-align:top;font-size:9pt}th{background:#e8edf3}.doc-note{border-left:3px solid #b8912f;background:#fbf4e2;padding:4pt 8pt}';
    const html = toHtml(doc).replace(/<div class="table-wrap">/g, '').replace(/<\/table><\/div>/g, '</table>').replace(/ class="tbl tbl--sm"/g, ' border="1"');
    return '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>' + hesc(doc.title) + '</title><style>' + css + '</style></head><body>' + html + '</body></html>';
  }
  function hasTable(doc) { return doc.blocks.some(b => b.t === 'table'); }
  function toCsv(doc) {
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const L = []; let last = doc.title;
    doc.blocks.forEach(b => {
      if (/^h[123]$/.test(b.t)) last = b.x;
      if (b.t === 'table') { L.push(q('# ' + last)); L.push(b.head.map(q).join(',')); b.rows.forEach(r => L.push(r.map(q).join(','))); L.push(''); }
    });
    return '\ufeff' + L.join('\r\n');
  }

  return { find: find, canGenerate: canGenerate, genCount: genCount, build: build, toMd: toMd, toHtml: toHtml, toDoc: toDoc, toCsv: toCsv, hasTable: hasTable, halfLabel: halfLabel, DRAFT: DRAFT };
})();
