/* 방문 집계 v2 (2026-12-24) — 익명 카운터만 전송(개인정보·식별자 0)
   · PV: 페이지 로드마다 1회 / UV: 브라우저당 하루 1회(KST)
   · 자동 수집기(검색 로봇 등)는 방문 수에서 빼고 따로 셈(t:'bot')
   · 유입 경로(r): 이번 방문의 첫 화면에서만 1회 — 정해진 이름으로만 보냄, 주소·검색어는 보내지 않음
   · 처음 들어온 화면(l): home / usim / g:<나라> / etc
   · 실제로 둘러본 방문(t:'eng'): 화면을 내리거나 누르거나 15초 머문 방문 — 경로별 1회
   · 단계(t:'ev'): view(상품 봄) · co(결제 화면) · paid(결제 완료) — 경로별, 방문당 1회
   · 실패해도 조용히 무시 */
(function () {
  'use strict';
  try {
    var VAPI = 'https://jdisim-proxy.vercel.app/api/jdios?fn=visit';
    var ua = navigator.userAgent || '';
    var path = location.pathname || '/';
    var surf = (/mobile/.test(path) || (window.innerWidth || 1000) < 768) ? 'mo' : 'pc';
    var pg = /^\/guide(\/|$)/.test(path) ? 'guide' : /usim/.test(path) ? 'usim' : (path === '/' || /^\/(index|mobile)(\.html)?$/.test(path)) ? 'home' : 'etc';
    var today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
    function send(o) {
      try { fetch(VAPI, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o), keepalive: true }).catch(function () {}); } catch (e) {}
    }
    // 0) 자동 수집기 — 방문 수에 넣지 않음
    function botName() {
      if (/Googlebot|Google-InspectionTool|GoogleOther|AdsBot|Storebot|Mediapartners/i.test(ua)) return 'google';
      if (/bingbot|BingPreview|msnbot/i.test(ua)) return 'bing';
      if (/Yeti|NaverBot/i.test(ua)) return 'naver';
      if (/Daumoa|kakaotalk-scrap/i.test(ua)) return 'daum';
      if (/GPTBot|ChatGPT-User|OAI-SearchBot|ClaudeBot|Claude-User|PerplexityBot|Amazonbot|Bytespider|CCBot/i.test(ua)) return 'ai';
      if (/HeadlessChrome|PhantomJS|Puppeteer|Playwright|Lighthouse|PageSpeed|PTST/i.test(ua) || navigator.webdriver === true) return 'headless';
      if (/bot[\/\s;)]|bot$|crawl|spider|slurp|scrap|facebookexternalhit|python-|curl\/|wget|axios|node-fetch|Go-http|okhttp/i.test(ua)) return 'other';
      return '';
    }
    var bn = botName();
    if (bn) { send({ t: 'bot', b: bn }); return; }

    function source() {
      var q = location.search || '', h = '';
      try { h = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
      if (/[?&](n_media|n_ad|n_query|NaPm)=/.test(q)) return { r: 'naverad' };
      if (/[?&](gclid|gad_source)=/.test(q)) return { r: 'googlead' };
      // AI 답변에서 누르고 온 방문: 앱에서는 이전 주소 없이 주소 꼬리표만 붙어 옴(2026-12-24 — 전에는 '직접'으로 셌음)
      if (/[?&](?:src|utm_source)=gptad(&|$)/i.test(q)) return { r: 'gptad' };   // 2026-12-30 ChatGPT 광고로 온 방문 — 광고 주소에 ?src=gptad (ChatGPT 가 꼬리표를 덧붙여도 이쪽이 먼저)
      if (/[?&]utm_source=chatgpt/i.test(q)) return { r: 'chatgpt' };
      if (/[?&]utm_source=(perplexity|gemini|copilot|claude|bing)/i.test(q)) return { r: 'ai' };
      // 우리가 직접 뿌린 링크 표시: ?src=이름 (또는 utm_source=이름) — 정해진 이름만 인정
      var m = /[?&](?:src|utm_source)=([a-z0-9_]{2,12})/i.exec(q), tag = m ? m[1].toLowerCase() : '';
      if (['leaflet', 'alim', 'care', 'kch', 'blog', 'cafe', 'sns', 'qr', 'kad'].indexOf(tag) >= 0) return { r: tag };
      if (/[?&]promo=/.test(q)) return { r: 'leaflet' };
      if (/(^|\.)jdisim\.co\.kr$/.test(h)) return { r: '' };
      if (/naver\./.test(h)) {
        if (/blog\./.test(h)) return { r: 'nblog' };
        if (/cafe\./.test(h)) return { r: 'ncafe' };
        if (/shopping\.|smartstore\.|brand\./.test(h)) return { r: 'nshop' };
        if (/search\./.test(h)) return { r: 'naver' };
        return { r: 'netc' };
      }
      if (/google\./.test(h)) return { r: 'google' };
      if (/daum\.net/.test(h)) return { r: 'daum' };
      if (/kakao/.test(h)) return { r: 'kakao' };
      if (/instagram/.test(h)) return { r: 'insta' };
      if (/facebook|fb\.com/.test(h)) return { r: 'fb' };
      if (/youtube|youtu\.be/.test(h)) return { r: 'youtube' };
      if (/chatgpt|openai/.test(h)) return { r: 'chatgpt' };
      if (/perplexity|claude\.ai|gemini\.google|copilot\.microsoft/.test(h)) return { r: 'ai' };
      if (/bing\./.test(h)) return { r: 'bing' };
      if (/(^|\.)(t\.co|twitter\.com|x\.com)$/.test(h)) return { r: 'x' };
      if (/tiktok/.test(h)) return { r: 'tiktok' };
      if (/threads\./.test(h)) return { r: 'threads' };
      if (h) return { r: 'other', h: h };
      if (/KAKAOTALK/i.test(ua)) return { r: 'kakao' };
      if (/NAVER\(inapp/i.test(ua)) return { r: 'netc' };
      if (/Instagram/i.test(ua)) return { r: 'insta' };
      if (/FBAN|FBAV/i.test(ua)) return { r: 'fb' };
      if (/DaumApps/i.test(ua)) return { r: 'daum' };
      return { r: 'direct' };
    }
    function landing() {
      if (pg === 'guide') { var g = /^\/guide\/([a-z0-9-]{2,24})/.exec(path); return g ? 'g:' + g[1].replace(/\.html$/, '') : 'guide'; }
      return pg;
    }

    // 1) PV + 이번 방문의 유입 경로(첫 화면에서만)
    var o = { t: 'pv', s: surf, p: pg }, sess = '';
    try { sess = sessionStorage.getItem('jd_v_src') || ''; } catch (e) {}
    if (!sess) {
      var sr = source();
      sess = sr.r || 'direct';
      if (sr.r) { o.r = sr.r; o.l = landing(); if (sr.h && /^[a-z0-9.-]{3,60}$/.test(sr.h)) o.h = sr.h; }
      try { sessionStorage.setItem('jd_v_src', sess); } catch (e) {}
      // 첫 유입 경로 7일 보관 — 다시 와서 결제해도 처음 들어온 길로 셈
      try {
        var ft = JSON.parse(localStorage.getItem('jd_v_ft') || 'null');
        if (sess !== 'direct' || !ft || Date.now() - ft.t > 7 * 86400000) localStorage.setItem('jd_v_ft', JSON.stringify({ s: sess, t: Date.now() }));
      } catch (e) {}
    }
    if (sess === '1') sess = 'direct';   // v1 때 열어 둔 탭
    send(o);
    try { if (localStorage.getItem('jd_v_day') !== today) { localStorage.setItem('jd_v_day', today); send({ t: 'uv', s: surf }); } } catch (e) {}

    function attr() {
      if (sess !== 'direct') return sess;
      try { var ft = JSON.parse(localStorage.getItem('jd_v_ft') || 'null'); if (ft && ft.s && Date.now() - ft.t < 7 * 86400000) return ft.s; } catch (e) {}
      return 'direct';
    }
    function once(key, body) {
      try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch (e) { return; }
      send(body);
    }

    // 2) 실제로 둘러본 방문
    function eng() { once('jd_v_eng', { t: 'eng', r: attr() }); off(); }
    function onScroll() { if ((window.scrollY || document.documentElement.scrollTop || 0) > 200) eng(); }
    function off() {
      try { window.removeEventListener('scroll', onScroll, true); document.removeEventListener('pointerdown', eng, true); document.removeEventListener('keydown', eng, true); } catch (e) {}
    }
    window.addEventListener('scroll', onScroll, true);
    document.addEventListener('pointerdown', eng, true);
    document.addEventListener('keydown', eng, true);
    setTimeout(function () { if (document.visibilityState === 'visible') eng(); }, 15000);

    // 3) 단계 — 화면이 보이는지만 1초마다 확인(구매 흐름 코드는 건드리지 않음)
    function shown(id) {
      var el = document.getElementById(id); if (!el) return false;
      if (el.classList.contains('active')) return true;
      var cs = window.getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().height > 0;
    }
    function act(id) { var el = document.getElementById(id); return !!(el && el.classList.contains('active')); }
    var done = {}, n = 0;
    var iv = setInterval(function () {
      try {
        if (++n > 3600) { clearInterval(iv); return; }
        var view = act('productModal') || (document.getElementById('view-product') && shown('view-product')) || (document.getElementById('view-detail') && shown('view-detail'));
        var co = act('checkoutModal') || (document.getElementById('view-checkout') && shown('view-checkout'));
        var rc = document.getElementById('checkoutStepReceipt');
        var paid = !!document.getElementById('ticketCeremony') || (act('checkoutModal') && rc && rc.style.display === 'block');
        if (view && !done.view) { done.view = 1; once('jd_v_ev_view', { t: 'ev', e: 'view', r: attr() }); }
        if (co && !done.co) { done.co = 1; once('jd_v_ev_co', { t: 'ev', e: 'co', r: attr() }); }
        if (paid && !done.paid) { done.paid = 1; once('jd_v_ev_paid', { t: 'ev', e: 'paid', r: attr() }); }
        var card = co && (window.selectedPayMethod === 'card' || window.__payMethod === 'card');   // 결제 화면에서 카드 결제를 고름
        if (card && !done.card) { done.card = 1; once('jd_v_ev_card', { t: 'ev', e: 'card', r: attr() }); }
      } catch (e) {}
    }, 1000);
  } catch (e) {}
})();
