/* =========================================================================
 * MDI Safety Governance AI :: 워크스페이스 UI (diagnostic.html)
 * 저장: localStorage 'mdiSga.v1' (이 브라우저에만 저장 · 서버 전송 없음)
 * 구 SAPE-Dx 저장값('sapeDx.v1')은 읽지도 지우지도 않고 그대로 둔다.
 * ========================================================================= */
(function () {
  'use strict';
  const M = window.MDI, E = window.MDIE, D = window.MDID;
  const KEY = 'mdiSga.v1';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------------- 상태 ---------------- */
  const defUi = () => ({ tab: 'dash', area: 'A', fid: 'F-01', filter: 'all', doc: null, open: {}, ovKey: null, cmpA: '', cmpB: '', simCur: '', simNext: '', finalMsg: null, mask: '' });
  let S = { projects: [], cur: null, ui: defUi() };
  const P = () => S.projects.find(p => p.id === S.cur);
  const rvKey = () => { const p = P(); return E.hk(p.period.year, p.period.half); };

  function normalize(p) {
    const b = E.newProject(p.name, p.virtual);
    const q = Object.assign(b, p);
    q.company = Object.assign(b.company, p.company || {});
    ['workplaces', 'applLog', 'tasks', 'snapshots', 'audit'].forEach(k => { if (!Array.isArray(q[k])) q[k] = []; });
    ['override', 'dx', 'reviews'].forEach(k => { if (!q[k] || typeof q[k] !== 'object') q[k] = {}; });
    q.period = Object.assign(b.period, p.period || {});
    q.workplaces = q.workplaces.map(w => Object.assign(E.newWorkplace(), w, { officeQ: w.officeQ || {}, works: w.works || [] }));
    return q;
  }
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const o = JSON.parse(raw);
        S.projects = (o.projects || []).map(normalize);
        S.cur = o.cur;
        S.ui = Object.assign(defUi(), o.ui || {}, { open: (o.ui && o.ui.open) || {}, finalMsg: null });
      }
    } catch (e) { console.warn('[MDI] 저장 데이터를 읽지 못했습니다. 기존 저장값은 변경하지 않았습니다.', e); }
    if (!S.projects.length) { const p = E.newProject('새 컨설팅 프로젝트', false); S.projects.push(p); S.cur = p.id; }
    if (!S.projects.some(p => p.id === S.cur)) S.cur = S.projects[0].id;
  }
  let saveTimer = null;
  function persist() {
    const el = $('#saveState'); if (el) el.textContent = '저장 중…';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        const p = P(); if (p) p.updatedAt = new Date().toISOString();
        localStorage.setItem(KEY, JSON.stringify({ projects: S.projects, cur: S.cur, ui: S.ui }));
        if (el) el.textContent = '브라우저에 저장됨 ' + new Date().toTimeString().slice(0, 8);
      } catch (e) { console.warn('[MDI] 저장 실패', e); if (el) el.textContent = '저장 실패(용량·권한) — 백업(JSON) 내려받기를 권장'; }
    }, 250);
  }

  /* ---------------- 작은 UI 헬퍼 ---------------- */
  const badgeFor = (arr, v) => { const x = arr.find(a => a.v === v); return x ? '<span class="badge badge--' + x.cls + '">' + esc(x.label) + '</span>' : ''; };
  const resBadge = v => v ? badgeFor(M.RES, v) : '<span class="badge badge--na">미진단</span>';
  const appBadge = v => badgeFor(M.APP, v);
  const LEGAL = { met: ['ok', '충족'], partial: ['warn', '부분(미이행 요소)'], gap: ['bad', '미충족 응답 있음'], unk: ['info', '미확인'], na: ['na', '해당 없음'] };
  const legalBadge = v => '<span class="badge badge--' + LEGAL[v][0] + '">' + LEGAL[v][1] + '</span>';
  const impBadge = v => badgeFor(M.IMPORTANCE, v);
  const nz = v => (v == null || v === '') ? '—' : esc(v);
  const tx = (bind, val, ph, type) => '<input type="' + (type || 'text') + '" data-bind="' + bind + '" value="' + esc(val) + '" placeholder="' + esc(ph || '') + '">';
  const ta = (bind, val, ph, rows) => '<textarea data-bind="' + bind + '" rows="' + (rows || 2) + '" placeholder="' + esc(ph || '') + '">' + esc(val) + '</textarea>';
  const sel = (bind, val, opts) => '<select data-bind="' + bind + '">' + opts.map(o => '<option value="' + esc(o[0]) + '"' + (String(val) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
  const seg = (name, bind, val, opts, cls) => '<div class="seg ' + (cls || '') + '">' + opts.map(o => '<label><input type="radio" name="' + name + '" data-bind="' + bind + '" value="' + esc(o[0]) + '"' + (String(val) === String(o[0]) ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>').join('') + '</div>';
  const fld = (label, inner, cls, hint) => '<div class="field ' + (cls || '') + '"><label>' + label + '</label>' + inner + (hint ? '<span class="field__hint">' + hint + '</span>' : '') + '</div>';
  const ck = (bind, val, label) => '<label class="chk"><input type="checkbox" data-bind="' + bind + '"' + (val ? ' checked' : '') + '>' + esc(label) + '</label>';
  const isOpen = (key, def) => (S.ui.open[key] === undefined ? !!def : S.ui.open[key]);
  const num = E.num;
  const fmt = v => (v == null ? '—' : v);
  const halfTxt = (y, h) => y + '년 ' + (h === 1 ? '상반기' : '하반기');
  const safe = s => String(s || 'MDI').replace(/[\\/:*?"<>|\s]+/g, '_');
  function dl(name, text, mime) {
    const b = new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function copy(text, btn) {
    const done = () => { if (!btn) return; const o = btn.textContent; btn.textContent = '복사됨 ✓'; setTimeout(() => { btn.textContent = o; }, 1500); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fb); else fb();
    function fb() { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) { console.warn(e); } t.remove(); }
  }

  /* ---------------- 값 쓰기 ---------------- */
  const wpById = id => P().workplaces.find(w => w.id === id);
  const dxRef = id => (P().dx[id] = P().dx[id] || {});
  function revW(p, key) { return p.reviews[key] || (p.reviews[key] = { items: {}, checks: {}, finalized: [], note: '' }); }
  function setVal(bind, v) {
    const p = P(), a = bind.split(':'), key = rvKey();
    switch (a[0]) {
      case 'proj': p[a[1]] = v; break;
      case 'co': p.company[a[1]] = v; break;
      case 'wp': wpById(a[1])[a[2]] = v; break;
      case 'oq': wpById(a[1]).officeQ[a[2]] = v; break;
      case 'works': { const w = wpById(a[1]), i = w.works.indexOf(a[2]); if (v && i < 0) w.works.push(a[2]); if (!v && i >= 0) w.works.splice(i, 1); break; }
      case 'dx': {
        const s = dxRef(a[1]);
        if (a[2] === 'res') { s.res = v; E.log(p, 'DX ' + a[1] + ' 결과 → ' + (v ? E.resMeta(v).label : '미진단')); }
        else if (a[2] === 'app') { s.app = v; E.log(p, 'DX ' + a[1] + ' 적용성 → ' + E.appMeta(v).label); }
        else s[a[2]] = v;
        break;
      }
      case 'it': {
        const rv = revW(p, key), it = (rv.items[a[1]] = rv.items[a[1]] || {});
        if (a[2] === 'verdict' && v === 'auto') delete it.verdict; else it[a[2]] = v;
        if (a[2] === 'conducted' || a[2] === 'verdict' || a[2] === 'app') E.log(p, key + ' ' + a[1] + ' ' + a[2] + ' → ' + v);
        break;
      }
      case 'chk': { const rv = revW(p, key); (rv.checks[a[1]] = rv.checks[a[1]] || {})[a[2]] = v; break; }
      case 'rvnote': revW(p, key).note = v; break;
      case 'task': {
        const t = p.tasks.find(x => x.id === a[1]); if (!t) break;
        t[a[2]] = v;
        if (a[2] === 'status' && v === 'done' && !t.doneDate) t.doneDate = E.today();
        if (a[2] === 'status') E.log(p, t.id + ' 상태 → ' + v);
        break;
      }
      default: break;
    }
  }

  /* =======================================================================
   * PANE: 통합 대시보드
   * ===================================================================== */
  function paneDash(p) {
    const key = rvKey(), per = p.period, m = E.metrics(p), det = E.detect(p, key), mat = E.maturity(p), ap = E.applicability(p), t = E.today();
    const overdue = p.tasks.filter(x => x.due && x.due < t && x.status !== 'done');
    const urgent = p.tasks.filter(x => x.importance === 'urgent' && x.status !== 'done');
    const conf = det.list.filter(x => x.sev === 'confirmed').length, unc = det.list.filter(x => x.sev === 'unconfirmed').length;
    const unsettled = ap.rows.filter(r => r.jc.eff === 'check' || r.jc.eff === 'cond' || r.oh.eff === 'check' || r.oh.eff === 'cond').length;
    const al = [];
    if (urgent.length) al.push(['bad', '급박한 위험 개선과제 미완료 ' + urgent.length + '건', urgent.map(x => x.id).join(', ') + ' — 작업중지 등 즉각 안전조치 필요성 검토', 'task']);
    if (m.unmetLegal.length) al.push(['bad', '법적 의무 지표 미충족 응답 ' + m.unmetLegal.length + '건', m.unmetLegal.join(', ') + ' — 평균점수로 상쇄되지 않음', 'dx']);
    if (conf) al.push(['bad', halfTxt(per.year, per.half) + ' 반기 점검 누락(입력 기준) ' + conf + '건', '21종 자동 검출 — 반기 7대 점검 탭에서 확인', 'rv']);
    if (unc) al.push(['info', halfTxt(per.year, per.half) + ' 반기 점검 미확인 ' + unc + '건', '입력되지 않은 사실 — 법적 위반으로 단정하지 않고 확인 대상으로 분류', 'rv']);
    if (overdue.length) al.push(['bad', '개선기한 초과 과제 ' + overdue.length + '건', overdue.map(x => x.id).join(', '), 'task']);
    if (unsettled) al.push(['warn', '법적 적용성 미확정 사업장 ' + unsettled + '곳', '조건부 적용·추가 확인 필요 상태 — 컨설턴트 확정 필요', 'appl']);
    if (m.check) al.push(['warn', '진단 지표 적용성 "추가 확인 필요" ' + m.check + '건', '충족률 분모에서 제외되어 있으므로 확정 필요', 'dx']);
    if (m.exclNoReason) al.push(['warn', '적용 제외·해당 없음 사유/법적 근거 미기재 ' + m.exclNoReason + '건', '삭제하지 않고 근거를 기록해야 함', 'dx']);
    if (m.metNoEvid) al.push(['warn', '충족 판정이나 증빙 미확인 ' + m.metNoEvid + '건', '충족은 객관적 증빙으로 확인된 경우에만', 'dx']);
    const alHtml = al.length ? al.map(a => '<div class="cardx cardx--' + (a[0] === 'bad' ? 'alert' : 'warn') + '" style="padding:.7rem 1rem"><div class="row row--sp"><div><b>' + esc(a[1]) + '</b><div class="muted">' + esc(a[2]) + '</div></div><button class="btn btn--line btn--sm" data-act="tab" data-tab="' + a[3] + '">확인하기</button></div></div>').join('')
      : '<div class="cardx cardx--ok"><b>입력 기준 우선 표시 항목이 없습니다.</b><div class="muted">입력하지 않은 항목은 "미진단·미확인"으로 남아 있을 수 있습니다. 빈 화면이 "이행"을 뜻하지 않습니다.</div></div>';

    const strip = (arr) => '<div class="strip">' + arr.map(x => '<div class="' + (x[2] || '') + '"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>').join('') + '</div>';
    const s1 = strip([['전체 진단항목(A~E·G)', m.total], ['적용 대상', m.apply], ['조건부 적용', m.cond, 'warn'], ['적용 제외', m.exclude], ['적용성 미확인', m.check, 'info'], ['진단 완료', m.done], ['미진단', m.unrated, m.unrated ? 'warn' : '']]);
    const s2 = strip([['충족', m.met, 'ok'], ['부분충족', m.part, 'warn'], ['미충족', m.unmet, m.unmet ? 'bad' : ''], ['미확인', m.unk, 'info'], ['기한 미도래', m.due], ['해당 없음', m.na], ['개선 완료 과제', m.tasksDone + '/' + m.tasksTotal, 'ok']]);

    const areas = M.AREAS.filter(a => a.key !== 'F').map(a => {
      const x = m.byArea[a.key];
      return '<div class="axis__row"><b>' + a.key + '. ' + esc(a.name.length > 16 ? a.name.slice(0, 15) + '…' : a.name) + '</b><div class="axis__bar"><i style="width:' + (x.rate == null ? 0 : x.rate) + '%"></i></div><em>' + (x.rate == null ? '—' : x.rate + '%') + '</em></div>';
    }).join('');

    const fcards = M.F_ITEMS.map(F => {
      const i = det.infos[F.id];
      return '<button type="button" class="rvc" data-act="goF" data-fid="' + F.id + '"><div class="rvc__h"><div><span class="rvc__id">' + F.id + '</span><br><b>' + esc(F.title.length > 30 ? F.title.slice(0, 29) + '…' : F.title) + '</b></div>' + appBadge(i.app) + '</div>' +
        '<dl><dt>점검 실시</dt><dd>' + (i.it.conducted === 'yes' ? '실시' : i.it.conducted === 'no' ? '미실시' : '미기재') + '</dd><dt>의무이행 판정</dt><dd>' + resBadge(i.verdict) + '</dd><dt>세부응답 기준</dt><dd>' + legalBadge(i.legal) + '</dd></dl></button>';
    }).join('');

    const lv = M.MATURITY.map((n, i) => '<div class="' + (i === mat.level ? 'on' : '') + '"><b>' + i + '</b>' + esc(n) + '</div>').join('');
    return '<div class="pane">' + (p.virtual ? '<div class="vbanner"><b>가상 테스트 데이터</b> — 실제 고객사 자료가 아닙니다. 실제 자료는 별도 프로젝트로 등록하세요.</div>' : '') +
      '<div><h2>통합 대시보드</h2><p class="sub">' + esc(p.name) + ' · 기준 ' + halfTxt(per.year, per.half) + ' (' + E.halfRange(per.year, per.half).start + ' ~ ' + E.halfRange(per.year, per.half).end + ')</p></div>' +
      '<div class="cardx"><h3>우선 확인 항목 <span class="badge badge--bad">법적 미이행·급박한 위험·점검 누락 우선</span></h3><div style="display:grid;gap:.5rem">' + alHtml + '</div>' +
      '<p class="muted mt-s">이 도구는 전체 평균점수를 제공하지 않습니다. 개별 법적 미이행이 평균으로 상쇄되지 않도록 항목별 상태를 먼저 보여줍니다.</p></div>' +
      '<div class="cardx"><h3>진단 현황</h3>' + s1 + '<div style="height:.5rem"></div>' + s2 +
      '<div class="note" style="margin-bottom:0"><p><b>진단 충족률 ' + (m.rate == null ? '—' : m.rate + '%') + '</b> = 충족 ' + m.met + ' ÷ (적용 대상·조건부 ' + m.applicable + ' − 기한 미도래 ' + m.due + ' − 해당 없음 ' + m.na + ' = ' + m.denom + '). 적용 제외·적용성 미확인은 분모에서 제외, <b>미확인·미진단은 분모에 포함</b>되어 과대평가를 막습니다. F(반기 점검)는 A~E와 중복 집계하지 않습니다. 이 값은 입력 데이터 기준 진단 충족률이며 법적 이행을 보증하지 않습니다.</p></div></div>' +
      '<div class="grid grid-2 res-cols"><div class="cardx"><h3>영역별 충족률</h3><div class="axis">' + areas + '</div></div>' +
      '<div class="cardx"><h3>관리체계 성숙도 <span class="badge badge--gold">내부 컨설팅 기준 · 법정 등급 아님</span></h3><div class="lv">' + lv + '</div><p class="small mt-s">현재 <b>Level ' + mat.level + ' · ' + esc(mat.label) + '</b> — 법적 충족률과 별개입니다. <button class="lnk" data-act="tab" data-tab="hist">판정 기준 보기</button></p></div></div>' +
      '<div class="cardx"><h3>반기별 7대 필수 점검 <span class="badge badge--info">' + halfTxt(per.year, per.half) + ' · 항상 7개 고정 표시</span></h3><div class="rvgrid">' + fcards + '</div>' +
      '<p class="muted mt-s">적용 제외 항목도 삭제하지 않으며 사유·법적 근거를 기록합니다. 점검 완료와 법적 의무 충족은 독립 관리됩니다.</p></div></div>';
  }

  /* =======================================================================
   * PANE: 기업·사업장
   * ===================================================================== */
  function paneProj(p) {
    const c = p.company;
    const cf = [['name', '회사명', 'text'], ['rep', '대표자명', 'text'], ['ceo', '경영책임자명', 'text', '대표이사라는 명칭만으로 경영책임자 해당 여부를 확정하지 않습니다(실질 권한·책임 검토).'],
      ['bizNo', '사업자등록번호', 'text'], ['orgType', '법인·개인사업자 구분', 'text'], ['industry', '주업종', 'text'], ['ksic', '한국표준산업분류 코드', 'text', '업종 DB는 미구축 — 직접 입력값이며 자동 확정하지 않습니다.'],
      ['products', '주요 제품·서비스', 'text'], ['clients', '주요 고객사', 'text'], ['workersTotal', '기업 전체 상시근로자 수', 'number', '사업장 합계보다 우선 사용됩니다. 상시근로자 수와 종사자 수를 혼동하지 마세요.'],
      ['manager', '담당자명', 'text'], ['managerTitle', '담당자 직책', 'text'], ['phone', '담당자 연락처', 'text'], ['email', '이메일', 'text'], ['diagDate', '진단일', 'date'], ['projectName', '컨설팅 프로젝트명', 'text']];
    const coHtml = cf.map(f => fld(f[1], tx('co:' + f[0], c[f[0]], '', f[2]), '', f[3])).join('');
    const wps = p.workplaces.map((w, idx) => wpCard(p, w, idx)).join('');
    return '<div class="pane"><div><h2>기업·사업장 정보</h2><p class="sub">입력한 값은 법적 적용성·사무직 전용 판단·반기 점검 대상 수의 기초가 됩니다. 입력되지 않은 값은 임의로 채우지 않습니다.</p></div>' +
      '<div class="cardx"><h3>컨설팅 프로젝트</h3><div class="fgrid">' + fld('프로젝트 이름', tx('proj:name', p.name)) + '<div class="field"><label>데이터 구분</label><div style="padding:.5rem 0">' + (p.virtual ? '<span class="badge badge--gold">가상 테스트 데이터</span>' : '<span class="badge badge--ok">실제 프로젝트(입력 데이터)</span>') + '</div></div></div></div>' +
      '<div class="cardx"><h3>기업 기본정보</h3><div class="fgrid">' + coHtml + '</div><div class="note note--gold"><p>개인정보(연락처·이메일 등)는 이 브라우저에만 저장됩니다. 외부 AI에 붙여넣을 때는 엔진 탭의 마스킹 도구를 먼저 사용하세요.</p></div></div>' +
      '<div class="row row--sp"><h3 style="margin:0">사업장 (' + p.workplaces.length + ')</h3><button class="btn btn--primary btn--sm" data-act="wp-add">+ 사업장 추가</button></div>' + wps + '</div>';
  }
  function wpCard(p, w, idx) {
    const off = E.officeOnly(w), key = 'wp-' + w.id;
    const offCls = off.r === 'likely' ? 'gold' : off.r === 'no' ? 'na' : 'info';
    const counts = M.WP_COUNTS.map(c => fld(c[1] + ' <small>(명)</small>', tx('wp:' + w.id + ':' + c[0], w[c[0]], '', 'number'))).join('');
    const works = M.WORK_OPTS.map(o => '<label class="chk"><input type="checkbox" data-bind="works:' + w.id + ':' + esc(o) + '"' + (w.works.indexOf(o) >= 0 ? ' checked' : '') + '>' + esc(o) + '</label>').join('');
    const oq = M.OFFICE_Q.map(o => {
      const v = w.officeQ[o.n] || '';
      const ctl = o.type === 'opt'
        ? sel('oq:' + w.id + ':' + o.n, v, [['', '선택'].concat([])].concat(M.OFFICE_OPT.map(x => [x.v, x.label])))
        : seg('oq-' + w.id + '-' + o.n, 'oq:' + w.id + ':' + o.n, v, [['y', '예'], ['n', '아니오']], 'seg--sm');
      return '<div class="chkrow"><div class="chkrow__n">Q' + o.n + '</div><div><div class="chkrow__t">' + esc(o.t) + '</div>' + ctl + '</div></div>';
    }).join('');
    return '<details class="cardx" data-key="' + key + '"' + (isOpen(key, idx === 0) ? ' open' : '') + '><summary style="cursor:pointer;font-weight:700;color:var(--navy)">' + esc(w.name || '(이름 없음)') + ' <span class="chip">' + esc(w.type) + '</span> <span class="chip">상시근로자 ' + (w.workers === '' ? '미입력' : esc(w.workers) + '명') + '</span> <span class="badge badge--' + offCls + '">사무직 전용: ' + esc(off.label) + '</span></summary>' +
      '<div class="mt"><div class="fgrid">' + fld('사업장명', tx('wp:' + w.id + ':name', w.name)) + fld('유형', sel('wp:' + w.id + ':type', w.type, M.WP_TYPES.map(t => [t, t]))) +
      fld('상시근로자 수 <small>(명)</small>', tx('wp:' + w.id + ':workers', w.workers, '', 'number')) +
      fld('주소', tx('wp:' + w.id + ':address', w.address), 'full') + fld('실제 사업내용', tx('wp:' + w.id + ':business', w.business), 'full', '사업자등록증상 업태·종목만으로 법적 업종을 확정하지 않습니다.') +
      fld('사업장별 업종', tx('wp:' + w.id + ':industry', w.industry)) + fld('KSIC 코드', tx('wp:' + w.id + ':ksic', w.ksic)) + fld('교대근무', sel('wp:' + w.id + ':shift', w.shift, [['', '선택'], ['교대근무', '교대근무 있음'], ['비교대', '교대근무 없음']])) +
      fld('건설공사 금액', tx('wp:' + w.id + ':constAmount', w.constAmount, '해당 시')) + fld('관리 책임자', tx('wp:' + w.id + ':manager', w.manager)) +
      fld('사업장 독립성·본사와의 지휘·보고 관계', ta('wp:' + w.id + ':indep', w.indep, '인사·노무·회계 독립성, 안전보건 권한 등'), 'full') + '</div>' +
      '<h4 class="mt">인원 구성 <small class="muted">(미입력은 0이 아니라 "미확인"으로 취급)</small></h4><div class="fgrid fgrid--4">' + counts + '</div>' +
      '<h4 class="mt">작업·설비 현황</h4><div class="fgrid fgrid--4" style="gap:.35rem .8rem">' + works + '</div><p class="muted mt-s">작업·설비 명칭만으로 법적 의무를 확정하지 않습니다. (세부 입력·조건 판단은 규칙 DB 구축 후 연동 — 현재는 기록용)</p>' +
      '<h4 class="mt">사무직 전용 사업장 판단 (12문항) <span class="badge badge--' + offCls + '">' + esc(off.label) + '</span></h4>' + oq +
      '<div class="note ' + (off.r === 'likely' ? 'note--gold' : '') + '"><ul style="margin:0;padding-left:1.1rem">' + off.reasons.map(r => '<li>' + esc(r) + '</li>').join('') + '</ul></div>' +
      '<p class="muted">사무직 근로자가 일부 존재한다는 이유만으로 전용 사업장으로 판단하지 않으며, 전용 사업장이어도 산업안전보건법 전체가 제외되는 것이 아닙니다. 행정해석(산재예방정책과-5529, 2018.12.03)은 원문·현재 유효성 확인 전입니다.</p>' +
      fld('컨설턴트 메모', ta('wp:' + w.id + ':officeNote', w.officeNote, '실제 업무 확인 결과, 직무기술서 대조 등')) +
      (p.workplaces.length > 1 ? '<div class="mt-s"><button class="btn btn--line btn--sm" style="color:var(--bad)" data-act="wp-del" data-id="' + w.id + '">이 사업장 삭제</button></div>' : '') + '</div></details>';
  }

  /* =======================================================================
   * PANE: 법적 적용성
   * ===================================================================== */
  function paneAppl(p) {
    const ap = E.applicability(p);
    const rows = ap.rows.map(r => {
      const cell = (x) => appBadge(x.eff) + (x.ov ? '<div class="small muted">제안: ' + esc(E.appMeta(x.prop).label) + '<br>컨설턴트 확정</div>' : '<div class="small muted">제안값(미확정)</div>');
      return '<tr><td class="cell-h">' + esc(r.wp.name) + '<div class="small muted">' + esc(r.wp.type) + '</div></td><td>' + (r.workers == null ? '미입력' : r.workers + '명') + '</td>' +
        '<td>' + cell(r.jc) + '<div class="small">' + esc(r.jc.why) + '</div><div class="small muted">규칙 ' + r.jc.rule.join(', ') + ' · 미검증</div><button class="lnk" data-act="ov-open" data-key="' + r.jc.key + '">확정·변경</button></td>' +
        '<td>' + esc(r.office.label) + '<ul class="small" style="margin:.2rem 0 0;padding-left:1rem">' + r.office.reasons.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></td>' +
        '<td>' + cell(r.oh) + '<div class="small">' + esc(r.oh.why) + '</div><div class="small muted">규칙 ' + r.oh.rule.join(', ') + ' · 미검증</div><button class="lnk" data-act="ov-open" data-key="' + r.oh.key + '">확정·변경</button></td></tr>';
    }).join('');

    let form = '';
    if (S.ui.ovKey) {
      const [kind, wid] = S.ui.ovKey.split(':'), r = ap.rows.find(x => x.wp.id === wid);
      if (r) {
        const x = kind === 'jc' ? r.jc : r.oh;
        form = '<div class="cardx cardx--warn mt"><h3>적용성 확정·변경 — ' + esc(r.wp.name) + ' / ' + (kind === 'jc' ? '중대재해처벌법' : '산업안전보건법 일부 적용 제외') + '</h3>' +
          '<p class="small">현재: ' + appBadge(x.eff) + ' · 엔진 제안: ' + appBadge(x.prop) + '. 변경 전·후, 사유, 법적 근거, 변경자, 승인자가 이력에 기록되며 기존 이력은 삭제되지 않습니다.</p>' +
          '<div class="fgrid"><div class="field"><label>확정값</label><select id="ovVal">' + M.APP.map(a => '<option value="' + a.v + '"' + (x.eff === a.v ? ' selected' : '') + '>' + a.label + '</option>').join('') + '<option value="__clear">컨설턴트 확정 해제(엔진 제안값 사용)</option></select></div>' +
          '<div class="field"><label>변경자 *</label><input id="ovBy" type="text" value="' + esc(p.company.manager || '') + '"></div><div class="field"><label>승인자</label><input id="ovAp" type="text"></div>' +
          '<div class="field full"><label>변경 사유 *</label><textarea id="ovWhy" rows="2"></textarea></div><div class="field full"><label>관련 법적 근거 * <small>(확인한 조문·행정해석·별표를 직접 기재)</small></label><textarea id="ovBasis" rows="2"></textarea></div></div>' +
          '<div class="row mt-s"><button class="btn btn--primary btn--sm" data-act="ov-save">이력 기록 후 확정</button><button class="btn btn--line btn--sm" data-act="ov-cancel">취소</button><span class="small" id="ovMsg" style="color:var(--bad)"></span></div></div>';
      }
    }
    const logHtml = p.applLog.length ? '<div class="table-wrap"><table class="tbl tbl--sm"><thead><tr><th>일시</th><th>사업장</th><th>구분</th><th>변경 전</th><th>변경 후</th><th>사유</th><th>법적 근거</th><th>변경자</th><th>승인자</th></tr></thead><tbody>' +
      p.applLog.slice().reverse().map(l => '<tr><td>' + esc(l.at.slice(0, 16).replace('T', ' ')) + '</td><td>' + esc(l.wp) + '</td><td>' + esc(l.kind) + '</td><td>' + esc(l.before) + '</td><td>' + esc(l.after) + '</td><td>' + esc(l.reason) + '</td><td>' + esc(l.basis) + '</td><td>' + esc(l.by) + '</td><td>' + nz(l.approver) + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">변경 이력이 없습니다.</p>';
    const simCur = S.ui.simCur !== '' ? S.ui.simCur : (ap.compTotal || '');
    return '<div class="pane"><div><h2>법적 적용성 분석</h2><p class="sub">규칙 기반 판단 결과는 모두 <b>제안값</b>입니다. 법령 원문 대조(미검증) 전이므로 컨설턴트가 확정해야 하며, 정보가 부족하면 "비대상"이 아니라 "추가 확인 필요"를 반환합니다.</p></div>' +
      '<div class="note note--bad"><p><b>미구축 범위.</b> 산안법 시행령 별표 1(적용 제외 유형)·한국표준산업분류 업종 DB·인력 선임 기준(별표 2~6)이 아직 규칙으로 들어있지 않습니다. 따라서 산안법 측 판단은 사무직 전용 12문항 결과만 반영하며, 그 외에는 항상 "추가 확인 필요"로 표시됩니다.</p></div>' +
      '<div class="cardx"><div class="row row--sp"><h3 style="margin:0">사업장별 판단 <span class="badge badge--info">프로젝트 종합: 중처법 ' + esc(E.appMeta(ap.project).label) + '</span></h3><button class="btn btn--line btn--sm" data-act="appl-csv">엑셀용 CSV 내려받기</button></div>' +
      '<div class="table-wrap mt-s"><table class="tbl tbl--sm" style="min-width:880px"><thead><tr><th>사업장</th><th>상시근로자</th><th>중대재해처벌법 적용성</th><th>사무직 전용(12문항)</th><th>산안법 일부 적용 제외(별표 1 관련)</th></tr></thead><tbody>' + rows + '</tbody></table></div>' + form +
      '<p class="muted mt-s">법인 전체 ' + ap.compTotal + '명(기업 입력값 우선, 없으면 사업장 합계). 경영책임자 해당 여부·사업/사업장 판단 단위·종사자 범위·전담조직 설치 의무·기록보존 예외(소상공인)는 본 도구가 판정하지 않으며 컨설턴트 확인이 필요합니다.</p></div>' +
      '<div class="cardx"><h3>적용성 변경 이력</h3>' + logHtml + '</div>' +
      '<div class="cardx"><h3>근로자 수 경계값 시뮬레이션 <span class="badge badge--gold">확인 영역 표시만</span></h3><div class="fgrid fgrid--2" style="max-width:520px"><div class="field"><label>현재 상시근로자 수</label><input type="number" min="0" data-sim="cur" value="' + esc(simCur) + '"></div><div class="field"><label>예상 상시근로자 수</label><input type="number" min="0" data-sim="next" value="' + esc(S.ui.simNext) + '"></div></div><div id="simOut" class="mt-s">' + simHtml(simCur, S.ui.simNext) + '</div></div></div>';
  }
  function simHtml(cur, next) {
    const a = num(cur), b = num(next);
    if (a == null || b == null) return '<p class="muted">두 값을 입력하면 통과하는 경계값을 표시합니다. (경계값: ' + M.BOUNDS.join(', ') + '명)</p>';
    const rows = E.boundary(a, b);
    if (!rows.length) return '<p class="muted">' + a + '명 → ' + b + '명 구간에는 기획안에 지정된 경계값이 없습니다. (업종별 별도 기준은 규칙 DB 구축 후 반영)</p>';
    return '<div class="table-wrap"><table class="tbl tbl--sm"><thead><tr><th>경계</th><th>방향</th><th>다시 확인할 영역</th></tr></thead><tbody>' + rows.map(r => '<tr><td class="cell-h">' + r.b + '명</td><td>' + esc(r.dir) + '</td><td>' + esc(r.note) + '<br><span class="small muted">' + M.BOUND_AREAS.join(' · ') + '</span></td></tr>').join('') + '</tbody></table></div>' +
      '<p class="muted mt-s">특정 인원에 도달했다는 이유만으로 모든 기업에 동일한 의무를 적용하지 않습니다. 구체 의무(선임 인원·위원회·규정 등)는 업종별 별표 대조 후 확정해야 합니다.</p>';
  }

  /* =======================================================================
   * PANE: 맞춤형 진단 A~G
   * ===================================================================== */
  const RES_OPTS = [['', '미진단'], ['met', '충족'], ['part', '부분충족'], ['unmet', '미충족'], ['unk', '미확인'], ['due', '기한 미도래'], ['na', '해당 없음']];
  function paneDx(p) {
    const m = E.metrics(p), area = S.ui.area;
    const pills = M.AREAS.map(a => {
      if (a.key === 'F') return '<button class="pill" data-act="tab" data-tab="rv">F · 반기 7대 점검 <small>→ 별도 탭</small></button>';
      const x = m.byArea[a.key];
      return '<button class="pill' + (area === a.key ? ' is-on' : '') + '" data-act="area" data-area="' + a.key + '">' + a.key + '<small>' + (x.total - x.unrated - (x.total - x.applicable)) + '/' + x.applicable + '</small></button>';
    }).join('');
    const A = M.AREAS.find(a => a.key === area);
    const f = S.ui.filter;
    const list = M.INDICATORS.filter(i => i.area === area).filter(i => {
      const r = E.effRes(p, i.id), app = E.effApp(p, i.id);
      if (f === 'unrated') return r === '' && app !== 'exclude';
      if (f === 'unmet') return r === 'unmet';
      if (f === 'unk') return r === 'unk' || (r === '' && app !== 'exclude');
      if (f === 'gap') return r === 'unmet' || r === 'part';
      return true;
    });
    return '<div class="pane"><div><h2>맞춤형 진단 지표 (A~E·G)</h2><p class="sub">적용성(법적 적용 여부)과 이행 결과는 서로 다른 상태입니다. 안전관리자 선임 대상이라는 판단이 선임을 했다는 뜻은 아닙니다.</p></div>' +
      '<div class="cardx"><div class="pills">' + pills + '</div><div class="row row--sp mt"><div><b>' + area + '. ' + esc(A.name) + '</b><div class="muted">' + esc(A.ref) + '</div></div>' +
      '<label class="muted">필터 <select data-filter style="font:inherit;font-size:.82rem;padding:.3rem .5rem;border:1px solid #cfd7e0;border-radius:7px">' + [['all', '전체'], ['unrated', '미진단'], ['gap', '부분충족+미충족'], ['unmet', '미충족'], ['unk', '미확인·미진단']].map(o => '<option value="' + o[0] + '"' + (f === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label></div></div>' +
      '<div class="note"><p><b>판정 기준.</b> 충족: 구축·이행이 객관적 증빙으로 확인 · 부분충족: 일부만 확인(개별 의무 미이행이 있을 수 있음) · 미충족: 미이행 확인 · <b>미확인: 증빙 부족 — 법적 미이행으로 확정하지 않음</b> · 기한 미도래 · 해당 없음(사유·근거 필수). 증빙 미제출만으로 법적 위반을 확정하지 않습니다.</p></div>' +
      (list.length ? list.map(i => indCard(p, i)).join('') : '<div class="cardx"><p class="muted" style="margin:0">조건에 맞는 지표가 없습니다.</p></div>') + '</div>';
  }
  function indCard(p, i) {
    const s = p.dx[i.id] || {}, app = E.effApp(p, i.id), res = E.effRes(p, i.id), excl = app === 'exclude', hasTask = p.tasks.some(t => t.source === 'dx:' + i.id);
    const needReason = excl || res === 'na';
    const warn = [];
    if (res === 'met' && !s.evid) warn.push('<span class="badge badge--warn">증빙 확인 필요 — 충족은 객관적 증빙이 있을 때만</span>');
    if (needReason && (!s.exclReason || !s.exclBasis)) warn.push('<span class="badge badge--bad">사유·법적 근거 미기재</span>');
    if (res === 'unk') warn.push('<span class="badge badge--info">미확인 ≠ 법적 미이행</span>');
    const aiKey = 'ai-' + i.id;
    return '<article class="ind' + (excl ? ' ind--excl' : '') + '" id="ind-' + i.id + '"><div class="ind__top"><div><h4 class="ind__title"><span class="ind__id">' + i.id + '</span>' + esc(i.title) + '</h4>' +
      '<div class="chips"><span class="badge badge--' + M.KINDS[i.kind].cls + '">' + M.KINDS[i.kind].label + '</span>' + i.fLink.map(f => '<span class="chip">' + f + ' 연계</span>').join('') + '<span class="chip">근거 표기: ' + esc(M.AREAS.find(a => a.key === i.area).ref) + ' · 원문 미대조</span></div></div>' +
      '<div class="chips">' + appBadge(app) + (excl ? '' : resBadge(res)) + '</div></div>' +
      '<p class="ind__q">' + esc(i.q) + '</p><p class="ind__ev"><b>확인할 증빙</b> ' + esc(i.ev.join(' · ')) + '</p>' +
      '<div class="fgrid fgrid--2"><div class="field"><label>적용성</label>' + sel('dx:' + i.id + ':app', app, M.APP.map(a => [a.v, a.label])) + '</div>' +
      (excl ? '<div class="field"><label>처리</label><div class="small muted" style="padding:.5rem 0">적용 제외 — 충족률 분모에서 제외되며 삭제하지 않고 근거를 보존합니다.</div></div>'
        : '<div class="field"><label>진단 결과</label>' + seg('dx-' + i.id, 'dx:' + i.id + ':res', res, RES_OPTS, 'seg--res') + '</div>') + '</div>' +
      (needReason ? '<div class="fgrid fgrid--2 mt-s">' + fld('적용 제외·해당 없음 사유 *', tx('dx:' + i.id + ':exclReason', s.exclReason)) + fld('법적 근거 *', tx('dx:' + i.id + ':exclBasis', s.exclBasis, '확인한 조문·해석을 직접 기재')) + '</div>' : '') +
      (warn.length ? '<div class="chips mt-s">' + warn.join('') + '</div>' : '') +
      '<div class="ind__grid"><div>' + ck('dx:' + i.id + ':evid', s.evid, '증빙자료를 실제로 확인함(문서 보유가 아니라 실제 이행 기록)') + fld('증빙 위치·내용', tx('dx:' + i.id + ':evNote', s.evNote, '예: 2026.06 위험성평가 결과보고서 결재본'), 'mt-s') + '</div>' +
      '<div>' + fld('기업 담당자 답변·확인사항', ta('dx:' + i.id + ':memo', s.memo)) + '</div></div>' +
      '<div class="mt-s">' + fld('현장 확인 결과', ta('dx:' + i.id + ':site', s.site, '', 2)) + '</div>' +
      '<div class="row mt-s">' + ((res === 'part' || res === 'unmet') && !excl ? (hasTask ? '<span class="badge badge--ok">개선과제 생성됨</span>' : '<button class="btn btn--line btn--sm" data-act="mk-dx-task" data-id="' + i.id + '">개선과제 생성</button>') : '') + '</div>' +
      '<details class="dt mt-s" data-key="' + aiKey + '"' + (isOpen(aiKey, false) ? ' open' : '') + '><summary>외부 AI용 분석 프롬프트 (개인정보 마스킹 적용 · 직접 호출 아님)</summary><pre class="ai" id="aip-' + i.id + '">' + esc(E.aiPrompt(p, i)) + '</pre><button class="btn btn--line btn--sm" data-act="copy-ai" data-id="' + i.id + '">프롬프트 복사</button> <span class="muted">AI는 후보·초안만 — 판정은 컨설턴트가 확정합니다.</span></details></article>';
  }

  /* =======================================================================
   * PANE: 반기 7대 점검
   * ===================================================================== */
  const ANS_OPTS = M.ANS.map(a => [a.v, a.label]);
  function paneRv(p) {
    const key = rvKey(), per = p.period, hs = E.halfState(per.year, per.half), rng = E.halfRange(per.year, per.half), rv = E.getRev(p, key);
    const hsB = hs === 'future' ? '<span class="badge badge--gold">반기 시작 전 — 기한 미도래</span>' : hs === 'current' ? '<span class="badge badge--info">반기 진행 중</span>' : '<span class="badge badge--na">반기 종료</span>';
    const fin = (rv.finalized || []).length ? rv.finalized.map(f => esc(f.at.slice(0, 16).replace('T', ' ')) + ' ' + esc(f.by)).join(' / ') : '확정 기록 없음';
    const pills = M.F_ITEMS.map(F => '<button class="pill' + (S.ui.fid === F.id ? ' is-on' : '') + '" data-act="goF" data-fid="' + F.id + '">' + F.id + '</button>').join('');
    return '<div class="pane"><div><h2>경영책임자 반기별 7대 필수 점검·평가</h2><p class="sub">각 반기는 독립 관리기간입니다(직전 점검일로부터 6개월 이내라는 기준으로 관리하지 않음). 상단의 연도·반기를 바꿔 반기별로 기록하세요.</p></div>' +
      '<div class="cardx"><div class="row row--sp"><div><b>' + halfTxt(per.year, per.half) + '</b> <span class="muted">' + rng.start + ' ~ ' + rng.end + '</span> ' + hsB +
      '<div class="muted">확정 이력: ' + fin + '</div></div><div class="toolbar"><button class="btn btn--line btn--sm" data-act="doc-open" data-no="66">종합점검표(#66)</button><button class="btn btn--line btn--sm" data-act="doc-open" data-no="76">경영책임자 종합보고서(#76)</button><button class="btn btn--line btn--sm" data-act="doc-open" data-no="79">누락사항 목록(#79)</button></div></div>' +
      '<div class="note mt-s" style="margin-bottom:0"><p>신규 사업 개시·법 적용 개시 등 특수상황의 <b>최초 점검기한</b>은 관련 법령과 공식 해석을 확인해야 하며 본 도구가 계산하지 않습니다.</p></div></div>' +
      '<div class="cardx"><h3>7대 점검 현황 <span class="badge badge--info">항상 같은 순서·삭제 불가</span></h3><div class="rvgrid" id="rvCards">' + rvCards(p, key) + '</div></div>' +
      '<div class="cardx"><h3>누락 자동 검출 (21종) <span class="badge badge--gold">입력 기록 기준</span></h3><div id="rvDetect">' + rvDetect(p, key) + '</div></div>' +
      '<div class="cardx"><div class="pills" style="margin-bottom:.8rem">' + pills + '</div><div id="rvDetail">' + rvDetail(p, key, S.ui.fid) + '</div></div>' +
      '<div class="cardx"><h3>종합점검 확정</h3><p class="small">미충족·부분충족 사항에 후속조치(내용·담당자·기한)가 없으면 확정할 수 없습니다. 점검을 실시했더라도 법적 미충족은 남을 수 있으며, 확정 후에도 잔여 누락은 보고서에 그대로 표기됩니다.</p>' +
      '<div class="row"><div class="field" style="width:220px"><label>확정자 *</label><input id="finBy" type="text" value="' + esc(p.company.manager || '') + '"></div><button class="btn btn--primary btn--sm" data-act="rv-finalize">검증 후 종합점검 확정</button></div><div id="finMsg" class="mt-s">' + (S.ui.finalMsg || '') + '</div></div></div>';
  }
  function rvCards(p, key) {
    return M.F_ITEMS.map(F => {
      const i = E.itemInfo(p, key, F.id), it = i.it;
      const sites = it.conducted !== 'yes' ? '—' : (i.sitesDone == null ? '대상 ' + i.sitesTotal + ' · 완료 미입력' : i.sitesDone + '/' + i.sitesTotal);
      const miss = i.sitesMiss == null ? '—' : (i.sitesMiss ? '<b style="color:var(--bad)">' + i.sitesMiss + '개소 누락</b>' : '없음');
      const tg = i.targetsTotal == null ? '—' : i.targetsTotal + '명';
      const tdn = i.targetsDone == null ? '—' : i.targetsDone + '명' + (i.targetsMiss ? ' <b style="color:var(--bad)">(' + i.targetsMiss + ' 누락)</b>' : '');
      const done = i.tasks ? (i.tasksDone === i.tasks ? '완료' : '미완료 ' + (i.tasks - i.tasksDone)) : '—';
      return '<button type="button" class="rvc' + (S.ui.fid === F.id ? ' is-on' : '') + '" data-act="goF" data-fid="' + F.id + '"><div class="rvc__h"><div><span class="rvc__id">' + F.id + '</span><br><b>' + esc(F.title) + '</b></div></div>' +
        '<dl><dt>적용성</dt><dd>' + appBadge(i.app) + '</dd><dt>점검 실시</dt><dd>' + (it.conducted === 'yes' ? '실시' : it.conducted === 'no' ? '<b style="color:var(--bad)">미실시</b>' : '미기재') + '</dd><dt>점검일</dt><dd>' + nz(it.checkDate) + '</dd>' +
        '<dt>의무이행 판정</dt><dd>' + resBadge(i.verdict) + (i.isSuggested && i.verdict ? ' <small>(제안)</small>' : '') + '</dd><dt>세부응답 기준</dt><dd>' + legalBadge(i.legal) + '</dd>' +
        '<dt>관련 사업장 수</dt><dd>' + i.sitesTotal + '</dd><dt>점검 사업장</dt><dd>' + sites + '</dd><dt>사업장 점검 누락</dt><dd>' + miss + '</dd>' +
        '<dt>평가 대상자</dt><dd>' + tg + '</dd><dt>평가 완료</dt><dd>' + tdn + '</dd><dt>증빙 등록</dt><dd>' + (it.evid ? '등록' : '미등록') + '</dd>' +
        '<dt>경영책임자 보고</dt><dd>' + (it.reportDate ? esc(it.reportDate) : '미기재') + '</dd><dt>개선과제 수</dt><dd>' + i.tasks + '</dd><dt>개선 완료</dt><dd>' + done + '</dd></dl>' +
        '<div class="pbar"><i style="width:' + Math.round((i.answered / F.checks.length) * 100) + '%"></i></div><div class="small muted" style="margin-top:.2rem">세부 확인 ' + i.answered + '/' + F.checks.length + '</div></button>';
    }).join('');
  }
  function rvDetect(p, key) {
    const d = E.detect(p, key);
    if (d.hs === 'future') return '<p class="muted" style="margin:0">이 반기는 아직 시작되지 않아 <b>기한 미도래</b> 상태입니다. 누락 검출은 반기 시작 후 수행됩니다.</p>';
    const cnt = {}; d.list.forEach(x => { const c = cnt[x.no] = cnt[x.no] || { confirmed: 0, unconfirmed: 0, pending: 0 }; c[x.sev]++; });
    const cells = M.DETECT.map(r => {
      const c = cnt[r[0]]; const cls = !c ? '' : c.confirmed ? 'bad' : c.unconfirmed ? 'info' : 'warn';
      const n = c ? c.confirmed + c.unconfirmed + c.pending : 0;
      return '<div class="dcell ' + cls + '"><span>' + esc(r[1]) + '</span><b>' + (n || '·') + '</b></div>';
    }).join('');
    const SEV = { confirmed: ['bad', '누락 확인'], unconfirmed: ['info', '미확인'], pending: ['warn', '반기 진행 중'] };
    const items = d.list.slice().sort((a, b) => a.no - b.no).map(x => '<div class="ditem"><span class="no">' + x.no + '</span><div><b>' + esc(M.DETECT[x.no - 1][1]) + '</b><div class="muted">' + esc(x.detail) + '</div></div><span class="badge badge--' + SEV[x.sev][0] + '">' + SEV[x.sev][1] + '</span></div>').join('');
    return '<div class="dgrid">' + cells + '</div>' + (items ? '<div class="dlist">' + items + '</div>' : '<p class="muted mt-s" style="margin-bottom:0">검출된 항목 없음 — 입력된 기록 기준이며 입력되지 않은 사실은 확인되지 않았음을 의미합니다.</p>') +
      '<p class="muted mt-s" style="margin-bottom:0">"누락 확인"은 입력 기록상 미실시·미충족으로 표시된 경우, "미확인"은 입력이 없어 확인할 수 없는 경우입니다. 법적 위반 여부를 단정하지 않습니다.</p>';
  }
  function rvStrip(p, key, fid) {
    const i = E.itemInfo(p, key, fid), F = i.F;
    const sg = '<div class="strip"><div class="ok"><b>' + i.st.yes + '</b><span>충족 응답</span></div><div class="warn"><b>' + i.st.partial + '</b><span>부분</span></div><div class="bad"><b>' + i.st.no + '</b><span>미충족</span></div><div class="info"><b>' + i.st.unk + '</b><span>미확인</span></div><div><b>' + i.st.na + '</b><span>해당없음</span></div><div><b>' + i.st.blank + '</b><span>미응답</span></div><div><b>' + i.answered + '/' + F.checks.length + '</b><span>응답 진행</span></div></div>';
    return sg + '<div class="row mt-s"><span class="small">엔진 제안 판정:</span> ' + resBadge(i.suggested) + ' <span class="small">· 세부응답 기준 법적 상태:</span> ' + legalBadge(i.legal) + (i.it.verdict ? ' <span class="small">· 컨설턴트 확정 판정:</span> ' + resBadge(i.it.verdict) : '') + '</div>';
  }
  function rvDetail(p, key, fid) {
    const i = E.itemInfo(p, key, fid), F = i.F, it = i.it, b = 'it:' + fid + ':', defSites = p.workplaces.length;
    const rows = F.checks.map(c => {
      const bad = i.chk[c.n] === 'no';
      return '<div class="chkrow"><div class="chkrow__n">' + c.n + '</div><div><div class="chkrow__t">' + esc(c.t) + (c.k === 'halfcheck' ? ' <span class="badge badge--gold tag">반기 점검</span>' : '') + (bad ? ' <span class="badge badge--bad tag">미충족</span>' : '') + '</div>' + seg('chk-' + fid + '-' + c.n, 'chk:' + fid + ':' + c.n, i.chk[c.n] || '', ANS_OPTS, 'seg--sm') + '</div></div>';
    }).join('');
    const tl = fid === 'F-02' ? ['평가 대상자 수', '평가 완료 인원'] : ['점검·확인 대상자 수(선택)', '완료 인원(선택)'];
    return '<div class="row row--sp"><h3 style="margin:0">' + F.id + ' ' + esc(F.title) + '</h3>' + appBadge(i.app) + '</div>' +
      '<p class="muted">법적 근거 표기: ' + esc(F.ref) + ' <span class="badge badge--na">기획안 기재 · 원문 대조 필요</span></p><p class="small">' + esc(F.summary) + '</p>' +
      '<div class="note note--gold"><ul style="margin:0;padding-left:1.1rem">' + F.cautions.map(c => '<li>' + esc(c) + '</li>').join('') + '</ul></div>' +
      '<div id="rvStrip" class="mt-s">' + rvStrip(p, key, fid) + '</div>' +
      '<h4 class="mt">점검 기록</h4><div class="fgrid">' +
      fld('적용성', sel(b + 'app', i.app, M.APP.map(a => [a.v, a.label]))) + fld('적용 제외 사유' + (i.app === 'exclude' ? ' *' : ''), tx(b + 'exclReason', it.exclReason)) + fld('적용 제외 법적 근거' + (i.app === 'exclude' ? ' *' : ''), tx(b + 'exclBasis', it.exclBasis, '확인한 조문·해석')) +
      '<div class="field"><label>점검 실시 여부</label>' + seg('cd-' + fid, b + 'conducted', it.conducted || '', [['yes', '실시'], ['no', '미실시']], 'seg--sm') + '</div>' +
      fld('점검일', tx(b + 'checkDate', it.checkDate, '', 'date')) + fld('점검 담당자', tx(b + 'checker', it.checker)) + fld('점검방법', tx(b + 'method', it.method, '서면·인터뷰·현장확인')) +
      fld('관련 사업장 수', tx(b + 'sitesTotal', it.sitesTotal, '기본 ' + defSites, 'number'), '', '미입력 시 등록된 사업장 수(' + defSites + ')') + fld('점검 완료 사업장 수', tx(b + 'sitesDone', it.sitesDone, '', 'number')) + '<div></div>' +
      fld(tl[0], tx(b + 'targetsTotal', it.targetsTotal, '', 'number')) + fld(tl[1], tx(b + 'targetsDone', it.targetsDone, '', 'number')) + '<div></div>' +
      fld('주요 미흡사항', ta(b + 'gaps', it.gaps), 'full') +
      '<div class="field full">' + ck(b + 'evid', it.evid, '증빙자료 등록(문서 보유가 아니라 실제 이행 기록)') + '</div>' + fld('증빙 위치·내용', tx(b + 'evNote', it.evNote), 'full') +
      fld('경영책임자 보고일', tx(b + 'reportDate', it.reportDate, '', 'date')) + '<div class="field"><label>경영책임자 확인</label>' + ck(b + 'ceoConfirm', it.ceoConfirm, '보고 내용을 확인함') + '</div><div></div>' +
      fld('경영책임자 지시사항', ta(b + 'ceoDirective', it.ceoDirective), 'full') +
      fld('후속조치 (필요한 조치 내용)', ta(b + 'followUp', it.followUp), 'full') +
      fld('개선 담당자', tx(b + 'actionOwner', it.actionOwner)) + fld('필요 예산', tx(b + 'budget', it.budget, '금액·산출근거')) + fld('예산 확보 여부', sel(b + 'budgetSecured', it.budgetSecured || '', [['', '미기재'], ['yes', '확보'], ['no', '미확보'], ['na', '필요 없음(사유 기재)']])) +
      fld('개선 완료기한', tx(b + 'dueDate', it.dueDate, '', 'date')) + fld('실제 개선 완료일', tx(b + 'completed', it.completed, '', 'date')) + '<div class="field"><label>완료 증빙</label>' + ck(b + 'completionEvidence', it.completionEvidence, '완료 증빙 확인') + '</div>' +
      fld('개선 효과성 확인', ta(b + 'effect', it.effect), 'full') + '</div>' +
      '<h4 class="mt">세부 확인사항 (' + F.checks.length + '문항)</h4>' + rows +
      '<h4 class="mt">법적 의무이행 판정</h4><p class="small">세부 응답을 근거로 한 엔진 제안값이 기본 적용됩니다. 컨설턴트가 직접 확정하면 확정값이 우선합니다.</p>' +
      seg('vd-' + fid, b + 'verdict', it.verdict || 'auto', [['auto', '제안 사용']].concat(RES_OPTS.slice(1)), 'seg--res') +
      '<div class="row mt"><button class="btn btn--line btn--sm" data-act="rv-mktask" data-fid="' + fid + '">이 항목 개선과제 생성</button><button class="btn btn--line btn--sm" data-act="doc-open" data-no="' + (F.no === 1 ? 67 : F.no === 2 ? 68 : F.no + 68) + '">점검표 미리보기</button><button class="btn btn--line btn--sm" style="color:var(--bad)" data-act="rv-reset" data-fid="' + fid + '">이 항목 세부응답 초기화</button></div>';
  }

  /* =======================================================================
   * PANE: 개선과제
   * ===================================================================== */
  function paneTask(p) {
    const t0 = E.today();
    const cards = p.tasks.map(t => {
      const od = t.due && t.due < t0 && t.status !== 'done', k = 'task-' + t.id, b = 'task:' + t.id + ':';
      return '<details class="task" data-key="' + k + '"' + (isOpen(k, false) ? ' open' : '') + '><summary><span class="task__id">' + t.id + '</span><span><b>' + esc(t.title || '(제목 없음)') + '</b><br><span class="small muted">' + esc(t.source || '수동 등록') + ' · 담당 ' + (t.owner ? esc(t.owner) : '미지정') + ' · 기한 ' + (t.due ? esc(t.due) : '미설정') + '</span></span><span class="chips">' + impBadge(t.importance) + (od ? '<span class="badge badge--bad">기한 초과</span>' : '') + badgeFor(M.TASK_STATUS.map(x => ({ v: x.v, label: x.label, cls: x.v === 'done' ? 'ok' : x.v === 'doing' ? 'info' : 'na' })), t.status) + '</span></summary>' +
        '<div class="task__body"><div class="fgrid">' + fld('과제명', tx(b + 'title', t.title), 'full') + fld('중요도', sel(b + 'importance', t.importance, M.IMPORTANCE.map(x => [x.v, x.label]))) + fld('진행상태', sel(b + 'status', t.status, M.TASK_STATUS.map(x => [x.v, x.label]))) + fld('관련 진단지표', tx(b + 'indId', t.indId)) +
        fld('법적 근거', tx(b + 'legalBasis', t.legalBasis), 'full', '법적 의무 미이행은 관련 법령의 조치사항·기한을 우선 적용') +
        (t.importance === 'urgent' ? fld('즉각 안전조치(작업중지 등) 필요성 *', ta(b + 'urgentNote', t.urgentNote), 'full') : '') +
        fld('[확인사항] 실제 확인된 내용·증빙', ta(b + 'confirm', t.confirm), 'full') + fld('[개선필요사항] 법적 의무·필수 체계 미흡', ta(b + 'need', t.need), 'full') + fld('[권고사항] 법적 의무와 구분되는 수준 향상', ta(b + 'reco', t.reco), 'full') +
        fld('[근본원인] 미확인 시 "추정 또는 추가 확인 필요"', ta(b + 'root', t.root), 'full') + fld('[시정조치]', ta(b + 'fix', t.fix), 'full') + fld('[재발방지]', ta(b + 'prevent', t.prevent), 'full') +
        fld('개선 담당자', tx(b + 'owner', t.owner)) + fld('필요 예산', tx(b + 'budget', t.budget)) + fld('시작일', tx(b + 'start', t.start, '', 'date')) + fld('완료기한', tx(b + 'due', t.due, '', 'date')) + fld('실제 완료일', tx(b + 'doneDate', t.doneDate, '', 'date')) + '<div class="field"><label>개선 증빙</label>' + ck(b + 'evidence', t.evidence, '완료 증빙 확인') + '</div>' +
        fld('개선 효과성', ta(b + 'effect', t.effect), 'full') + fld('컨설턴트 검토', ta(b + 'consultant', t.consultant)) + fld('경영책임자 승인·확인', ta(b + 'ceo', t.ceo)) + '</div>' +
        (t.status === 'done' && !t.evidence ? '<div class="note note--bad"><p>완료로 표시되었으나 증빙이 확인되지 않았습니다(누락 검출 #21 대상).</p></div>' : '') +
        '<div class="mt-s"><button class="btn btn--line btn--sm" style="color:var(--bad)" data-act="task-del" data-id="' + t.id + '">과제 삭제</button></div></div></details>';
    }).join('');
    const imp = M.IMPORTANCE.map(x => x.label + ' ' + p.tasks.filter(t => t.importance === x.v).length).join(' · ');
    return '<div class="pane"><div><h2>개선과제 관리</h2><p class="sub">확인사항 → 개선필요사항 → 권고사항 → 근본원인 → 시정조치 → 재발방지 → 완료일정. 확인되지 않은 사실은 단정하지 않고, 법적 의무와 컨설팅 권고를 구분합니다.</p></div>' +
      '<div class="cardx"><div class="row row--sp"><div><b>과제 ' + p.tasks.length + '건</b> · 완료 ' + p.tasks.filter(t => t.status === 'done').length + '<div class="muted">' + imp + '</div></div><div class="toolbar"><button class="btn btn--primary btn--sm" data-act="task-derive">진단·반기 결과에서 자동 도출</button><button class="btn btn--line btn--sm" data-act="task-add">수동 추가</button><button class="btn btn--line btn--sm" data-act="doc-open" data-no="87">관리대장(#87)</button></div></div>' +
      '<p class="muted mt-s" style="margin-bottom:0">자동 도출은 "부분충족·미충족"으로 판정된 지표와 반기 항목만 대상으로 하며, 이미 생성된 과제는 중복 생성하지 않습니다. 근본원인은 확인 전까지 "추가 확인 필요"로 둡니다.</p></div>' +
      (cards || '<div class="cardx"><p class="muted" style="margin:0">등록된 개선과제가 없습니다.</p></div>') + '</div>';
  }

  /* =======================================================================
   * PANE: 이력·비교·성숙도
   * ===================================================================== */
  function paneHist(p) {
    const mat = E.maturity(p), snaps = p.snapshots;
    const a = snaps.find(s => s.id === S.ui.cmpA) || snaps[snaps.length - 2], z = snaps.find(s => s.id === S.ui.cmpB) || snaps[snaps.length - 1];
    const opt = cur => snaps.map(s => '<option value="' + s.id + '"' + (cur && cur.id === s.id ? ' selected' : '') + '>#' + s.seq + ' ' + esc(s.label) + ' (' + s.at.slice(0, 10) + ')</option>').join('');
    let cmp = '<p class="muted">비교하려면 저장된 스냅샷이 2개 이상 필요합니다.</p>';
    if (snaps.length >= 2 && a && z) {
      const d = E.compare(a, z), dv = (x, y, up) => { if (x == null || y == null) return '—'; const v = Math.round((y - x) * 10) / 10; return (v > 0 ? '<span class="' + (up ? 'delta-up' : 'delta-dn') + '">+' + v + '</span>' : v < 0 ? '<span class="' + (up ? 'delta-dn' : 'delta-up') + '">' + v + '</span>' : '0'); };
      const mk = (k, l, up) => '<tr><td class="cell-h">' + l + '</td><td>' + fmt(a.m[k]) + '</td><td>' + fmt(z.m[k]) + '</td><td>' + dv(a.m[k], z.m[k], up) + '</td></tr>';
      cmp = '<div class="fgrid fgrid--2" style="max-width:640px"><div class="field"><label>이전(A)</label><select data-cmp="A">' + opt(a) + '</select></div><div class="field"><label>이후(B)</label><select data-cmp="B">' + opt(z) + '</select></div></div>' +
        '<div class="table-wrap mt-s"><table class="tbl tbl--sm"><thead><tr><th>지표</th><th>A</th><th>B</th><th>변화</th></tr></thead><tbody>' + mk('rate', '진단 충족률(%)', true) + mk('met', '충족', true) + mk('part', '부분충족', false) + mk('unmet', '미충족', false) + mk('unk', '미확인', false) + mk('unrated', '미진단', false) + mk('due', '기한 미도래', true) + '</tbody></table></div>' +
        '<h4 class="mt">지표별 변경 (' + d.length + '건) <span class="muted">동일한 지표번호로 연결 · 기존 결과는 덮어쓰지 않음</span></h4>' +
        (d.length ? '<div class="table-wrap"><table class="tbl tbl--sm"><thead><tr><th>지표</th><th>제목</th><th>A</th><th>B</th></tr></thead><tbody>' + d.map(x => '<tr><td class="cell-h">' + x.id + '</td><td>' + esc(x.title) + '</td><td>' + appBadge(x.a.app) + ' ' + resBadge(x.a.res) + '</td><td>' + appBadge(x.b.app) + ' ' + resBadge(x.b.res) + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">변경된 지표가 없습니다.</p>') +
        '<div class="mt-s"><button class="btn btn--line btn--sm" data-act="doc-open" data-no="91">비교표 문서(#91)</button></div>';
    }
    const list = snaps.length ? '<div class="table-wrap"><table class="tbl tbl--sm"><thead><tr><th>#</th><th>구분</th><th>라벨</th><th>진단일</th><th>저장 일시</th><th>충족률</th><th>충족/부분/미충족/미확인</th><th>개선과제 완료</th></tr></thead><tbody>' +
      snaps.slice().reverse().map(s => '<tr><td>' + s.seq + '</td><td>' + esc(s.type) + '</td><td class="cell-h">' + esc(s.label) + '</td><td>' + esc(s.diagDate) + '</td><td>' + esc(s.at.slice(0, 16).replace('T', ' ')) + '</td><td>' + (s.m.rate == null ? '—' : s.m.rate + '%') + '</td><td>' + s.m.met + ' / ' + s.m.part + ' / ' + s.m.unmet + ' / ' + s.m.unk + '</td><td>' + s.tasks.done + '/' + s.tasks.total + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">저장된 진단 스냅샷이 없습니다.</p>';
    const crit = mat.crit.map(c => '<li><span class="ck ' + (c.ok ? 'y' : 'n') + '">' + (c.ok ? '✔' : '○') + '</span><span>Level ' + c.lv + ' — ' + esc(c.text) + '</span></li>').join('');
    const audit = p.audit.slice(-25).reverse().map(x => '<tr><td>' + esc(x.at.slice(0, 19).replace('T', ' ')) + '</td><td>' + esc(x.msg) + '</td></tr>').join('');
    return '<div class="pane"><div><h2>진단 이력·1차·2차 비교·성숙도</h2><p class="sub">스냅샷은 저장 시점의 판정을 그대로 보존하며 이후 수정으로 덮어쓰지 않습니다.</p></div>' +
      '<div class="cardx"><h3>현재 상태를 진단 이력으로 저장</h3><div class="fgrid"><div class="field"><label>구분</label><select id="snType">' + ['사전진단', '1차 진단', '2차 진단', '반기 점검', '기타'].map(x => '<option>' + x + '</option>').join('') + '</select></div><div class="field"><label>라벨</label><input id="snLabel" type="text" placeholder="예: 1차 현장진단 2026-11"></div><div class="field"><label>&nbsp;</label><button class="btn btn--primary btn--sm" data-act="snap-save">스냅샷 저장</button></div></div><div class="mt-s">' + list + '</div></div>' +
      '<div class="cardx"><h3>1차·2차 진단 비교</h3>' + cmp + '</div>' +
      '<div class="cardx"><h3>관리체계 성숙도 — Level ' + mat.level + ' · ' + esc(mat.label) + ' <span class="badge badge--gold">내부 컨설팅 기준 · 법정 등급·인증 아님</span></h3><div class="lv">' + M.MATURITY.map((n, i) => '<div class="' + (i === mat.level ? 'on' : '') + '"><b>' + i + '</b>' + esc(n) + '</div>').join('') + '</div><ul class="crit">' + crit + '</ul><p class="muted mt-s">판정 임계값은 이 프로토타입의 설계값이며 법적 충족률과 구분됩니다. 누적 달성 방식(하위 단계 미충족 시 상위 불가).</p></div>' +
      '<div class="cardx"><h3>변경 로그 <span class="muted">(최근 25건)</span></h3>' + (audit ? '<div class="table-wrap"><table class="tbl tbl--sm"><tbody>' + audit + '</tbody></table></div>' : '<p class="muted">기록 없음</p>') + '</div></div>';
  }

  /* =======================================================================
   * PANE: 산출물 95종
   * ===================================================================== */
  function paneDocs(p) {
    const key = rvKey();
    const groups = M.DOC_GROUPS.map((g, gi) => {
      const k = 'dg-' + g.key, gen = g.items.filter(x => x[2]).length;
      return '<details class="docgroup" data-key="' + k + '"' + (isOpen(k, gi === 4) ? ' open' : '') + '><summary>' + esc(g.name) + ' <span class="muted">(' + g.items.length + '종 · 생성 가능 ' + gen + ')</span></summary><div class="doclist">' +
        g.items.map(x => '<div class="docitem' + (x[2] ? ' is-gen' : '') + '"><span class="no">' + x[0] + '</span><span>' + esc(x[1]) + '</span>' + (x[2] ? '<button class="btn btn--line btn--sm" data-act="doc-open" data-no="' + x[0] + '">미리보기</button>' : '<span class="badge badge--na">미구현</span>') + '</div>').join('') + '</div></details>';
    }).join('');
    let pv = '';
    if (S.ui.doc) {
      const doc = D.build(S.ui.doc, p, key);
      if (doc) pv = '<div id="docPreview"><div class="row row--sp no-print" style="margin-bottom:.6rem"><b>미리보기 — #' + doc.no + ' ' + esc(doc.title) + '</b><div class="toolbar"><button class="btn btn--line btn--sm" data-act="doc-copy">Markdown 복사</button><button class="btn btn--line btn--sm" data-act="doc-md">.md</button><button class="btn btn--line btn--sm" data-act="doc-word">Word용 .doc</button>' + (D.hasTable(doc) ? '<button class="btn btn--line btn--sm" data-act="doc-csv">Excel용 .csv</button>' : '') + '<button class="btn btn--primary btn--sm" data-act="doc-print">인쇄 / PDF 저장</button></div></div><div class="docpv">' + D.toHtml(doc) + '</div></div>';
    }
    return '<div class="pane"><div><h2>산출 문서 95종 (기획안 PART 16)</h2><p class="sub">생성 가능 <b>' + D.genCount() + '종</b> / 95종 — 입력 데이터로 채워지는 초안만 구현했고, 나머지 ' + (95 - D.genCount()) + '종은 "미구현"으로 표시합니다. 모든 문서는 기업 승인 전까지 초안입니다.</p></div>' +
      '<div class="note note--gold"><p><b>출력 형식 한계.</b> 현재는 Markdown·Word에서 열 수 있는 .doc(HTML 기반)·Excel용 .csv·브라우저 인쇄(PDF 저장)만 지원합니다. 서식·수식·데이터 유효성·조건부 서식이 있는 정식 .xlsx/.docx와 조직도 이미지 출력은 서버 또는 별도 라이브러리가 필요해 구현하지 않았습니다. 기준 기간: <b>' + halfTxt(p.period.year, p.period.half) + '</b>(상단에서 변경).</p></div>' +
      pv + '<div class="cardx"><h3>문서 카탈로그</h3>' + groups + '</div></div>';
  }

  /* =======================================================================
   * PANE: 엔진·규칙 현황
   * ===================================================================== */
  function paneEng(p) {
    const eng = M.ENGINES.map(e => {
      const st = M.ENGINE_STATUS[e.status];
      return '<div class="eng__c"><h4><span>' + String(e.no).padStart(2, '0') + ' ' + esc(e.name) + '</span><span class="badge badge--' + st.cls + '">' + st.label + '</span></h4><div class="en">' + esc(e.en) + ' · ' + esc(e.sub) + '</div><h5>구현된 범위</h5><ul>' + e.has.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul><h5>미구현·외부 연동 필요</h5><ul>' + e.todo.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>';
    }).join('');
    const RS = { impl: ['ok', '구현'], partial: ['warn', '부분'], missing: ['bad', '미구축'] };
    const rules = M.RULES.map(r => '<tr><td class="cell-h">' + r.id + '</td><td>' + esc(r.title) + '<div class="small muted">' + esc(r.content) + '</div></td><td>' + esc(r.source) + '</td><td><span class="badge badge--' + RS[r.status][0] + '">' + RS[r.status][1] + '</span></td><td><span class="badge badge--' + (r.verified ? 'ok' : 'na') + '">' + (r.verified ? '검증 완료' : '미검증') + '</span></td><td class="small">' + esc(r.note) + '</td></tr>').join('');
    const cnt = k => M.ENGINES.filter(e => e.status === k).length;
    return '<div class="pane"><div><h2>엔진·규칙 현황</h2><p class="sub">8개 핵심 엔진의 실제 구현 범위와 법령 규칙 검증 현황입니다. 구현되지 않은 기능은 완료로 표시하지 않습니다.</p></div>' +
      '<div class="cardx"><h3>구현 요약</h3><div class="chips"><span class="badge badge--ok">구현(프로토타입 범위) ' + cnt('impl') + '</span><span class="badge badge--warn">부분 구현 ' + cnt('partial') + '</span><span class="badge badge--na">설계만 ' + cnt('design') + '</span><span class="badge badge--info">외부 연동 필요 ' + cnt('ext') + '</span></div>' +
      '<div class="note mt-s" style="margin-bottom:0"><p><b>AI 연결 상태: 연결 없음.</b> 정적 사이트에서는 API 키를 안전하게 보관할 수 없어 LLM을 직접 호출하지 않습니다. 대신 지표별 "외부 AI용 프롬프트"(개인정보 마스킹 적용)를 만들어 드리며, AI 결과는 초안으로만 사용하고 컨설턴트가 확정합니다. 사용자 인증·기업별 접근통제·서버 백업·알림 발송·HWP/PDF 분석도 서버 없이는 구현할 수 없어 포함하지 않았습니다(저장은 이 브라우저 localStorage).</p></div></div>' +
      '<div class="eng">' + eng + '</div>' +
      '<div class="cardx"><h3>법적 판단 규칙 레지스트리 <span class="badge badge--bad">전 규칙 원문 미대조</span></h3><div class="table-wrap"><table class="tbl tbl--sm" style="min-width:860px"><thead><tr><th>규칙 ID</th><th>내용</th><th>출처</th><th>구현</th><th>검증</th><th>비고</th></tr></thead><tbody>' + rules + '</tbody></table></div>' +
      '<p class="muted mt-s">모든 규칙은 verified=false(미검증)입니다. 미검증 규칙은 확정 판단이 아니라 <b>제안값</b>으로만 쓰이며, 데이터가 없거나 상충하면 "추가 확인 필요"를 반환합니다. 인터넷·공식 법령 API에 연결되어 있지 않으므로 최신 법령을 확인했다고 표시하지 않습니다.</p></div>' +
      '<div class="cardx"><h3>개인정보 마스킹 도구 <span class="badge badge--info">외부 AI에 붙여넣기 전</span></h3><p class="small">주민등록번호·전화번호·이메일·사업자번호 형식을 가립니다(형식 기반이므로 이름·주소 등은 직접 확인).</p><textarea id="maskIn" rows="4" style="width:100%;font:inherit;font-size:.86rem;padding:.5rem;border:1px solid #cfd7e0;border-radius:7px" placeholder="여기에 붙여넣기">' + esc(S.ui.mask) + '</textarea><pre class="ai mt-s" id="maskOut">' + esc(E.mask(S.ui.mask)) + '</pre><button class="btn btn--line btn--sm" data-act="mask-copy">마스킹 결과 복사</button></div></div>';
  }

  /* =======================================================================
   * 렌더·내비
   * ===================================================================== */
  const TABS = [['dash', '통합 대시보드'], ['proj', '기업·사업장'], ['appl', '법적 적용성'], ['dx', '맞춤형 진단 A~G'], ['rv', '반기 7대 점검'], ['task', '개선과제'], ['hist', '이력·비교·성숙도'], ['docs', '산출물 95종'], ['eng', '엔진·규칙 현황']];
  function renderNav() {
    const p = P(), m = E.metrics(p), key = rvKey();
    const cnt = {
      proj: p.workplaces.length, dx: m.done + '/' + m.applicable, rv: M.F_ITEMS.filter(F => E.itemInfo(p, key, F.id).it.conducted === 'yes').length + '/7',
      task: m.tasksDone + '/' + m.tasksTotal, hist: p.snapshots.length, docs: D.genCount() + '/95', eng: 8
    };
    $('#dxNav').innerHTML = TABS.map(t => '<a href="#" data-act="tab" data-tab="' + t[0] + '" class="' + (S.ui.tab === t[0] ? 'is-active' : '') + '"><b>' + t[1] + '</b><span class="n">' + (cnt[t[0]] == null ? '' : cnt[t[0]]) + '</span></a>').join('');
  }
  function renderBar() {
    const p = P(), c = E.currentHalf();
    $('#selProject').innerHTML = S.projects.map(x => '<option value="' + x.id + '"' + (x.id === S.cur ? ' selected' : '') + '>' + (x.virtual ? '[가상] ' : '') + esc(x.name) + '</option>').join('');
    const ys = []; for (let y = c.year - 3; y <= c.year + 1; y++) ys.push(y);
    $('#selYear').innerHTML = ys.map(y => '<option' + (y === p.period.year ? ' selected' : '') + '>' + y + '</option>').join('');
    $('#selHalf').value = String(p.period.half);
    const hs = E.halfState(p.period.year, p.period.half);
    $('#halfBadge').innerHTML = '<span class="badge badge--' + (hs === 'future' ? 'gold' : hs === 'current' ? 'info' : 'na') + '">' + (hs === 'future' ? '기한 미도래' : hs === 'current' ? '진행 중' : '종료') + '</span>';
  }
  const PANES = { dash: paneDash, proj: paneProj, appl: paneAppl, dx: paneDx, rv: paneRv, task: paneTask, hist: paneHist, docs: paneDocs, eng: paneEng };
  function render() {
    const p = P(); if (!p) return;
    renderBar(); renderNav();
    $('#pane').innerHTML = (PANES[S.ui.tab] || paneDash)(p);
  }
  function go(tab, fid) {
    S.ui.tab = tab; if (fid) S.ui.fid = fid; persist(); render();
    const el = $('#mdiMain'); if (el) el.scrollIntoView({ block: 'start' });
  }
  function refreshRv() {
    const p = P(), key = rvKey(); if (S.ui.tab !== 'rv') return;
    const a = $('#rvCards'), b = $('#rvDetect'), c = $('#rvStrip');
    if (a) a.innerHTML = rvCards(p, key); if (b) b.innerHTML = rvDetect(p, key); if (c) c.innerHTML = rvStrip(p, key, S.ui.fid);
  }

  /* ---------------- 행동 ---------------- */
  const A = {
    tab: t => go(t.dataset.tab),
    goF: t => go('rv', t.dataset.fid),
    area: t => { S.ui.area = t.dataset.area; persist(); render(); },
    'wp-add': () => { const p = P(); p.workplaces.push(E.newWorkplace('새 사업장', '지점')); E.log(p, '사업장 추가'); persist(); render(); },
    'wp-del': t => { const p = P(), w = wpById(t.dataset.id); if (!w || !confirm('사업장 "' + w.name + '"과 입력된 사무직 판단 내용을 삭제합니다. 계속할까요?')) return; p.workplaces = p.workplaces.filter(x => x.id !== w.id); E.log(p, '사업장 삭제: ' + w.name); persist(); render(); },
    'ov-open': t => { S.ui.ovKey = t.dataset.key; persist(); render(); },
    'ov-cancel': () => { S.ui.ovKey = null; render(); },
    'ov-save': () => {
      const p = P(), key = S.ui.ovKey, [kind, wid] = key.split(':'), ap = E.applicability(p), r = ap.rows.find(x => x.wp.id === wid), x = kind === 'jc' ? r.jc : r.oh;
      const val = $('#ovVal').value, why = $('#ovWhy').value.trim(), basis = $('#ovBasis').value.trim(), by = $('#ovBy').value.trim(), apv = $('#ovAp').value.trim();
      if (!why || !basis || !by) { $('#ovMsg').textContent = '변경 사유·법적 근거·변경자는 필수입니다.'; return; }
      const after = val === '__clear' ? x.prop : val;
      p.applLog.push({ at: new Date().toISOString(), wp: r.wp.name, kind: kind === 'jc' ? '중처법 적용성' : '산안법 일부 적용 제외', before: E.appMeta(x.eff).label, after: E.appMeta(after).label + (val === '__clear' ? '(제안값 복귀)' : ''), reason: why, basis: basis, by: by, approver: apv });
      if (val === '__clear') delete p.override[key]; else p.override[key] = { value: val, reason: why, basis: basis, by: by, approver: apv, at: new Date().toISOString() };
      E.log(p, '적용성 확정 ' + r.wp.name + ' ' + kind + ' → ' + E.appMeta(after).label);
      S.ui.ovKey = null; persist(); render();
    },
    'appl-csv': () => {
      const p = P(), ap = E.applicability(p), q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
      const L = [['사업장', '유형', '상시근로자', '중처법 제안', '중처법 확정', '중처법 사유', '사무직 전용(12문항)', '산안법 일부 적용 제외 제안', '산안법 확정', '비고(미검증)'].map(q).join(',')];
      ap.rows.forEach(r => L.push([r.wp.name, r.wp.type, r.workers == null ? '미입력' : r.workers, E.appMeta(r.jc.prop).label, r.jc.ov ? E.appMeta(r.jc.ov.value).label : '미확정', r.jc.why, r.office.label, E.appMeta(r.oh.prop).label, r.oh.ov ? E.appMeta(r.oh.ov.value).label : '미확정', '법령 규칙 원문 미대조 — 제안값'].map(q).join(',')));
      dl(safe(p.name) + '_적용성.csv', '\ufeff' + L.join('\r\n'), 'text/csv');
    },
    'mk-dx-task': t => {
      const p = P(), d = E.deriveTasks(p).filter(x => x.source === 'dx:' + t.dataset.id);
      if (d.length) { p.tasks.push(d[0]); E.log(p, '개선과제 생성 ' + d[0].id); persist(); render(); }
    },
    'copy-ai': t => { const el = $('#aip-' + t.dataset.id); if (el) copy(el.textContent, t); },
    'rv-mktask': t => {
      const p = P(), src = 'rv:' + rvKey() + ':' + t.dataset.fid, d = E.deriveTasks(p).filter(x => x.source === src);
      if (!d.length) { alert('생성할 과제가 없습니다. (이미 생성되었거나, 판정이 부분충족·미충족이 아니거나, 적용 제외 상태입니다.)'); return; }
      p.tasks.push(d[0]); E.log(p, '개선과제 생성 ' + d[0].id); persist(); render();
    },
    'rv-reset': t => { const p = P(), rv = revW(p, rvKey()); if (!confirm(t.dataset.fid + '의 세부 확인사항 응답만 초기화합니다(점검 기록은 유지). 계속할까요?')) return; delete rv.checks[t.dataset.fid]; E.log(p, rvKey() + ' ' + t.dataset.fid + ' 세부응답 초기화'); persist(); render(); },
    'rv-finalize': () => {
      const p = P(), key = rvKey(), by = ($('#finBy').value || '').trim(), v = E.validateFinalize(p, key);
      if (!by) { S.ui.finalMsg = '<span class="badge badge--bad">확정자를 입력하세요.</span>'; render(); return; }
      if (v.blocking.length) { S.ui.finalMsg = '<div class="note note--bad"><b>확정할 수 없습니다.</b><ul style="margin:.3rem 0 0;padding-left:1.1rem">' + v.blocking.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>'; render(); return; }
      revW(p, key).finalized.push({ at: new Date().toISOString(), by: by });
      E.log(p, key + ' 종합점검 확정(' + by + ')');
      S.ui.finalMsg = '<div class="note"><b>확정되었습니다(이력 추가).</b> 단, 잔여 누락·미확인 ' + v.warn + '건은 보고서에 그대로 표기됩니다. 확정은 법적 의무 충족을 의미하지 않습니다.</div>';
      persist(); render();
    },
    'task-add': () => { const p = P(), t = E.makeTask(p, { title: '새 개선과제', source: '' }); p.tasks.push(t); S.ui.open['task-' + t.id] = true; E.log(p, '개선과제 수동 추가 ' + t.id); persist(); render(); },
    'task-derive': () => {
      const p = P(), d = E.deriveTasks(p);
      if (!d.length) { alert('새로 도출할 과제가 없습니다. (부분충족·미충족 판정이 있고 아직 과제가 생성되지 않은 항목만 대상입니다.)'); return; }
      d.forEach(x => p.tasks.push(x)); E.log(p, '개선과제 자동 도출 ' + d.length + '건'); persist(); render();
    },
    'task-del': t => { const p = P(); if (!confirm('과제 ' + t.dataset.id + '를 삭제합니다. 계속할까요?')) return; p.tasks = p.tasks.filter(x => x.id !== t.dataset.id); E.log(p, '개선과제 삭제 ' + t.dataset.id); persist(); render(); },
    'snap-save': () => {
      const p = P(), type = $('#snType').value, label = $('#snLabel').value.trim();
      p.snapshots.push(E.snapshot(p, type, label || undefined)); E.log(p, '진단 스냅샷 저장: ' + (label || type)); persist(); render();
    },
    'doc-open': t => { S.ui.doc = Number(t.dataset.no); S.ui.tab = 'docs'; persist(); render(); const el = $('#docPreview'); if (el) el.scrollIntoView({ block: 'start' }); },
    'doc-copy': t => { const d = D.build(S.ui.doc, P(), rvKey()); if (d) copy(D.toMd(d), t); },
    'doc-md': () => { const d = D.build(S.ui.doc, P(), rvKey()); if (d) dl(safe(P().name) + '_' + d.no + '_' + safe(d.title) + '.md', D.toMd(d), 'text/markdown'); },
    'doc-word': () => { const d = D.build(S.ui.doc, P(), rvKey()); if (d) dl(safe(P().name) + '_' + d.no + '_' + safe(d.title) + '.doc', D.toDoc(d), 'application/msword'); },
    'doc-csv': () => { const d = D.build(S.ui.doc, P(), rvKey()); if (d) dl(safe(P().name) + '_' + d.no + '_' + safe(d.title) + '.csv', D.toCsv(d), 'text/csv'); },
    'doc-print': () => { document.body.classList.add('print-doc'); const off = () => { document.body.classList.remove('print-doc'); window.removeEventListener('afterprint', off); }; window.addEventListener('afterprint', off); setTimeout(() => window.print(), 50); },
    'mask-copy': t => copy(E.mask(S.ui.mask), t)
  };

  /* ---------------- 샘플(가상 테스트 기업) ---------------- */
  const ALLQ = (o) => { const q = {}; M.OFFICE_Q.forEach(x => { q[x.n] = x.type === 'opt' ? 'none' : (x.want === 'y' ? 'y' : 'n'); }); return Object.assign(q, o || {}); };
  function mkWp(over) { return Object.assign(E.newWorkplace(), over); }
  const SAMPLES = [
    ['s1', '테스트 기업 1 — 상시근로자 4명 소규모 서비스', p => { Object.assign(p.company, { name: '(가상) 소규모서비스', workersTotal: '4', industry: '서비스업' }); p.workplaces = [mkWp({ name: '본사', workers: '4', office: '2', nonOffice: '2', business: '고객 대면 서비스' })]; }],
    ['s3', '테스트 기업 3 — 15명 금속가공 제조업', p => { Object.assign(p.company, { name: '(가상) 금속가공제조', workersTotal: '15', industry: '금속가공제품 제조업' }); p.workplaces = [mkWp({ name: '제1공장', type: '공장', workers: '15', office: '3', nonOffice: '12', production: '12', business: '금속 프레스·용접 가공', works: ['생산 및 제조', '프레스 사용', '용접 및 용단작업', '중량물 취급'], officeQ: { 1: 'n', 2: 'y' } })]; }],
    ['s5', '테스트 기업 5 — 30명 사무직 전용 사업장', p => { Object.assign(p.company, { name: '(가상) 사무직전용', workersTotal: '30', industry: '경영컨설팅' }); p.workplaces = [mkWp({ name: '본사', workers: '30', office: '30', nonOffice: '0', business: '경영 자문·문서 작업', works: ['사무업무', '고객응대 업무'], officeQ: ALLQ() })]; }],
    ['s7', '테스트 기업 7 — 본사 사무직 6명 + 생산공장 10명(복수 사업장)', p => { Object.assign(p.company, { name: '(가상) 복수사업장제조', workersTotal: '16', industry: '전자부품 제조업' }); p.workplaces = [mkWp({ name: '본사', workers: '6', office: '6', business: '기획·영업·총무', works: ['사무업무'], officeQ: ALLQ({ 10: 'y', 11: 'ps' }) }), mkWp({ name: '생산공장', type: '공장', workers: '10', production: '10', business: '전자부품 생산', works: ['생산 및 제조', '검사 및 선별', '포장'], officeQ: { 1: 'n', 2: 'y', 3: 'y', 4: 'y' } })]; }],
    ['s9', '테스트 기업 9 — 경비·미화 위탁 사무직 전용 사업장', p => { Object.assign(p.company, { name: '(가상) 사무직전용(위탁)', workersTotal: '25', industry: '정보서비스업' }); p.workplaces = [mkWp({ name: '본사', workers: '25', office: '25', business: '정보 서비스', works: ['사무업무'], officeQ: ALLQ(), officeNote: '경비·미화 용역 상주(F-05 검토 필요)' })]; p.dx['E-01'] = { res: 'unk', memo: '경비·미화 위탁업무 존재 — 실질 지배·운영·관리 책임 확인 필요(가상)' }; }],
    ['s0', '시연용 — (주)한빛테크(가상) 전체 기능 데이터', fillDemo]
  ];
  function fillDemo(p) {
    const prev = E.prevHalf(E.currentHalf()), key = E.hk(prev.year, prev.half);
    p.period = { year: prev.year, half: prev.half };
    Object.assign(p.company, { name: '(주)한빛테크(가상)', ceo: '김○○ 대표이사(가상)', rep: '김○○', workersTotal: '180', industry: '소프트웨어 개발·IT 서비스', manager: '이○○', managerTitle: '안전보건 담당', diagDate: E.today(), projectName: '2026 안전보건 확보의무 컨설팅(가상)' });
    p.workplaces = [
      mkWp({ name: '본사', workers: '150', office: '140', nonOffice: '10', business: 'SW 개발', works: ['사무업무', '고객응대 업무'], officeQ: ALLQ({ 8: 'y' }), officeNote: 'Q1과 Q8 응답 상충 → 실제 업무 확인 필요(가상)' }),
      mkWp({ name: '수도권 지사', type: '지사', workers: '30', field: '30', business: '고객사 현장 설치·유지보수', works: ['현장 설치', '유지보수', '전기작업'], officeQ: { 1: 'n', 7: 'y', 8: 'y' } })];
    const d = p.dx, set = (id, o) => { d[id] = Object.assign(d[id] || {}, o); };
    set('A-01', { res: 'met', evid: true, evNote: '2026 안전보건 경영방침 공표본' }); set('A-02', { app: 'exclude', exclReason: '전담조직 설치 의무 비해당으로 판단(가상 예시)', exclBasis: '근거 조문 확인 필요(가상 예시)' });
    set('A-03', { res: 'part', memo: '본사 위험성평가 실시, 지사 미실시' }); set('A-04', { res: 'unk' }); set('A-05', { res: 'part' }); set('A-06', { res: 'unmet', memo: '선임 대상 여부 미검토' });
    set('A-07', { res: 'met', evid: true }); set('A-08', { res: 'part' }); set('A-09', { res: 'unk' });
    ['B-01', 'B-02', 'B-03', 'B-04', 'B-05', 'C-01', 'C-02', 'C-03', 'C-04'].forEach(id => set(id, { res: 'na', exclReason: id[0] === 'B' ? '해당 반기 산업재해 발생 없음(가상)' : '행정기관 명령 없음(가상)', exclBasis: '재해·명령 발생 이력 확인 필요(가상 예시)' }));
    set('D-01', { res: 'met', evid: true }); set('D-02', { res: 'part' }); set('D-03', { res: 'unk' }); set('D-05', { res: 'part' }); set('D-06', { res: 'unmet' }); set('D-07', { res: 'unmet' });
    set('E-01', { res: 'met', evid: true }); set('E-02', { res: 'part' }); set('E-03', { res: 'unk' }); set('E-04', { res: 'unmet' });
    set('G-01', { res: 'part' }); set('G-02', { res: 'met' }); set('G-03', { res: 'part' }); set('G-04', { res: 'unk' });
    const rv = { items: {}, checks: {}, finalized: [], note: '' }; p.reviews[key] = rv;
    const ck = (fid, map, def) => { const F = M.F_MAP[fid], o = {}; F.checks.forEach(c => { o[c.n] = map[c.n] || def || ''; }); rv.checks[fid] = o; };
    rv.items['F-01'] = { conducted: 'yes', checkDate: prev.year + '-06-20', checker: '이○○', method: '서면+인터뷰', sitesTotal: '2', sitesDone: '1', gaps: '지사 위험성평가 미실시', evid: true, evNote: '본사 위험성평가 결과보고서' };
    ck('F-01', { 3: 'partial', 7: 'no', 8: 'na', 9: 'partial', 10: 'partial', 12: 'partial', 13: 'unk', 14: 'unk', 15: 'partial' }, 'yes');
    rv.items['F-02'] = { conducted: 'yes', checkDate: prev.year + '-06-25', targetsTotal: '12', targetsDone: '9', followUp: '지사 관리감독자 평가 보완', actionOwner: '인사팀장', dueDate: prev.year + '-07-31', gaps: '관리감독자 3명 평가 누락' };
    ck('F-02', { 6: 'unk', 7: 'partial', 8: 'partial', 9: 'partial' }, 'yes');
    rv.items['F-03'] = { conducted: 'yes', checkDate: prev.year + '-06-27', reportDate: prev.year + '-07-05', ceoConfirm: true, evid: true };
    ck('F-03', { 5: 'no', 7: 'partial' }, 'yes');
    rv.items['F-04'] = { conducted: 'no' };
    rv.items['F-05'] = { app: 'exclude' };
    rv.items['F-06'] = { conducted: 'yes', checkDate: prev.year + '-06-28', reportDate: prev.year + '-07-02', ceoConfirm: true, followUp: '법규 준수평가 실시 및 미이행 의무 조치', actionOwner: '안전보건 담당', dueDate: prev.year + '-12-31', budgetSecured: 'yes', evid: true };
    ck('F-06', { 4: 'partial', 5: 'unk', 9: 'no', 12: 'partial' }, 'yes');
    rv.items['F-07'] = { conducted: 'yes', checkDate: prev.year + '-06-29' };
    ck('F-07', { 3: 'unk', 4: 'partial', 10: 'no', 11: 'partial' }, 'yes');
    E.deriveTasks(p).forEach(t => p.tasks.push(t));
    p.snapshots.push(E.snapshot(p, '1차 진단', '1차 진단(예시)'));
    set('A-03', { res: 'met', evid: true, evNote: '지사 위험성평가 결과보고서(가상)' }); set('D-06', { res: 'part' }); set('D-02', { res: 'met', evid: true });
    const t1 = p.tasks.find(t => t.source === 'dx:A-03'); if (t1) { t1.status = 'done'; t1.doneDate = E.today(); t1.evidence = true; t1.owner = '안전보건 담당'; }
    const t2 = p.tasks.find(t => t.source === 'dx:A-06'); if (t2) { t2.importance = 'legal'; t2.due = prev.year + '-09-30'; t2.owner = '인사팀장'; }
    p.snapshots.push(E.snapshot(p, '2차 진단', '2차 진단(예시)'));
    E.log(p, '가상 시연 데이터 생성');
  }

  /* ---------------- 이벤트 ---------------- */
  const isText = el => el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && ['text', 'number', 'date', 'email'].indexOf(el.type) >= 0);
  function bind() {
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      if (t.tagName === 'A') e.preventDefault();
      const f = A[t.dataset.act]; if (f) f(t, e);
    });
    document.addEventListener('input', e => {
      const t = e.target;
      if (t.dataset.bind && isText(t)) { setVal(t.dataset.bind, t.value); persist(); refreshRv(); }
      else if (t.dataset.sim) { S.ui[t.dataset.sim === 'cur' ? 'simCur' : 'simNext'] = t.value; persist(); const o = $('#simOut'); if (o) { const ap = E.applicability(P()); o.innerHTML = simHtml(S.ui.simCur !== '' ? S.ui.simCur : ap.compTotal, S.ui.simNext); } }
      else if (t.id === 'maskIn') { S.ui.mask = t.value; persist(); $('#maskOut').textContent = E.mask(t.value); }
    });
    document.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.bind && !isText(t)) { setVal(t.dataset.bind, t.type === 'checkbox' ? t.checked : t.value); persist(); render(); }
      else if (t.dataset.filter !== undefined) { S.ui.filter = t.value; persist(); render(); }
      else if (t.dataset.cmp) { S.ui[t.dataset.cmp === 'A' ? 'cmpA' : 'cmpB'] = t.value; persist(); render(); }
    });
    document.addEventListener('toggle', e => { const d = e.target; if (d.tagName === 'DETAILS' && d.dataset.key) { S.ui.open[d.dataset.key] = d.open; persist(); } }, true);

    $('#selProject').addEventListener('change', e => { S.cur = e.target.value; S.ui.ovKey = null; S.ui.doc = null; persist(); render(); });
    $('#selYear').addEventListener('change', e => { P().period.year = Number(e.target.value); S.ui.finalMsg = null; persist(); render(); });
    $('#selHalf').addEventListener('change', e => { P().period.half = Number(e.target.value); S.ui.finalMsg = null; persist(); render(); });
    $('#btnNew').addEventListener('click', () => { const n = prompt('새 프로젝트 이름', '새 컨설팅 프로젝트'); if (!n) return; const p = E.newProject(n, false); S.projects.push(p); S.cur = p.id; S.ui.tab = 'proj'; persist(); render(); });
    $('#selSample').innerHTML = '<option value="">가상 테스트 기업 불러오기…</option>' + SAMPLES.map(s => '<option value="' + s[0] + '">' + esc(s[1]) + '</option>').join('');
    $('#btnSample').addEventListener('click', () => {
      const v = $('#selSample').value; if (!v) { alert('불러올 가상 테스트 기업을 선택하세요.'); return; }
      const s = SAMPLES.find(x => x[0] === v), p = E.newProject(s[1], true); s[2](p); p.workplaces = p.workplaces.map(w => Object.assign(E.newWorkplace(), w, { officeQ: w.officeQ || {}, works: w.works || [] }));
      S.projects.push(p); S.cur = p.id; S.ui.tab = v === 's0' ? 'dash' : 'appl'; persist(); render();
    });
    $('#btnDelete').addEventListener('click', () => {
      const p = P(); if (!confirm('프로젝트 "' + p.name + '"의 모든 데이터(진단·반기 점검·개선과제·이력)를 삭제합니다. 먼저 백업(JSON)을 받으셨나요? 계속할까요?')) return;
      S.projects = S.projects.filter(x => x.id !== p.id);
      if (!S.projects.length) S.projects.push(E.newProject('새 컨설팅 프로젝트', false));
      S.cur = S.projects[0].id; persist(); render();
    });
    $('#btnExport').addEventListener('click', () => dl('MDI-SGA_백업_' + E.today() + '.json', JSON.stringify({ app: 'MDI-SGA', version: M.VERSION, exportedAt: new Date().toISOString(), projects: S.projects }, null, 2), 'application/json'));
    $('#fileImport').addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const o = JSON.parse(rd.result); if (!o || o.app !== 'MDI-SGA' || !Array.isArray(o.projects)) throw new Error('MDI-SGA 백업 파일이 아닙니다.');
          const ids = {}; S.projects.forEach(p => { ids[p.id] = 1; });
          o.projects.forEach(p => { const q = normalize(p); if (ids[q.id]) { q.id = E.uid('p'); q.name += ' (복원)'; } S.projects.push(q); ids[q.id] = 1; });
          alert('복원 완료: ' + o.projects.length + '개 프로젝트를 추가했습니다. 기존 프로젝트는 덮어쓰지 않았습니다.'); persist(); render();
        } catch (err) { alert('복원 실패: ' + err.message); }
        e.target.value = '';
      };
      rd.readAsText(f);
    });
    $('#btnPrintPage').addEventListener('click', () => window.print());
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!$('#pane')) return;
    load(); bind(); render();
    const q = location.search;
    if (/[?&]demo=1/.test(q) || document.body.hasAttribute('data-demo')) { $('#selSample').value = 's0'; $('#btnSample').click(); }
    const m = /[?&]tab=(\w+)/.exec(q); if (m && PANES[m[1]]) go(m[1]);
  });
})();
