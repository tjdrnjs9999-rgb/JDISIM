/* 방문 집계 v1 (2026-12-23) — 익명 카운터만 전송(개인정보·식별자 0)
   · PV: 페이지 로드마다 1회 / UV: 브라우저당 하루 1회(KST)
   · 유입 경로(r): 이번 방문의 첫 화면에서만 1회 — 정해진 이름(네이버·구글·카카오 등)으로만 보냄, 주소·검색어는 보내지 않음
   · 화면 종류(p): home / guide / usim / etc
   · 실패해도 조용히 무시 */
(function () {
  'use strict';
  try {
    var VAPI = 'https://jdisim-proxy.vercel.app/api/jdios?fn=visit';
    var path = location.pathname || '/';
    var surf = (/mobile/.test(path) || (window.innerWidth || 1000) < 768) ? 'mo' : 'pc';
    var pg = /^\/guide(\/|$)/.test(path) ? 'guide' : /usim/.test(path) ? 'usim' : (path === '/' || /^\/(index|mobile)(\.html)?$/.test(path)) ? 'home' : 'etc';
    var today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
    function source() {
      var q = location.search || '', ua = navigator.userAgent || '', h = '';
      try { h = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
      if (/[?&](n_media|n_ad|n_query|NaPm)=/.test(q)) return 'naverad';
      if (/[?&](gclid|gad_source)=/.test(q)) return 'googlead';
      // 우리가 직접 뿌린 링크 표시: ?src=이름 (또는 utm_source=이름) — 정해진 이름만 인정
      var m = /[?&](?:src|utm_source)=([a-z0-9_]{2,12})/i.exec(q), tag = m ? m[1].toLowerCase() : '';
      if (['leaflet', 'alim', 'care', 'kch', 'blog', 'cafe', 'sns', 'qr'].indexOf(tag) >= 0) return tag;
      if (/[?&]promo=/.test(q)) return 'leaflet';
      if (/(^|\.)jdisim\.co\.kr$/.test(h)) return '';
      if (/naver\./.test(h)) return 'naver';
      if (/google\./.test(h)) return 'google';
      if (/daum\.net/.test(h)) return 'daum';
      if (/kakao/.test(h)) return 'kakao';
      if (/instagram/.test(h)) return 'insta';
      if (/facebook|fb\.com/.test(h)) return 'fb';
      if (/youtube|youtu\.be/.test(h)) return 'youtube';
      if (/chatgpt|openai/.test(h)) return 'chatgpt';
      if (/bing\./.test(h)) return 'bing';
      if (h) return 'other';
      if (/KAKAOTALK/i.test(ua)) return 'kakao';
      if (/NAVER\(inapp/i.test(ua)) return 'naver';
      return 'direct';
    }
    function send(o) {
      try { fetch(VAPI, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o), keepalive: true }).catch(function () {}); } catch (e) {}
    }
    var o = { t: 'pv', s: surf, p: pg };
    try { if (!sessionStorage.getItem('jd_v_src')) { sessionStorage.setItem('jd_v_src', '1'); var r = source(); if (r) o.r = r; } } catch (e) {}
    send(o);
    if (localStorage.getItem('jd_v_day') !== today) { localStorage.setItem('jd_v_day', today); send({ t: 'uv', s: surf }); }
  } catch (e) {}
})();
