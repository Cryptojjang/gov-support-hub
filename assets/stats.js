// 익명 방문 통계 + "AI 사업계획서 초안 자동 작성" 오픈 알림 신청
// 개인을 식별하는 정보는 보내지 않습니다(무작위 방문자 번호만). 알림 신청은 동의한 경우에만 연락처를 보냅니다.
(function () {
  const API = 'https://gov-hub-stats.sojaerader-license.workers.dev';
  const $ = (s, r = document) => r.querySelector(s);
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  let vid = ls.get('ghv');
  if (!vid) { vid = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()); ls.set('ghv', vid); }
  const qs = new URLSearchParams(location.search);
  const srcParam = qs.get('src') || qs.get('utm_source') || '';
  if (srcParam) { try { sessionStorage.setItem('ghsrc', srcParam); } catch (e) {} }
  const sessSrc = () => { try { return sessionStorage.getItem('ghsrc') || ''; } catch (e) { return ''; } };
  const bot = navigator.webdriver || /bot|crawler|spider|headless/i.test(navigator.userAgent);
  function send(e, extra) {
    if (bot) return;
    const body = JSON.stringify(Object.assign({ e, v: vid }, extra || {}));
    fetch(API + '/e', { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, keepalive: true, mode: 'cors' })
      .catch(() => { try { navigator.sendBeacon && navigator.sendBeacon(API + '/e', new Blob([body], { type: 'text/plain' })); } catch (err) {} });
  }
  window.ghTrack = send;

  // 페이지뷰: 첫 진입 1회(유입 경로 포함) + 화면 이동마다
  let first = true;
  try { first = !sessionStorage.getItem('ghseen'); sessionStorage.setItem('ghseen', '1'); } catch (e) {}
  send('view', { first, r: srcParam, ref: document.referrer });
  let lastHash = location.hash;
  const onRoute = () => {
    const h = location.hash || '#/';
    if (h === lastHash) return; lastHash = h;
    if (h.startsWith('#/p/')) return; // 상세는 아래 모달 감시로 센다
    send('view', {});
    if (h.startsWith('#/docs')) send('docs_view', {});
  };
  window.addEventListener('hashchange', onRoute);
  if ((location.hash || '').startsWith('#/docs')) send('docs_view', {});

  // 공고 상세 모달이 열릴 때
  const modal = () => $('#modal');
  let lastDetail = '';
  const watchModal = () => {
    const m = modal(); if (!m) return;
    new MutationObserver(() => {
      if (m.hidden) { lastDetail = ''; return; }
      const id = $('#modalBody [data-star]')?.dataset.star || '';
      if (id && id !== lastDetail) { lastDetail = id; send('detail', { id }); addDetailCta(id); }
    }).observe(m, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true });
  };

  // 버튼 클릭 이벤트
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button, a'); if (!t) return;
    if (t.id === 'dWord') send('doc_download');
    else if (t.id === 'dPrint') send('doc_print');
    else if (t.id === 'dCopy') send('doc_copy');
    else if (t.id === 'aiRun') send('ai_try');
    else if (t.id === 'dIcs' || t.id === 'icsAll') send('ics');
    else if (t.id === 'dShare') send('share');
    else if (t.matches('.modal-card .actions a.btn.pri')) send('apply_click', { id: lastDetail });
    else if (t.hasAttribute('data-wl')) { e.preventDefault(); openWaitlist(t.getAttribute('data-wl')); }
  }, true);

  // ---------- 알림 신청 UI ----------
  const css = `.wl-box{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:linear-gradient(90deg,#fff7d6,#ffeaa0);border:1px solid #f3d36b;border-radius:14px;padding:14px 16px;margin:0 0 14px}
.wl-box b{font-size:16px}.wl-box p{margin:4px 0 0;font-size:13.5px;color:#5b4a12}
.wl-ov{position:fixed;inset:0;background:rgba(10,20,40,.5);z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px}
.wl-card{background:#fff;border-radius:16px;max-width:440px;width:100%;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.25);font-size:14.5px;max-height:92vh;overflow:auto}
.wl-card h3{margin:0 0 6px;font-size:19px}.wl-card label{display:block;font-weight:700;margin:12px 0 4px;font-size:13.5px}
.wl-card input,.wl-card select{width:100%;box-sizing:border-box;padding:10px;border:1px solid #d5dbe6;border-radius:10px;font:inherit}
.wl-card .agree{display:flex;gap:8px;align-items:flex-start;font-weight:500;font-size:12.5px;color:#444;margin-top:12px}.wl-card .agree input{width:auto;margin-top:3px}
.wl-card .row2{display:flex;gap:8px;margin-top:16px}.wl-card .row2 button{flex:1;padding:11px;border-radius:10px;border:0;font:inherit;font-weight:800;cursor:pointer}
.wl-card .go{background:#1849a9;color:#fff}.wl-card .no{background:#eef1f6;color:#333}.wl-card .err{color:#c62828;font-size:13px;margin-top:8px;min-height:1em}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function addDocsBanner() {
    const tpls = $('#tpls'); if (!tpls || $('#wlBox')) return;
    const d = document.createElement('div'); d.className = 'wl-box'; d.id = 'wlBox';
    d.innerHTML = `<div><b>✨ AI가 사업계획서 초안을 통째로 써 드려요 (준비 중)</b><p>공고와 내 사업 정보만 넣으면 PSST 사업계획서·신청서 초안을 자동으로 작성하는 기능을 준비하고 있어요. 오픈하면 가장 먼저 알려 드릴게요.</p></div><button class="btn pri" data-wl="docs">오픈 알림 받기</button>`;
    tpls.parentNode.insertBefore(d, tpls);
  }
  function addDetailCta(id) {
    const a = $('#modalBody .actions'); if (!a || a.querySelector('[data-wl]')) return;
    const b = document.createElement('button'); b.className = 'btn'; b.setAttribute('data-wl', 'detail:' + id); b.textContent = '✨ AI 초안 작성 알림 받기';
    a.appendChild(b);
  }
  const app = document.getElementById('app');
  if (app) new MutationObserver(() => addDocsBanner()).observe(app, { childList: true });

  function openWaitlist(from) {
    send('wl_open', {});
    const pid = String(from || '').startsWith('detail:') ? from.slice(7) : (ls.get('docPid') || '').replace(/"/g, '');
    const ov = document.createElement('div'); ov.className = 'wl-ov';
    ov.innerHTML = `<div class="wl-card" role="dialog" aria-modal="true">
      <h3>AI 사업계획서 초안 · 오픈 알림</h3>
      <div style="color:#555;font-size:13.5px">기능이 열리면 한 번 알려 드려요. 광고 문자는 보내지 않아요.</div>
      <label>이메일 또는 휴대폰 번호</label><input id="wlC" placeholder="예) hong@naver.com 또는 010-1234-5678" autocomplete="email">
      <label>업종·아이템 (선택)</label><input id="wlB" placeholder="예) 동네 카페, 온라인 의류 쇼핑몰, 예비창업(앱)">
      <label>가장 필요한 서류 (선택)</label><select id="wlW"><option value="">선택</option><option>PSST 사업계획서 (예비·초기창업)</option><option>소상공인 지원사업 신청서</option><option>정책자금 신청서·사업계획서</option><option>기타</option></select>
      <div class="agree"><input type="checkbox" id="wlA"><span><b>개인정보 수집·이용 동의 (필수)</b><br>수집 항목: 연락처, 업종, 필요한 서류 · 목적: AI 초안 작성 기능 오픈 안내 · 보관: 안내 후 6개월 또는 삭제 요청 시 즉시 파기. 동의하지 않으면 신청할 수 없어요.</span></div>
      <div class="err" id="wlE"></div>
      <div class="row2"><button class="no" id="wlX">닫기</button><button class="go" id="wlS">알림 신청</button></div></div>`;
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    $('#wlX', ov).onclick = close;
    $('#wlS', ov).onclick = async () => {
      const err = $('#wlE', ov); err.textContent = '';
      if (!$('#wlA', ov).checked) { err.textContent = '개인정보 수집·이용에 동의해 주세요.'; return; }
      const btn = $('#wlS', ov); btn.disabled = true; btn.textContent = '신청 중…';
      try {
        const r = await fetch(API + '/waitlist', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ contact: $('#wlC', ov).value, biz: $('#wlB', ov).value, want: $('#wlW', ov).value, consent: true, r: srcParam || sessSrc(), ref: document.referrer, pid }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) throw new Error(j.error || '잠시 후 다시 시도해 주세요');
        $('.wl-card', ov).innerHTML = `<h3>신청 완료 🙌</h3><p>AI 사업계획서 초안 기능이 열리면 알려 드릴게요.<br>그동안 무료 서류 양식으로 먼저 준비해 보세요.</p><div class="row2"><button class="go" id="wlOk">확인</button></div>`;
        $('#wlOk', ov).onclick = close;
      } catch (e2) { err.textContent = e2.message; btn.disabled = false; btn.textContent = '알림 신청'; }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchModal); else watchModal();
})();
