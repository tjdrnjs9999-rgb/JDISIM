/* jd-search.js — 자사몰 나라 검색 공용 도구 (PC index.html+app.js · 모바일 mobile.html) 2026-12-09
   다국가 상품은 나라 이름 칸(country)에 나라 수십~백여 개가 쉼표로 나열돼 있다. '독일'만 쳐도
   그 원문이 추천 목록·검색창에 그대로 나오던 문제(사장님 12/9)를 한곳에서 정리한다.
   · match(country, category, carriers, q) → null | { s, hit, pack, n }
       s   작을수록 먼저: 0~2 그 나라 상품 · 5 묶음 이름 일치 · 10~ 그 나라가 들어 있는 다국가 상품 · 20 지역 · 30 통신사
       hit 다국가 상품 안에서 걸린 나라 이름(카드에 '독일 포함'으로 표시)
   · label(country) → 화면용 짧은 이름('유럽 39개국') · hint(m) → '독일 포함' | ''
   · suggest(q, limit) → 추천 목록용 [{ name, label, hint, price, pack }] (나라별 1줄, 가까운 순)
   원문(country)은 상품을 찾는 열쇠로만 쓰고 화면에는 label 만 보인다. */
window.jdSearch = (function () {
  // 손님이 치는 다른 이름·도시 → 상품 데이터의 나라 이름
  var ALIAS = {
    '싱가폴': ['싱가포르'], '터키': ['터키', '튀르키예'], '튀르키예': ['튀르키예', '터키'], '터어키': ['튀르키예', '터키'],
    'uae': ['아랍에미리트'], '두바이': ['아랍에미리트'], '아부다비': ['아랍에미리트'], '남아공': ['남아프리카공화국'],
    '하와이': ['미국'], '뉴욕': ['미국'], 'la': ['미국'], '도쿄': ['일본'], '오사카': ['일본'], '후쿠오카': ['일본'],
    '삿포로': ['일본'], '오키나와': ['일본'], '다낭': ['베트남'], '나트랑': ['베트남'], '푸꾸옥': ['베트남'], '하노이': ['베트남'],
    '호치민': ['베트남'], '방콕': ['태국'], '푸켓': ['태국'], '치앙마이': ['태국'], '파타야': ['태국'], '세부': ['필리핀'],
    '보라카이': ['필리핀'], '마닐라': ['필리핀'], '발리': ['인도네시아'], '자카르타': ['인도네시아'], '타이베이': ['대만'],
    '타이페이': ['대만'], '타이완': ['대만'], '코타키나발루': ['말레이시아'], '쿠알라룸푸르': ['말레이시아'],
    '상하이': ['중국'], '베이징': ['중국'], '칭다오': ['중국'], '파리': ['프랑스'], '런던': ['영국'], '로마': ['이탈리아'],
    '바르셀로나': ['스페인'], '마드리드': ['스페인'], '프라하': ['체코'], '시드니': ['호주'], '멜버른': ['호주'],
    '밴쿠버': ['캐나다'], '토론토': ['캐나다'], '이스탄불': ['튀르키예', '터키'], '울란바토르': ['몽골'],
    '씨엠립': ['캄보디아'], '비엔티안': ['라오스'], '서울': ['한국'], '제주': ['한국'], '대한민국': ['한국'], '한국': ['대한민국'], '코리아': ['한국', '대한민국'],
    '독일연방': ['독일'], '스위스연방': ['스위스'], '홀란드': ['네덜란드'], '체코 공화국': ['체코']
  };
  var cache = {};
  function parse(country) {
    var raw = String(country || '').trim();
    if (cache[raw]) return cache[raw];
    // "125개 목적지: A, B" / "…우크라이나, 유럽 39개국: 터키, …" 처럼 목록 앞·가운데에 붙은 '○○개국:' 머리는 떼고 나라 이름만 남긴다
    var list = raw.split(/[,，、;；]/).map(function (x) { return x.replace(/^.*[:：]/, '').replace(/[（(].*$/, '').trim().toLowerCase(); }).filter(Boolean);
    var lab = raw;
    try { if (window.jdCountryLabel) lab = window.jdCountryLabel(raw); } catch (e) { /* 원문 유지 */ }
    return (cache[raw] = { low: raw.toLowerCase(), items: list, n: list.length, pack: list.length >= 4 || raw.length > 18, label: String(lab || raw) });
  }
  function terms(q) {
    var a = ALIAS[q];
    return a ? [q].concat(a) : [q];
  }
  function match(country, category, carriers, query) {
    var q = String(query || '').trim().toLowerCase();
    try { if (q && window.JDI18N && window.JDI18N.toKo) q = String(window.JDI18N.toKo(q)).toLowerCase(); } catch (e) { /* 번역 엔진 없으면 그대로 */ }
    if (!q) return { s: 0, hit: '', pack: false, n: 1 };
    var p = parse(country);
    var base = { hit: '', pack: p.pack, n: p.n };
    if (p.low === q) { base.s = 0; return base; }                                  // 원문 전체(지구본·인기 여행지에서 넘어온 값)
    var lab = p.label.toLowerCase();
    if (q.indexOf(',') >= 0) { if (p.low.indexOf(q) >= 0) { base.s = 1; return base; } return null; }
    var ts = terms(q), best = 9, hit = '';
    for (var i = 0; i < p.items.length; i++) {
      for (var j = 0; j < ts.length; j++) {
        var it = p.items[i], t = ts[j];
        var sc = it === t ? 0 : (it.indexOf(t) === 0 ? 1 : (it.indexOf(t) > 0 ? 2 : 9));
        if (sc < best) { best = sc; hit = it; }
      }
    }
    if (best < 9) {
      if (!p.pack) { base.s = best + (p.n > 1 ? 0.5 : 0); return base; }
      base.s = 10 + best + Math.min(p.n, 400) / 1000; base.hit = hit; return base;  // 나라 수가 적은 묶음 먼저
    }
    if (lab.indexOf(q) >= 0 || lab.replace(/[·\s]/g, '').indexOf(q.replace(/[·\s]/g, '')) >= 0) { base.s = 5 + Math.min(p.n, 400) / 1000; return base; }
    if (String(category || '').toLowerCase().indexOf(q) >= 0) { base.s = 20 + (p.pack ? 1 : 0); return base; }
    var cs = carriers || [];
    for (var k = 0; k < cs.length; k++) {
      if (String(cs[k] || '').toLowerCase().indexOf(q) >= 0) { base.s = 30; return base; }
    }
    return null;
  }
  function label(country) { return parse(country).label; }
  function hint(m) { return m && m.hit ? m.hit + ' 포함' : ''; }
  function suggest(query, limit) {
    var q = String(query || '').trim();
    if (!q) return [];
    var d = window.PRODUCTS_DATA || [], map = {}, out = [];
    d.forEach(function (g) {
      var name = g && g.country;
      if (!name) return;
      var cnt = (g.plans && g.plans.length) || g.plan_count || 0;
      if (!cnt) return;
      var price = Number(g.min_price) || 0;
      if (!price && g.plans && g.plans.length) g.plans.forEach(function (pl) { if (pl && pl.final_price && (!price || pl.final_price < price)) price = pl.final_price; });
      var e = map[name] || (map[name] = { name: name, cat: g.category || '', price: 0 });
      if (price && (!e.price || price < e.price)) e.price = price;
    });
    Object.keys(map).forEach(function (k) {
      var e = map[k], m = match(e.name, e.cat, null, q);
      if (!m || m.s >= 20) return;                                                 // 추천은 나라·묶음 이름으로 걸린 것만
      out.push({ name: e.name, label: label(e.name), hint: hint(m), price: e.price, pack: m.pack, s: m.s });
    });
    out.sort(function (a, b) { return a.s - b.s || a.price - b.price; });
    return out.slice(0, limit || 6);
  }
  return { match: match, label: label, hint: hint, suggest: suggest };
})();
