/* jd-i18n.js — 해외 방문자용 화면 번역 (2026-12-30)
   · 한국어 브라우저는 아무 일도 하지 않음(사전도 안 받음) — 해외에 나가 있는 한국 손님이 영어 화면을 보는 일을 막기 위해
     "접속 위치"가 아니라 "브라우저 언어"로 판단. 주소에 ?lang=en / ?lang=ko 를 붙이면 그 선택을 기억.
   · 사전 = i18n/<언어>.js (window.JD_I18N_DICT = { exact, rules, terms }) — 원문(한국어) 화면은 그대로 두고 글자만 바꿔 끼움.
   · 번역 못 한 문장은 한국어 그대로 둠. 빠진 문장 목록 = JDI18N.missing() */
(function () {
  'use strict';
  var SUPPORTED = { en: 1, ja: 1, zh: 1, tw: 1, vi: 1, th: 1, es: 1 };   // zh = 간체, tw = 번체
  // 접속 나라 → 언어 (2026-12-31 사장님 "각 나라 ip로 들어오면 그 나라 언어로"). 표에 없는 나라는 영어
  var GEO = { JP: 'ja', CN: 'zh', TW: 'tw', HK: 'tw', MO: 'tw', VN: 'vi', TH: 'th',
    ES: 'es', MX: 'es', AR: 'es', CO: 'es', CL: 'es', PE: 'es', EC: 'es', VE: 'es', GT: 'es', CU: 'es', BO: 'es', DO: 'es', HN: 'es', PY: 'es', SV: 'es', NI: 'es', CR: 'es', PA: 'es', UY: 'es', PR: 'es' };
  var HTMLLANG = { zh: 'zh-Hans', tw: 'zh-Hant' };
  var VER = '20261231b';
  var needGeo = false;
  function fromTag(tag) {   // 브라우저 언어 표기 → 우리 사전 이름
    tag = String(tag || '').toLowerCase();
    if (/^zh/.test(tag)) return /tw|hk|mo|hant/.test(tag) ? 'tw' : 'zh';
    var two = tag.slice(0, 2);
    return (two !== 'tw' && two !== 'zh' && SUPPORTED[two]) ? two : null;
  }
  function pick() {
    // 검색 로봇·미리보기 수집기는 영어 브라우저로 들어온다 — 한국어 원문 그대로 보여 검색 순위에 영향이 없게 한다
    try { if (/bot\b|bot\/|crawl|spider|slurp|yeti|daum|inspectiontool|mediapartners|facebookexternalhit|kakaotalk-scrap|lighthouse|headless|whatsapp|telegram|prerender/i.test(navigator.userAgent || '')) return 'ko'; } catch (e) {}
    var q = null, ls = null;
    try { q = (location.search.match(/[?&]lang=([a-zA-Z-]{2,7})/) || [])[1]; } catch (e) {}
    if (q) { q = q.toLowerCase(); q = (q === 'ko' || q === 'tw') ? q : (fromTag(q) || 'en'); try { localStorage.setItem('jd_lang', q); } catch (e) {} }
    try { ls = localStorage.getItem('jd_lang'); } catch (e) {}
    if (ls === 'ko') return 'ko';
    if (ls && SUPPORTED[ls]) return ls;
    // 1) 한국어 브라우저는 어디서 접속해도 한국어 (해외에 나가 있는 우리 손님)
    var langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'ko']);
    for (var i = 0; i < langs.length; i++) if (/^ko\b/i.test(String(langs[i]))) return 'ko';
    // 2) 브라우저 언어가 우리가 가진 언어(영어 제외)면 그 언어
    var first = fromTag(langs[0]);
    if (first && first !== 'en') return first;
    // 3) 영어·그 밖의 브라우저 → 접속 나라의 언어, 없으면 영어
    var cc = null;
    try { cc = localStorage.getItem('jd_geo'); } catch (e) {}
    if (cc) return GEO[cc] || 'en';
    needGeo = true;
    return 'en';
  }
  var lang = pick();
  window.JD_LANG = lang;
  if (lang === 'ko') { window.JDI18N = { lang: 'ko', t: function (s) { return s; }, missing: function () { return []; }, toKo: function (q) { return q; } }; return; }

  var HAN = /[가-힣]/, D = null, miss = {}, last = new WeakMap(), ready = false;
  var root = document.documentElement;
  root.lang = HTMLLANG[lang] || lang; root.classList.add('jd-i18n-wait');
  var st = document.createElement('style');
  st.textContent = 'html.jd-i18n-wait body{visibility:hidden}#jdLangPill{position:fixed;right:10px;top:74px;z-index:2147483000;font:600 11px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:rgba(25,31,40,.72);color:#fff;border:0;border-radius:999px;padding:7px 10px;cursor:pointer}@media(min-width:900px){#jdLangPill{top:auto;bottom:18px;right:auto;left:18px;font-size:12px;padding:9px 13px}}';
  (document.head || root).appendChild(st);
  var unhide = function () { root.classList.remove('jd-i18n-wait'); };
  setTimeout(unhide, 3000);   // 사전이 늦어도 화면은 보이게

  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  function fill(tpl, nums) { var i = 0; return tpl.replace(/#(\d)?/g, function (m, d) { return d ? (nums[+d - 1] != null ? nums[+d - 1] : m) : (nums[i] != null ? nums[i++] : m); }); }
  function exact(k) {
    var E = D.exact;
    if (E[k] != null) return E[k];
    var nums = [], kk = k.replace(/\d[\d,]*(?:\.\d+)?/g, function (m) { nums.push(m); return '#'; });
    if (nums.length && E[kk] != null) return fill(E[kk], nums);
    return null;
  }
  function byRules(k, depth) {
    var R = D._rules;
    for (var i = 0; i < R.length; i++) {
      var m = R[i][0].exec(k);
      if (!m) continue;
      var bad = false, out = R[i][1].replace(/\$(t?)(\d)/g, function (x, t, n) {
        var g = m[+n] == null ? '' : m[+n];
        if (!t) return g;
        if (!HAN.test(g)) return g;
        var r = one(g, depth + 1); if (r == null) { bad = true; return g; } return r;
      });
      if (!bad && !HAN.test(out)) return out;
    }
    return null;
  }
  var SEP = /(\s*(?:,(?!\d)|[|\/·])\s*|\s+[—–-]\s+|\s*:\s+|\s*\(\s*|\s*\)\s*|\s*=\s*)/;
  function byParts(k, depth) {
    var parts = k.split(SEP); if (parts.length < 3) return null;
    var out = '';
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (i % 2 === 1 || !HAN.test(p)) { out += p; continue; }
      var r = exact(p); if (r == null) r = byRules(p, depth + 1); if (r == null) r = byTerms(p);
      if (r == null) return null;
      out += r;
    }
    return out;
  }
  function byTerms(k) {
    var T = D._terms, out = k;
    for (var i = 0; i < T.length && HAN.test(out); i++) if (out.indexOf(T[i][0]) >= 0) out = out.split(T[i][0]).join(T[i][1]);
    return HAN.test(out) ? null : out.replace(/\s{2,}/g, ' ').trim();
  }
  function one(k, depth) {
    depth = depth || 0; if (depth > 4) return null;
    var r = exact(k); if (r != null) return r;
    r = byRules(k, depth); if (r != null) return r;
    r = byParts(k, depth); if (r != null) return r;
    return byTerms(k);
  }
  function t(s) {
    if (s == null || !D) return s;
    s = String(s); if (!HAN.test(s)) return s;
    if (s.indexOf('\n') >= 0 && norm(s).length > 0) {
      var whole = one(norm(s)); if (whole != null) return whole;
      return s.split('\n').map(function (l) { return HAN.test(l) ? t(l) : l; }).join('\n');
    }
    var k = norm(s), r = one(k);
    if (r == null) { miss[k] = 1; return s; }
    return (s.match(/^\s*/) || [''])[0] + r + (s.match(/\s*$/) || [''])[0];
  }

  // 영어로 친 나라 이름 → 한글 (검색용). 'jap' 처럼 앞 글자만 쳐도 가장 짧은 이름으로 맞춘다
  var REV = null;
  function toKo(q) {
    q = String(q || '').trim(); if (!q || HAN.test(q) || !D) return q;
    var low = q.toLowerCase();
    if (!REV) { REV = {}; var al = D.aliases || {}, k; for (k in al) REV[k.toLowerCase()] = al[k]; var T = D.terms || {}; for (k in T) { var e = String(T[k]).toLowerCase(); if (!REV[e]) REV[e] = k; } }
    if (REV[low]) return REV[low];
    if (low.length < 3) return q;
    var best = null, e2;
    for (e2 in REV) { if (e2.indexOf(low) === 0 && (!best || e2.length < best.length)) best = e2; }
    return best ? REV[best] : q;
  }

  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CODE: 1 };
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  function skipEl(el) { return !el || SKIP[el.nodeName] || (el.closest && el.closest('[data-noi18n],.notranslate,[contenteditable="true"]')); }
  function doText(n) {
    var v = n.nodeValue; if (!v || !HAN.test(v) || last.get(n) === v) return;
    if (skipEl(n.parentNode)) return;
    var o = t(v);
    if (o !== v) {
      // 한국어는 굵은 글씨·링크 앞뒤에 띄어쓰기가 없어도 되지만 영어는 붙어 버린다 → 옆이 글자면 한 칸 띄운다
      var ps = n.previousSibling, ns = n.nextSibling, WORD = /[A-Za-z0-9\uAC00-\uD7A3]/;
      if (ps && ps.nodeType === 1 && /^[A-Za-z0-9(\[“"'₩]/.test(o) && /[A-Za-z0-9\uAC00-\uD7A3.,:;)%”"'!?]$/.test(ps.textContent || '')) o = ' ' + o;
      if (ns && ns.nodeType === 1 && /[A-Za-z0-9.,:;)%”"'!?—–-]$/.test(o) && WORD.test(String(ns.textContent || '').trim().charAt(0))) o = o + ' ';
      last.set(n, o); n.nodeValue = o;
    }
  }
  function doEl(el) {
    if (el.nodeType !== 1 || skipEl(el)) return;
    for (var i = 0; i < ATTRS.length; i++) { var a = el.getAttribute && el.getAttribute(ATTRS[i]); if (a && HAN.test(a)) { var o = t(a); if (o !== a) el.setAttribute(ATTRS[i], o); } }
    if (el.nodeName === 'INPUT' && /^(button|submit)$/i.test(el.type || '') && HAN.test(el.value || '')) el.value = t(el.value);
  }
  function walk(node) {
    if (!node) return;
    if (node.nodeType === 3) { doText(node); return; }
    if (node.nodeType !== 1 || SKIP[node.nodeName]) return;
    doEl(node);
    var w = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doEl(n); }
  }
  var queue = [], scheduled = false;
  function flush() { scheduled = false; var q = queue; queue = []; for (var i = 0; i < q.length; i++) { try { if (q[i].isConnected !== false) walk(q[i]); } catch (e) {} } if (HAN.test(document.title)) document.title = t(document.title); }
  function push(n) { queue.push(n); if (!scheduled) { scheduled = true; (window.requestAnimationFrame || setTimeout)(flush, 16); } }

  function start() {
    D = window.JD_I18N_DICT || { exact: {}, rules: [], terms: {} };
    D.exact = D.exact || {};
    D._rules = (D.rules || []).map(function (r) { return [new RegExp(r[0]), r[1]]; });
    D._terms = Object.keys(D.terms || {}).sort(function (a, b) { return b.length - a.length; }).map(function (k) { return [k, D.terms[k]]; });
    ready = true;
    walk(document.body);
    if (HAN.test(document.title)) document.title = t(document.title);
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        if (m.type === 'characterData') push(m.target);
        else if (m.type === 'attributes') push(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) push(m.addedNodes[j]);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    ['alert', 'confirm', 'prompt'].forEach(function (fn) { var o = window[fn]; if (typeof o === 'function') window[fn] = function (m) { arguments[0] = t(m); return o.apply(window, arguments); }; });
    unhide(); pill();
  }
  function pill() {
    if (document.getElementById('jdLangPill')) return;
    var b = document.createElement('button'); b.id = 'jdLangPill'; b.type = 'button'; b.setAttribute('data-noi18n', '1');
    b.textContent = '한국어';
    b.onclick = function () { try { localStorage.setItem('jd_lang', 'ko'); } catch (e) {} location.href = location.pathname + location.search.replace(/([?&])lang=[^&]*&?/, '$1').replace(/[?&]$/, '') + location.hash; };
    document.body.appendChild(b);
  }
  var BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/jd-i18n\.js.*$/, '') : '/';   // 나중에(접속 나라 확인 뒤) 불러도 주소를 알 수 있게 지금 잡아 둠
  function load() {
    var base = BASE;
    var s = document.createElement('script'); s.src = base + 'i18n/' + lang + '.js?v=' + VER; s.async = true;
    var go = function () { if (ready) return; if (document.body) start(); else document.addEventListener('DOMContentLoaded', start); };
    s.onload = function () { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go(); };
    s.onerror = unhide;
    (document.head || root).appendChild(s);
  }
  window.JDI18N = { lang: lang, t: t, apply: function (n) { if (ready) walk(n || document.body); }, missing: function () { return Object.keys(miss); }, toKo: toKo };
  // 접속 나라를 아직 모르면 한 번 물어보고(1.5초 안에 답이 없으면 영어로) 사전을 받는다. 답은 기억해 두어 다음부터는 묻지 않는다
  if (needGeo && window.fetch) {
    var gone = false, go2 = function (c) {
      if (gone) return; gone = true;
      if (c) { try { localStorage.setItem('jd_geo', c); } catch (e) {} if (GEO[c]) { lang = GEO[c]; window.JD_LANG = lang; window.JDI18N.lang = lang; root.lang = HTMLLANG[lang] || lang; } }
      load();
    };
    setTimeout(function () { go2(null); }, 1500);
    try { fetch('https://jdisim-proxy.vercel.app/api/jdios?fn=geo').then(function (r) { return r.json(); }).then(function (j) { go2(String((j && j.c) || '').toUpperCase().slice(0, 2) || null); }).catch(function () { go2(null); }); } catch (e) { go2(null); }
  } else load();
})();
