// app.js - eSIM 스토어 핵심 프론트엔드 로직

// ================= [설정] 포트원 결제 연동 설정 =================
// 보안을 위해 프로젝트 루트 폴더의 .env 파일에 키를 작성하여 관리할 수 있습니다.
// .env 파일이 없거나 로드에 실패할 시 아래 기본 가상 테스트 코드가 적용됩니다.
let PORTONE_MERCHANT_ID = "imp19278797";
    let PORTONE_STORE_ID = "";
    let PORTONE_CHANNEL_KEY = "";
    let PORTONE_CARD_CHANNEL_KEY = ""; // 카드 실채널 계약 전까지 빈값 — 빈값이면 카드 버튼 숨김
    let PORTONE_CARD_TEST = false;     // 2026-12-30 카드 채널이 포트원 테스트 채널(카드사 심사용)이면 true — 결제창만 열리고 주문은 만들지 않음
let PORTONE_PG_PROVIDER = "kakaopay.TC0ONETIME";
// 신용·체크카드 일반결제 PG (현재 KG이니시스 테스트 채널 - 실계약 후 실채널 코드로 교체)
let CARD_PG_PROVIDER = "html5_inicis.INIpayTest";
// 네이버 스마트스토어 대체 구매 링크 (URL 입력 시 구매 버튼 자동 노출, PG 오픈 전 임시 판매 경로)
let SMARTSTORE_URL = "https://smartstore.naver.com/butt_on";
// =============================================================

// ── 국가 표기 요약 (2026-08-02 사장님: "125개 목적지: 알바니아, …" 나열 대신 카테고리로) ──
//   3개국 이하는 그대로 나열(일본 / 홍콩·마카오), 4개국 이상은 대륙으로 묶어 "유럽 33개국"·"아시아 4개국".
//   대륙이 섞이면 "글로벌 N개국". 원문은 검색·상세에서 계속 쓰이므로 표시 전용 함수로만 쓴다.
window.jdCountryLabel = (function () {
  var CONT = {
    아시아: ['일본', '한국', '중국', '대만', '홍콩', '마카오', '베트남', '태국', '싱가포르', '말레이시아',
      '인도네시아', '필리핀', '캄보디아', '라오스', '미얀마', '몽골', '인도', '스리랑카', '방글라데시',
      '네팔', '파키스탄', '브루나이', '카자흐스탄', '우즈베키스탄', '키르기스스탄', '조지아', '아르메니아',
      '아제르바이잔', '마카오', '중국 본토', '몰디브'],
    유럽: ['영국', '프랑스', '독일', '이탈리아', '스페인', '포르투갈', '네덜란드', '벨기에', '스위스',
      '오스트리아', '체코', '폴란드', '헝가리', '그리스', '스웨덴', '노르웨이', '덴마크', '핀란드',
      '아일랜드', '아이슬란드', '크로아티아', '슬로베니아', '슬로바키아', '루마니아', '불가리아', '세르비아',
      '알바니아', '에스토니아', '라트비아', '리투아니아', '룩셈부르크', '몰타', '키프로스', '모나코',
      '리히텐슈타인', '산마리노', '바티칸', '안도라', '지브롤터', '몬테네그로', '우크라이나', '몰도바',
      '러시아', '벨라루스', '터키', '튀르키예', '체코 공화국'],
    북미: ['미국', '캐나다', '멕시코', '괌', '사이판', '사이판·괌', '푸에르토리코'],
    남미: ['브라질', '아르헨티나', '칠레', '페루', '콜롬비아', '에콰도르', '우루과이', '파라과이',
      '볼리비아', '베네수엘라', '프랑스령 기아나', '코스타리카', '파나마', '엘살바도르', '과테말라',
      '온두라스', '니카라과', '도미니카'],
    오세아니아: ['호주', '뉴질랜드', '피지', '괌', '사이판'],
    중동: ['아랍에미리트', 'UAE', '사우디아라비아', '카타르', '쿠웨이트', '바레인', '오만', '이스라엘',
      '요르단', '이집트'],
    아프리카: ['남아프리카공화국', '남아공', '모로코', '튀니지', '알제리', '케냐', '나이지리아', '가나',
      '탄자니아', '이집트', '레위니옹', '모리셔스']
  };
  function contOf(name) {
    var n = String(name || '').trim();
    for (var k in CONT) if (CONT[k].indexOf(n) >= 0) return k;
    return null;
  }
  return function (raw) {
    var s = String(raw || '').trim();
    if (!s) return s;
    // "125개 목적지: A, B, C" / "유럽 39개국: A, B" / "12개국: A, B" → 접두 숫자 + 목록 분리
    var m = s.match(/^(.*?)(\d+)\s*개\s*(?:목적지|국)\s*[:：]?\s*(.*)$/);
    var listPart = m ? m[3] : s;
    var declared = m ? parseInt(m[2], 10) : 0;
    var prefix = m ? String(m[1] || '').trim() : '';
    var items = listPart.split(/[,，、]/).map(function (x) { return x.trim(); }).filter(Boolean);
    var n = declared || items.length;
    // 짧은 표기는 손대지 않는다 (일본 / 홍콩,마카오 / 미국,캐나다,멕시코)
    if (n <= 3 && s.length <= 18) return s.replace(/,\s*/g, '·');
    if (!items.length) return s;
    var seen = {}, order = [];
    items.forEach(function (it) {
      var c = contOf(it.replace(/[（(].*$/, '').trim());
      if (c && !seen[c]) { seen[c] = 1; order.push(c); }
    });
    // 접두어가 짧은 순수 카테고리일 때만 인정 (2026-08-11: "…우크라이나, 유럽 39개국: 터키…"처럼
    // 문자열 중간의 개국 표기에 앞 나열 전체가 접두어로 오인돼 원문이 그대로 노출되던 버그)
    if (prefix && prefix.length <= 12 && /유럽|아시아|글로벌|북미|남미|중동|아프리카/.test(prefix)) {
      return prefix.replace(/\s+/g, ' ') + ' ' + n + '개국';
    }
    // 북미+남미만이면 '미주'로 통합 (미국·캐나다·멕시코·중미 묶음이 흔함)
    if (order.length === 2 && order.indexOf('북미') >= 0 && order.indexOf('남미') >= 0) {
      return '미주 ' + n + '개국';
    }
    if (order.length === 1) return order[0] + ' ' + n + '개국';
    if (order.length === 2) return order[0] + '·' + order[1] + ' ' + n + '개국';
    if (order.length >= 3) return '글로벌 ' + n + '개국';
    return n + '개국';
  };
})();

document.addEventListener('DOMContentLoaded', async () => {
  // 1. 상태 변수 정의
  let productsData = [];
  let currentCategory = 'ALL';
  let searchQuery = '';
  let cartCount = 0;
  let cart = []; // 장바구니 상태 배열
  let checkoutItems = []; // 결제 예정 품목들
  
  // 모달 제어용 상태
  let activeProduct = null;
  let activeCarrier = null;
  let activeDataLimit = null;
  let activeDuration = null;
  let activeQuantity = 1;
  let activePlan = null;

  // 장바구니 드로어 관련 DOM
  const cartDrawerOverlay = document.getElementById('cartDrawerOverlay');
  const cartDrawerCloseBtn = document.getElementById('cartDrawerCloseBtn');
  const cartDrawerBody = document.getElementById('cartDrawerBody');
  const cartSummaryQty = document.getElementById('cartSummaryQty');
  const cartSummaryTotalPrice = document.getElementById('cartSummaryTotalPrice');
  const cartCheckoutBtn = document.getElementById('cartCheckoutBtn');
  const checkoutItemsList = document.getElementById('checkoutItemsList');
  const receiptItemsContainer = document.getElementById('receiptItemsContainer');

  function updateCartBadge() {
    const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount = totalQty;
    cartCountBadge.textContent = totalQty;
  }

  function saveCart() {
    localStorage.setItem('esim_cart', JSON.stringify(cart));
    updateCartBadge();
  }

  function loadCart() {
    try {
      const saved = localStorage.getItem('esim_cart');
      if (saved) {
        cart = JSON.parse(saved);
      } else {
        cart = [];
      }
      updateCartBadge();
    } catch (e) {
      console.error("Failed to load cart", e);
      cart = [];
    }
  }

  function openCartDrawer() {
    renderCartDrawer();
    cartDrawerOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeCartDrawer() {
    cartDrawerOverlay.classList.remove('active');
    if (!productModal.classList.contains('active') && !checkoutModal.classList.contains('active')) {
      document.body.style.overflow = '';
    }
  }

  function renderCartDrawer() {
    cartDrawerBody.innerHTML = '';
    
    if (cart.length === 0) {
      cartDrawerBody.innerHTML = `
        <div class="cart-empty-state">
          <div class="cart-empty-icon"><img src="images/fox-hello.webp" alt="" style="width:72px;" onerror="this.parentNode.textContent=''"></div>
          <div class="cart-empty-text">장바구니가 비어 있어요.<br>원하는 요금제를 담아 보세요.</div>
        </div>
      `;
      cartSummaryQty.textContent = '0개';
      cartSummaryTotalPrice.textContent = '0원';
      cartCheckoutBtn.textContent = '결제하기';
      cartCheckoutBtn.disabled = true;
      cartCheckoutBtn.style.opacity = '0.5';
      cartCheckoutBtn.style.cursor = 'not-allowed';
      return;
    }
    
    cartCheckoutBtn.disabled = false;
    cartCheckoutBtn.style.opacity = '1';
    cartCheckoutBtn.style.cursor = 'pointer';
    
    let totalQuantity = 0;
    let totalCartPrice = 0;
    
    cart.forEach((item, index) => {
      const basePrice = item.plan.final_price;
      let itemPrice = Math.round(basePrice + (item.quantity - 1) * basePrice * 0.9);
      if (item.addon) {
        itemPrice += 1900;
      }
      
      totalQuantity += item.quantity;
      totalCartPrice += itemPrice;
      
      const card = document.createElement('div');
      card.className = 'cart-item-card';
      card.innerHTML = `
        <div class="cart-item-info">
          <div>
            <div class="cart-item-title">
              ${window.jdCountryLabel(item.product.country)} eSIM
              <span class="cart-item-carrier">${item.product.carrier}</span>
            </div>
            <div class="cart-item-desc">
              ${item.plan.data_limit} / ${item.plan.duration}일 (${item.plan.service_type})
            </div>
          </div>
          <button class="cart-item-delete" data-index="${index}" aria-label="삭제">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
          </button>
        </div>
        
        <div class="cart-item-controls">
          <div class="cart-item-qty">
            <button class="cart-qty-btn minus" data-index="${index}">-</button>
            <span style="font-weight: 700; color: var(--text-main); min-width: 14px; text-align: center;">${item.quantity}</span>
            <button class="cart-qty-btn plus" data-index="${index}">+</button>
          </div>
          <div class="cart-item-price">${itemPrice.toLocaleString()}원</div>
        </div>
      `;
      
      card.querySelector('.cart-item-delete').addEventListener('click', () => {
        cart.splice(index, 1);
        saveCart();
        renderCartDrawer();
      });
      
      
      card.querySelector('.cart-qty-btn.minus').addEventListener('click', () => {
        if (cart[index].quantity > 1) {
          cart[index].quantity -= 1;
          saveCart();
          renderCartDrawer();
        }
      });
      
      card.querySelector('.cart-qty-btn.plus').addEventListener('click', () => {
        if (cart[index].quantity < 10) {
          cart[index].quantity += 1;
          saveCart();
          renderCartDrawer();
        }
      });
      
      cartDrawerBody.appendChild(card);
    });
    
    cartSummaryQty.textContent = `${totalQuantity}개`;
    cartSummaryTotalPrice.textContent = `${totalCartPrice.toLocaleString()}원`;
    cartCheckoutBtn.textContent = `${totalCartPrice.toLocaleString()}원 결제하기`;
  }

  // 2. DOM 요소 캐싱
  const viewHome = document.getElementById('view-home');
  const viewStore = document.getElementById('view-store');
  const viewOrders = document.getElementById('view-orders');
  const viewTerms = document.getElementById('view-terms');
  const viewPrivacy = document.getElementById('view-privacy');
  const viewRefunds = document.getElementById('view-refunds');
  const viewPartnership = document.getElementById('view-partnership');
  const navDesktop = document.getElementById('navDesktop');
  
  const productGrid = document.getElementById('productGrid');
  const featuredGrid = document.getElementById('featuredGrid');
  const tabsContainer = document.getElementById('tabsContainer');
  
  // 검색 요소
  const homeSearchInput = document.getElementById('homeSearchInput');
  const homeSearchBtn = document.getElementById('homeSearchBtn');
  const storeSearchInput = document.getElementById('storeSearchInput');
  const storeSearchBtn = document.getElementById('storeSearchBtn');
  
  const productCountNum = document.getElementById('productCountNum');
  const cartCountBadge = document.getElementById('cartCount');
  
  // 모달 관련 DOM
  const productModal = document.getElementById('productModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalContent = document.getElementById('modalContent');
  
  // 결제 관련 DOM
  const checkoutModal = document.getElementById('checkoutModal');
  const checkoutStepInput = document.getElementById('checkoutStepInput');
  const checkoutStepReceipt = document.getElementById('checkoutStepReceipt');
  const checkoutNameInput = document.getElementById('checkoutName');
  const checkoutEmailInput = document.getElementById('checkoutEmail');
  const checkoutPhoneInput = document.getElementById('checkoutPhone');
  const paySubmitBtn = document.getElementById('paySubmitBtn');
  const checkoutBackBtn = document.getElementById('checkoutBackBtn');
  const receiptCloseBtn = document.getElementById('receiptCloseBtn');
  
  // 영수증 데이터 DOM
  const receiptCountry = document.getElementById('receiptCountry');
  const receiptPlan = document.getElementById('receiptPlan');
  const receiptEmail = document.getElementById('receiptEmail');
  const receiptOrderNum = document.getElementById('receiptOrderNum');
  const receiptPrice = document.getElementById('receiptPrice');
  
  // 부가상품 관련 DOM
  const checkoutAddon = document.getElementById('checkoutAddon');
  const checkoutAddonLabel = document.getElementById('checkoutAddonLabel');
  const receiptAddonRow = document.getElementById('receiptAddonRow');
  const receiptAddonName = document.getElementById('receiptAddonName');
  
  // 개통 희망일 관련 DOM
  const checkoutActivationDateGroup = document.getElementById('checkoutActivationDateGroup');
  const checkoutActivationDate = document.getElementById('checkoutActivationDate');
  const receiptActivationDateRow = document.getElementById('receiptActivationDateRow');
  const receiptActivationDateVal = document.getElementById('receiptActivationDateVal');
  
  // 수량 및 요약 관련 DOM
  const checkoutSelectedPlanName = document.getElementById('checkoutSelectedPlanName');
  const checkoutSelectedQty = document.getElementById('checkoutSelectedQty');
  const receiptQty = document.getElementById('receiptQty');

  // 주의사항 관련 DOM
  const precautionModal = document.getElementById('precautionModal');
  const precautionAgreeCheck = document.getElementById('precautionAgreeCheck');
  const precautionCancelBtn = document.getElementById('precautionCancelBtn');
  const precautionConfirmBtn = document.getElementById('precautionConfirmBtn');
  const softbankPrecaution = document.getElementById('softbankPrecaution');

  // 3. 데이터 로드 및 초기화
  async function init() {
    // 프로젝트 루트의 .env 파일 동적 로드 및 파싱 시도
    try {
      // Vercel은 .env(닷파일)를 정적으로 서빙하지 않으므로 공개 설정은 pay.env로 (STORE_ID·채널키는 클라 노출 설계값만)
      const response = await fetch('pay.env');
      if (response.ok) {
        const text = await response.text();
        let __cardPreview = false;
        text.split('\n').forEach(line => {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('#')) return;
          const parts = trimmed.split('=');
          if (parts.length >= 2) {
            const key = parts[0].trim();
            const val = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
            if (key === 'PORTONE_MERCHANT_ID') PORTONE_MERCHANT_ID = val;
            if (key === 'PORTONE_PG_PROVIDER') PORTONE_PG_PROVIDER = val;
            if (key === 'PORTONE_STORE_ID') PORTONE_STORE_ID = val;
            if (key === 'PORTONE_CHANNEL_KEY') PORTONE_CHANNEL_KEY = val;
            if (key === 'PORTONE_CARD_CHANNEL_KEY') PORTONE_CARD_CHANNEL_KEY = val;
            if (key === 'PORTONE_CARD_TEST') PORTONE_CARD_TEST = (val === '1');
            if (key === 'PORTONE_CARD_PREVIEW') __cardPreview = (val === '1');
          }
        });
        // 2026-12-30 카드 미리보기 — pay.env 에 PORTONE_CARD_PREVIEW=1 이면 주소에 ?cardtest=1 을 붙여 들어온 창에서만 카드 버튼이 보임(일반 손님에겐 숨김)
          if (__cardPreview) { let ok = false; try { if (/[?&]cardtest=1/.test(location.search)) sessionStorage.setItem('jd_cardtest', '1'); ok = sessionStorage.getItem('jd_cardtest') === '1'; } catch (e) {} if (!ok) PORTONE_CARD_CHANNEL_KEY = ''; }
      }
    } catch (e) {
      console.warn("로컬 .env 파일을 로드하지 못했습니다. (CORS 또는 파일 없음) 기본 테스트 모드로 작동합니다.", e);
    }

    // 포트원 결제 모듈 초기화 (설정된 가맹점 식별코드 사용)
    if (window.IMP) {
      window.IMP.init(PORTONE_MERCHANT_ID);
    }

    if (window.PRODUCTS_DATA && Array.isArray(window.PRODUCTS_DATA)) {
      productsData = window.PRODUCTS_DATA;
    } else {
      console.error('products.js 데이터 로드 실패');
      productGrid.innerHTML = `<div class="no-results">데이터를 불러올 수 없습니다. products.js 파일의 데이터 정의를 확인하세요.</div>`;
      return;
    }
    
    // 네비게이션 뷰 전환 바인딩
    navDesktop.addEventListener('click', (e) => {
      const link = e.target.closest('.nav-link');
      if (!link) return;
      
      e.preventDefault();
      const target = link.getAttribute('data-target');
      
      if (target === 'home') {
        switchView('home');
        window.scrollTo(0, 0);
      } else if (target === 'store') {
        switchView('store');
        window.scrollTo(0, 0);
      } else if (target === 'orders') {
        switchView('orders');
        window.scrollTo(0, 0);
        document.getElementById('lookupEmail').value = '';
        document.getElementById('lookupPhone').value = '';
        document.getElementById('orderLookupResults').style.display = 'none';
      } else if (target === 'faq') {
        switchView('home');
        setTimeout(() => {
          document.getElementById('precautions-section').scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    });

    // 로고 클릭 시 홈 뷰 전환
    document.getElementById('logoLink').addEventListener('click', (e) => {
      e.preventDefault();
      switchView('home');
      window.scrollTo(0, 0);
    });

    // 홈 화면에서 전체보기 CTA 클릭 시 스토어로 전환
    document.getElementById('homeCtaBtn').addEventListener('click', () => {
      switchView('store');
      window.scrollTo(0, 0);
    });

    // 홈 검색 처리기 (홈 검색 영역이 존재하는 경우에만 연동)
    if (homeSearchBtn && homeSearchInput) {
      homeSearchBtn.addEventListener('click', () => handleHomeSearch());
      homeSearchInput.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') handleHomeSearch();
      });
    }

    // 스토어 검색 처리기
    storeSearchBtn.addEventListener('click', () => handleStoreSearch());
    storeSearchInput.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') handleStoreSearch();
    });
    
    // (2026-07-20) 지역 탭 가로 스크롤: PC 마우스 휠(세로)을 가로 이동으로 변환 — 잘린 탭 접근 보장
    tabsContainer.addEventListener('wheel', (e) => {
      if (tabsContainer.scrollWidth > tabsContainer.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        tabsContainer.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    }, { passive: false });

    // 카테고리 탭 이벤트 리스너 연동
    tabsContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.tab-btn');
      if (!btn) return;
      
      tabsContainer.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
      
      // 카테고리 변경 시 기존 검색 필터를 초기화하여 전체 상품을 편안하게 볼 수 있게 개선
      searchQuery = '';
      storeSearchInput.value = '';
      
      currentCategory = btn.getAttribute('data-category');
      renderGrid();
    });
    
    // 모달 닫기 리스너
    modalCloseBtn.addEventListener('click', closeModal);
    // 11/25 UI 감사: Esc 로 상품 모달이 닫히지 않음
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && productModal.classList.contains('active')) closeModal(); });
    productModal.addEventListener('click', (e) => {
      if (e.target === productModal) closeModal();
    });
    
    // 결제 닫기 및 네비게이션 리스너
    checkoutBackBtn.addEventListener('click', closeCheckout);

    // 약관 동의 블록: 체크 전 결제 버튼 잠금 + 자세히 보기 토글
    const consentBox = document.getElementById('consentBox');
    const consentCheck = document.getElementById('consentAgreeCheck');
    if (consentBox && consentCheck) {
      const syncPayBtn = () => {
        if (!paySubmitBtn) return;
        paySubmitBtn.disabled = !consentCheck.checked;
        paySubmitBtn.style.opacity = consentCheck.checked ? '1' : '0.5';
        paySubmitBtn.style.cursor = consentCheck.checked ? 'pointer' : 'not-allowed';
      };
      consentCheck.addEventListener('change', syncPayBtn);
      window.resetConsent = () => { consentCheck.checked = false; syncPayBtn(); };
      consentBox.addEventListener('click', (e) => {
        const btn = e.target.closest('.consent-detail-btn');
        if (!btn) return;
        const detail = document.getElementById('consent-detail-' + btn.getAttribute('data-detail'));
        if (detail) {
          detail.classList.toggle('open');
          btn.textContent = detail.classList.contains('open') ? '접기' : '자세히 보기';
        }
      });
    }
    paySubmitBtn.addEventListener('click', startPaymentProcess);
    receiptCloseBtn.addEventListener('click', completeCheckoutFlow);
    document.getElementById('orderLookupBtn').addEventListener('click', handleOrderLookup);


    // 주의사항 동의 체크박스 체인지 리스너 (모달이 돔에 존재하는 경우에만 활성화)
    if (typeof precautionAgreeCheck !== 'undefined' && precautionAgreeCheck) {
      precautionAgreeCheck.addEventListener('change', () => {
        const isChecked = precautionAgreeCheck.checked;
        if (precautionConfirmBtn) {
          precautionConfirmBtn.disabled = !isChecked;
          if (isChecked) {
            precautionConfirmBtn.style.opacity = '1';
            precautionConfirmBtn.style.cursor = 'pointer';
          } else {
            precautionConfirmBtn.style.opacity = '0.5';
            precautionConfirmBtn.style.cursor = 'not-allowed';
          }
        }
      });
    }

    // 주의사항 취소 버튼 리스너
    if (typeof precautionCancelBtn !== 'undefined' && precautionCancelBtn) {
      precautionCancelBtn.addEventListener('click', () => {
        closePrecautionModal();
      });
    }

    // 주의사항 동의하고 구매하기 버튼 리스너
    if (typeof precautionConfirmBtn !== 'undefined' && precautionConfirmBtn) {
      precautionConfirmBtn.addEventListener('click', () => {
        closePrecautionModal();
        openCheckoutFlow(checkoutItems);
      });
    }

    document.getElementById('headerCartBtn').addEventListener('click', (e) => {
      e.preventDefault();
      openCartDrawer();
    });

    document.getElementById('navDeviceCheckBtn').addEventListener('click', (e) => {
      e.preventDefault();
      openDeviceModal();
    });

    // Cart Drawer close button and overlay click
    document.getElementById('cartDrawerCloseBtn').addEventListener('click', closeCartDrawer);
    document.getElementById('cartDrawerOverlay').addEventListener('click', (e) => {
      if (e.target === document.getElementById('cartDrawerOverlay')) {
        closeCartDrawer();
      }
    });

    // Cart Checkout button listener
    document.getElementById('cartCheckoutBtn').addEventListener('click', () => {
      if (cart.length > 0) {
        openCheckoutFlow(cart); // Buy Flow v3: 확인+입력 단일 화면 직행 (중복 게이트 제거)
      }
    });

    // Load cart items from localStorage on startup
    loadCart();
    setupDeviceDiagnosticsListeners();
    setupSimulatorListeners();
    
    // 초기 렌더링
    renderFeatured();
    renderGrid();
    initReviewToggles();
  }

  // 4. 뷰 전환 제어 함수
  let suppressHistory = false;
  function switchView(viewId) {
    // 브라우저 히스토리 기록 (뒤로가기 지원)
    if (!suppressHistory && location.hash !== '#' + viewId) {
      history.pushState({ view: viewId }, '', '#' + viewId);
    }
    // 네비게이션 링크 스타일 업데이트
    navDesktop.querySelectorAll('.nav-link').forEach(link => {
      if (link.getAttribute('data-target') === viewId) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    // 풀페이지 스냅은 홈에서만 (다른 뷰에서 스크롤 락 방지)
    document.documentElement.classList.toggle('snap-on', viewId === 'home');
    // 뷰 전환 시 항상 맨 위에서 시작
    window.scrollTo(0, 0);

    // 모든 뷰 숨기기 (안전 가드 처리)
    const allViews = [viewHome, viewStore, viewOrders, viewTerms, viewPrivacy, viewRefunds, viewPartnership];
    allViews.forEach(v => {
      if (v) v.classList.remove('active');
    });

    // 선택한 뷰 활성화
    if (viewId === 'home') {
      if (viewHome) viewHome.classList.add('active');
      // 지구본에서 걸었던 검색은 홈 복귀 시 초기화 (뒤로가기 잔상 방지)
      if (window.__globeSearch) {
        window.__globeSearch = false;
        const si = document.getElementById('storeSearchInput');
        if (si) si.value = '';
        searchQuery = '';
      }
    } else if (viewId === 'store') {
      if (viewStore) {
        viewStore.classList.add('active');
        renderGrid();
      }
    } else if (viewId === 'orders') {
      if (viewOrders) viewOrders.classList.add('active');
    } else if (viewId === 'terms') {
      if (viewTerms) viewTerms.classList.add('active');
    } else if (viewId === 'privacy') {
      if (viewPrivacy) viewPrivacy.classList.add('active');
    } else if (viewId === 'refunds') {
      if (viewRefunds) viewRefunds.classList.add('active');
    } else if (viewId === 'partnership') {
      if (viewPartnership) viewPartnership.classList.add('active');
    }
    
    // 페이지 전환 시 부드럽게 맨 위로 스크롤 이동
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // 5. 홈 검색 -> 스토어 검색 연동
  function handleHomeSearch() {
    const val = homeSearchInput.value.trim();
    if (!val) return;
    
    searchQuery = val.toLowerCase();
    storeSearchInput.value = val; // 스토어 검색창에도 동기화
    
    // 전체 카테고리로 리셋
    currentCategory = 'ALL';
    tabsContainer.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
    tabsContainer.querySelector('[data-category="ALL"]').classList.add('active');
    
    switchView('store');
    if (viewStore) { viewStore.scrollIntoView({ behavior: 'smooth' }); }
  }

  // 6. 스토어 검색
  function handleStoreSearch() {
    searchQuery = storeSearchInput.value.trim().toLowerCase();
    renderGrid();
  }

  // 7. 홍콩 리셋 시간을 현지 국가 시간으로 계산하여 직접 반환하는 함수
  function convertResetTime(resetStr, country) {
    if (!resetStr) return 'N/A';
    
    // 홍콩 00:00 기준 변경 문구가 들어가 있는 경우 현지 시차 최종 시간만 리턴
    if (resetStr.includes('홍콩') && resetStr.includes('00:00')) {
      if (country.includes('일본') || country.includes('한국') || country.includes('대한민국')) {
        return '매일 현지 시간 01:00';
      } else if (country.includes('베트남') || country.includes('태국') || country.includes('라오스') || country.includes('캄보디아')) {
        return '매일 현지 시간 23:00 (전날)';
      } else if (country.includes('중국') || country.includes('대만') || country.includes('필리핀') || country.includes('싱가포르') || country.includes('말레이시아') || country.includes('홍콩') || country.includes('마카오')) {
        return '매일 현지 시간 00:00';
      } else if (country.includes('몰디브')) {
        return '매일 현지 시간 21:00 (전날)';
      } else if (country.includes('괌') || country.includes('사이판') || country.includes('호주')) {
        return '매일 현지 시간 02:00';
      } else if (country.includes('뉴질랜드')) {
        return '매일 현지 시간 04:00';
      } else if (country.includes('유럽')) {
        return '매일 현지 시간 17:00 (전날)';
      } else if (country.includes('미국')) {
        return '매일 현지 시간 11:00 (동부) / 08:00 (서부) (전날)';
      } else {
        return '매일 현지 시간 00:00 (시차 반영)';
      }
    }
    
    // 타 국가 기준 00:00인 경우도 현지 시간 기준으로 깔끔하게 정돈
    if (resetStr.includes('00:00') && resetStr.includes('변경')) {
      return '매일 현지 시간 00:00';
    }
    
    return resetStr;
  }

  // 8. 카드 배경 그라데이션 가져오기
  function getCardBackground(category, country) {
    const gradients = {
      '일본': 'linear-gradient(135deg, #e74c3c 0%, #c0392b 100%)',
      '베트남': 'linear-gradient(135deg, #f1c40f 0%, #e67e22 100%)',
      '중국': 'linear-gradient(135deg, #d35400 0%, #c0392b 100%)',
      '대만': 'linear-gradient(135deg, #16a085 0%, #27ae60 100%)',
      '태국': 'linear-gradient(135deg, #8e44ad 0%, #2c3e50 100%)',
      '싱가포르': 'linear-gradient(135deg, #3498db 0%, #2980b9 100%)',
      '미국': 'linear-gradient(135deg, #2c3e50 0%, #3498db 100%)',
      '유럽': 'linear-gradient(135deg, #1e272c 0%, #34495e 100%)',
      '호주': 'linear-gradient(135deg, #1abc9c 0%, #16a085 100%)'
    };

    for (const key in gradients) {
      if (country.includes(key)) return gradients[key];
    }
    
    switch (category) {
      case '아시아':
        return 'linear-gradient(135deg, #ff4e50 0%, #f9d423 100%)';
      case '유럽':
        return 'linear-gradient(135deg, #1f4068 0%, #162447 100%)';
      case '북미괌사이판':
        return 'linear-gradient(135deg, #4b6cb7 0%, #182848 100%)';
      case '호주뉴질랜드':
        return 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)';
      case '중동':
        return 'linear-gradient(135deg, #e65c00 0%, #f9d423 100%)';
      case '아프리카':
        return 'linear-gradient(135deg, #833ab4 0%, #fd1d1d 50%, #fcb045 100%)';
      case '남미':
        return 'linear-gradient(135deg, #0575e6 0%, #00f260 100%)';
      default:
        return 'linear-gradient(135deg, #3a6073 0%, #3a7bd5 100%)';
    }
  }

  // 8.05 나라별 이미지 URL 매핑 함수
  // 🦊 로미 eSIM 썸네일 (2026-11-25 사장님 "esim 페이지도 usim처럼 귀엽게") — scoreix esimg/aum_<키>.jpg, mobile.html foxThumb 과 같은 표
  const JD_FOX_KEYS = [['중국 홍콩', 'cnhkmo'], ['홍콩', 'hkmo'], ['마카오', 'hkmo'], ['괌', 'gusp'], ['사이판', 'gusp'], ['호주 뉴질랜드', 'aunz'], ['한국 일본', 'krjp'],
    ['북미', 'nam'], ['남미', 'sam'], ['유럽', 'eu'], ['일본', 'jp'], ['베트남', 'vn'], ['태국', 'th'], ['대만', 'tw'], ['중국', 'cn'], ['미국', 'us'], ['하와이', 'us'],
    ['캐나다', 'ca'], ['멕시코', 'mx'], ['필리핀', 'ph'], ['싱가포르', 'sg'], ['말레이시아', 'my'], ['인도네시아', 'id'], ['발리', 'id'], ['캄보디아', 'kh'], ['라오스', 'la'],
    ['몽골', 'mn'], ['인도', 'in'], ['스리랑카', 'lk'], ['네팔', 'np'], ['몰디브', 'mv'], ['호주', 'au'], ['뉴질랜드', 'nz'], ['튀르키예', 'tr'], ['터키', 'tr'], ['러시아', 'ru'],
    ['사우디', 'sa'], ['오만', 'om'], ['아랍에미리트', 'ae'], ['두바이', 'ae'], ['UAE', 'ae'], ['모로코', 'ma'], ['영국', 'gb'], ['프랑스', 'fr'], ['스페인', 'es'],
    ['이탈리아', 'it'], ['스위스', 'ch'], ['체코', 'cz'], ['그리스', 'gr'], ['포르투갈', 'pt'], ['한국', 'kr']];
  // 11/25 UI 감사: '5G/4G/4G' 중복·'모름' 내부값 노출 → 세대 토큰 단위로 합치고 미상은 숨김
  window.jdSpeedLabel = function (speeds) {
    const toks = [];
    // 11/28 점검: 구분자로 쪼개면 '4G·5G/4G (국가별 상이)' 의 괄호 문구까지 토큰이 돼 '5G/4G/(국가별/상이)' 로 깨짐(23개 카드) → 세대 표기만 뽑는다
    Array.from(speeds || []).forEach(function (v) { (String(v || '').toUpperCase().match(/5G|4G|LTE|3G/g) || []).forEach(function (t) { if (toks.indexOf(t) < 0) toks.push(t); }); });
    const order = ['5G', '4G', 'LTE', '3G'];
    toks.sort(function (a, b) { return (order.indexOf(a) < 0 ? 9 : order.indexOf(a)) - (order.indexOf(b) < 0 ? 9 : order.indexOf(b)); });
    return toks.length ? toks.join('/') : '고속 데이터';
  };
  // 11/25: 정본은 jd-fox.js(지역 판정·?v= 캐시 무효화). 미로드 시에만 아래 단순표로 대체
  if (typeof window.jdFoxThumb !== 'function') window.jdFoxThumb = function (country) {
    const c = String(country || '');
    for (const kv of JD_FOX_KEYS) if (c.startsWith(kv[0])) return 'https://scoreix.co.kr/esimg/aum_' + kv[1] + '.jpg?v=20261125';
    return '';
  };
  function getCountryImageUrl(country) {
    const nameMap = {
      '일본': 'images/japan.jpg',
      '베트남': 'images/vietnam.jpg',
      '태국': 'images/thailand.jpg',
      '대만': 'images/taiwan.jpg',
      '미국': 'images/usa.jpg',
      '북미': 'images/usa.jpg',
      '유럽': 'images/europe.jpg',
      '스페인': 'images/europe.jpg',
      '프랑스': 'images/europe.jpg',
      '보다폰': 'images/europe.jpg',
      '오렌지': 'images/europe.jpg',
      '몰디브': 'images/maldives.jpg',
      '몽골': 'images/mongolia.jpg',
      '한국': 'images/korea.jpg',
      '대한민국': 'images/korea.jpg',
      '캐나다': 'images/canada.jpg',
      '호주': 'images/australia.jpg',
      '뉴질랜드': 'images/newzealand.jpg',
      '인도': 'images/india.jpg',
      '러시아': 'images/russia.jpg',
      '사우디': 'images/saudi.jpg',
      '아랍': 'images/uae.jpg',
      'UAE': 'images/uae.jpg',
      '오만': 'images/oman.jpg',
      '카타르': 'images/qatar.jpg',
      '쿠웨이트': 'images/kuwait.jpg',
      '바레인': 'images/bahrain.jpg',
      '걸프': 'images/middle_east.jpg',
      '중동': 'images/middle_east.jpg',
      '나이지리아': 'images/africa.jpg',
      '남아프리카': 'images/africa.jpg',
      '남아공': 'images/africa.jpg',
      '모로코': 'images/africa.jpg',
      '알제리': 'images/africa.jpg',
      '케냐': 'images/africa.jpg',
      '아프리카': 'images/africa.jpg',
      '멕시코': 'images/south_america.jpg',
      '브라질': 'images/south_america.jpg',
      '칠레': 'images/south_america.jpg',
      '남미': 'images/south_america.jpg',
      '라오스': 'images/southeast_asia.jpg',
      '캄보디아': 'images/southeast_asia.jpg',
      '방글라데시': 'images/southeast_asia.jpg',
      '스리랑카': 'images/southeast_asia.jpg',
      '파키스탄': 'images/southeast_asia.jpg',
      '필리핀': 'images/philippines.jpg',
      '싱가포르': 'images/singapore.jpg',
      '싱가폴': 'images/singapore.jpg',
      '말레이': 'images/malaysia.jpg',
      '인도네시아': 'images/indonesia.jpg',
      '괌': 'images/guam.jpg',
      '사이판': 'images/saipan.jpg',
      '중국': 'images/china.jpg',
      '홍콩': 'images/hongkong.jpg',
      '마카오': 'images/macau.jpg',
      '튀르키예': 'images/turkey.jpg',
      '복수국가': 'images/global.jpg',
      '쓰리': 'images/global.jpg',
      'THREE': 'images/global.jpg',
      '중화권': 'images/global.jpg',
      '월드와이드': 'images/global.jpg'
    };
    
    for (const key in nameMap) {
      if (country.includes(key)) return nameMap[key];
    }
    return 'images/global.jpg'; // 100% 전 국가 실물 이미지 대응
  }

  // 8.1 상품 데이터를 국가 기준으로 그룹화하는 헬퍼 함수
  function groupProductsByCountry(list) {
    const grouped = {};
    list.forEach(p => {
      if (!grouped[p.country]) {
        grouped[p.country] = {
          category: p.category,
          country: p.country,
          carriers: [],
          minPrice: Infinity,
          network_speeds: new Set(),
          network_types: new Set(),
          calls_options: new Set(),
          has_unlimited: false
        };
      }
      const g = grouped[p.country];
      g.carriers.push(p);
      
      if (p.plans && p.plans.length) {
        p.plans.forEach(pl => {
          if (pl.final_price < g.minPrice) {
            g.minPrice = pl.final_price;
          }
          // 무제한 정직 표기: 진짜 무제한(속도제한 없음, speed-truth.js 실측)일 때만 배지
          if (pl.data_limit === '무제한' && window.JD_UNL && window.JD_UNL.isTrue(pl.product_code)) {
            g.has_unlimited = true;
          }
        });
      } else {
        // 요약 데이터(2단 로딩의 1단계) 폴백
        if (typeof p.min_price === 'number' && p.min_price < g.minPrice) g.minPrice = p.min_price;
        if (p.has_unlimited) g.has_unlimited = true;
      }
      g.network_speeds.add(p.network_speed);
      g.network_types.add(p.network_type);
      g.calls_options.add(p.calls);
    });
    return Object.values(grouped);
  }

  // 8.9 국기 이모지 (정본 §3-1: 국가 사진·그라데이션 폐기 → 국기 중심 데이터 카드)
  const JD_CARD_FLAGS = {
    '일본': '🇯🇵', '베트남': '🇻🇳', '태국': '🇹🇭', '대만': '🇹🇼', '미국': '🇺🇸', '중국': '🇨🇳',
    '홍콩': '🇭🇰', '마카오': '🇲🇴', '싱가포르': '🇸🇬', '싱가폴': '🇸🇬', '말레이시아': '🇲🇾',
    '인도네시아': '🇮🇩', '필리핀': '🇵🇭', '괌': '🇬🇺', '사이판': '🇲🇵', '호주': '🇦🇺',
    '뉴질랜드': '🇳🇿', '유럽': '🇪🇺', '몰디브': '🇲🇻', '몽골': '🇲🇳', '라오스': '🇱🇦',
    '캄보디아': '🇰🇭', '인도': '🇮🇳', '한국': '🇰🇷', '대한민국': '🇰🇷', '캐나다': '🇨🇦',
    '튀르키예': '🇹🇷', '터키': '🇹🇷', '영국': '🇬🇧', '쓰리': '🇬🇧', 'THREE': '🇬🇧',
    '스페인': '🇪🇸', '프랑스': '🇫🇷', '보다폰': '🇪🇸', '오렌지스페인': '🇪🇸', '오렌지프랑스': '🇫🇷',
    '러시아': '🇷🇺', '사우디': '🇸🇦', 'UAE': '🇦🇪', '아랍': '🇦🇪', '카타르': '🇶🇦',
    '오만': '🇴🇲', '쿠웨이트': '🇰🇼', '바레인': '🇧🇭', '남아공': '🇿🇦', '남아프리카': '🇿🇦',
    '케냐': '🇰🇪', '모로코': '🇲🇦', '멕시코': '🇲🇽', '브라질': '🇧🇷', '칠레': '🇨🇱',
    '스리랑카': '🇱🇰', '방글라데시': '🇧🇩', '파키스탄': '🇵🇰'
  };
  function jdFlagOf(country) {
    const c = String(country || '');
    for (const key in JD_CARD_FLAGS) {
      if (c.includes(key)) return JD_CARD_FLAGS[key];
    }
    return '🌏';
  }

  // 2026-12-30 다국가 상품의 "나라=통신사 / 통신사 / 나라=…" 한 줄을 나라별로 나눔(사장님: 상세 창이 지저분함 → 제목·요약에는 안 쓰고 접힌 표로)
  function jdCarrierMap(str) {
    const out = [];
    String(str || '').split('/').forEach(tk => {
      let t = tk.trim().replace(/\s*외$/, ''); if (!t) return;
      const i = t.indexOf('=');
      if (i > 0) out.push({ c: t.slice(0, i).trim(), n: [t.slice(i + 1).trim()].filter(Boolean) });
      else if (out.length) out[out.length - 1].n.push(t);
    });
    return out;
  }
  function jdCarrierMapHTML(str) {
    const m = jdCarrierMap(str); if (!m.length) return '';
    const e = v => String(v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const cut = /외\s*$/.test(String(str || '').trim());   // 원본이 길어서 잘린 목록이면 '주요 나라'로 표기
    return `<details class="jd-prebuy" style="margin-top:10px;"><summary>${cut ? '주요 나라 연결 통신사 보기' : '나라별 연결 통신사 보기 (' + m.length + '곳)'}</summary>
      <div class="jd-prebuy-body" style="display:grid;grid-template-columns:auto 1fr;gap:6px 14px;">${m.map(x => `<b style="white-space:nowrap;">${e(x.c)}</b><span>${e(x.n.join(' · '))}</span>`).join('')}</div></details>`;
  }

  // 통신사 컴팩트 표기 (2026-08-11 사장님: "상품명 컴팩트하게") — 중복·별칭 정리 후 2개 + "외 N"
  function jdCompactCarriers(carriers) {
    // 다국가 상품의 "국가=통신사" 매핑 나열은 개별 나열 대신 요약 한 줄로
    if ((carriers || []).some(c => String(c.carrier || '').includes('='))) return '국가별 현지 통신사 자동 연결';
    const seen = [];
    const norm = s => String(s).toLowerCase().replace(/[^a-z가-힣0-9]/g, '');
    (carriers || []).forEach(c => {
      String(window.cleanCarrierName(c.carrier) || '').split(/[\/,·]+/).forEach(tk => {
        const t = tk.trim();
        if (!t || /자동 연결|현지 통신사/.test(t)) return;
        const nt = norm(t);
        if (!nt) return;
        if (!seen.some(x => { const nx = norm(x); return nx === nt || nx.includes(nt) || nt.includes(nx); })) seen.push(t);
      });
    });
    if (!seen.length) return '현지 통신사 자동 연결';
    return seen.slice(0, 2).join(' · ') + (seen.length > 2 ? ' 외 ' + (seen.length - 2) : '');
  }

  // 9. 홈화면 실시간 인기 상품 렌더링 (국가 기준으로 그룹화하여 4개 추출)
  function renderFeatured() {
    featuredGrid.innerHTML = '';
    
    const allGrouped = groupProductsByCountry(productsData);
    const targets = ['일본', '베트남', '대만', '미국'];
    let selected = [];
    
    targets.forEach(t => {
      const match = allGrouped.find(g => g.country === t);
      if (match) selected.push(match);
    });
    
    if (selected.length < 4) {
      selected = allGrouped.slice(0, 4);
    }
    
    selected.forEach((g, gi) => {
      const carriersStr = jdCompactCarriers(g.carriers);
      const speedsStr = window.jdSpeedLabel(g.network_speeds);
      const callsStr = g.carriers.some(c => String(c.calls || '').indexOf('가능') === 0) ? '통화 가능' : '데이터 전용';
      const mainNetworkType = g.network_types.has('로컬망') ? '로컬망' : '로밍망';

      const card = document.createElement('article');
      card.className = 'product-card';
      const cardFox = window.jdFoxThumb(g.country), cardImgUrl = cardFox || getCountryImageUrl(g.country);
      card.innerHTML = `
        <div class="card-img-wrap${cardFox ? ' is-fox' : ''}">
          ${cardImgUrl ? `<img src="${cardImgUrl}" class="card-img" alt="${g.country} 여행지" loading="lazy" onerror="this.remove()">` : `<span class="card-flag">${jdFlagOf(g.country)}</span>`}
          <div class="card-tags">
            ${gi === 0 ? '<span class="card-tag hot">판매 1위</span>' : ''}
            <span class="card-tag ${mainNetworkType === '로컬망' ? 'local' : 'roaming'}">${mainNetworkType === '로컬망' ? '현지망' : '로밍망'}</span>
            ${g.has_unlimited ? '<span class="card-tag best">무제한</span>' : ''}
          </div>
        </div>
        <div class="card-body">
          <h3 class="card-title">${window.jdCountryLabel(g.country)} eSIM <span class="card-carrier">${carriersStr}</span></h3>
          <div class="card-specs">
            <span class="card-spec-item">${speedsStr}</span>
            <span class="card-spec-item">${callsStr}</span>
            ${actChipHtml(g)}
          </div>
          <div class="card-footer">
            <span class="card-price-label">최저</span>
            <span class="card-price jd-price"><b>${g.minPrice.toLocaleString()}</b>원부터</span>
          </div>
        </div>
      `;
      
      card.addEventListener('click', () => {
        switchView('store');
        // 최저가인 캐리어(통신사) 상품을 찾아서 기본값으로 선택 후 모달 오픈
        let bestCarrier = g.carriers[0];
        let absoluteMin = Infinity;
        g.carriers.forEach(c => {
          if (c.plans && c.plans.length) {
            c.plans.forEach(pl => {
              if (pl.final_price < absoluteMin) {
                absoluteMin = pl.final_price;
                bestCarrier = c;
              }
            });
          } else if (typeof c.min_price === 'number' && c.min_price < absoluteMin) {
            absoluteMin = c.min_price;
            bestCarrier = c;
          }
        });
        openModal(bestCarrier, card);
      });
      featuredGrid.appendChild(card);
    });
  }

  // 10. 스토어 요금제 리스트 그리드 렌더링 (국가 기준으로 그룹화하여 중복 방지)
  function renderGrid() {
    productGrid.innerHTML = '';
    
    // 먼저 필터링
    const JSR = window.jdSearch;   // 나라 검색 공용 도구 (jd-search.js, 12/9)
    let filteredRaw = productsData.filter(p => {
      const matchCat = (currentCategory === 'ALL' || p.category === currentCategory);
      if (searchQuery && JSR) return matchCat && !!JSR.match(p.country, p.category, [p.carrier], searchQuery);
      const isSingaporeSearch = searchQuery && (searchQuery.includes('싱가폴') || searchQuery.includes('싱가포르'));
      const matchesSingapore = isSingaporeSearch && (p.country.includes('싱가폴') || p.country.includes('싱가포르'));
      const matchSearch = (!searchQuery || 
                           matchesSingapore ||
                           p.country.toLowerCase().includes(searchQuery) || 
                           p.carrier.toLowerCase().includes(searchQuery));
      return matchCat && matchSearch;
    });

    // 국가 단위 그룹화 적용
    const filteredCountries = groupProductsByCountry(filteredRaw);

    // 인기 국가 우선순위 정렬 적용 (한국인이 많이 방문하는 인기 여행지 기준 상위 배치)
    const POPULAR_COUNTRIES = [
      "일본", "베트남", "태국", "대만", "필리핀", "싱가포르", "말레이시아", "인도네시아", 
      "미국", "괌", "사이판", "중국", "홍콩", "마카오", "복수국가", "쓰리(THREE)", 
      "오렌지월드와이드", "호주", "뉴질랜드", "튀르키예", "캐나다"
    ];

    filteredCountries.sort((a, b) => {
      let idxA = POPULAR_COUNTRIES.indexOf(a.country);
      let idxB = POPULAR_COUNTRIES.indexOf(b.country);
      if (idxA === -1) idxA = 9999;
      if (idxB === -1) idxB = 9999;
      if (idxA !== idxB) {
        return idxA - idxB;
      }
      return a.country.localeCompare(b.country, 'ko');
    });

    // 검색 중이면 가까운 순으로: 그 나라 상품 → 그 나라가 들어 있는 묶음(나라 수 적은 것부터) → 지역 → 통신사
    if (searchQuery && JSR) {
      filteredCountries.forEach(g => { g._m = JSR.match(g.country, g.category, g.carriers.map(c => c.carrier), searchQuery); });
      filteredCountries.sort((a, b) => ((a._m ? a._m.s : 99) - (b._m ? b._m.s : 99)) || (a.minPrice - b.minPrice));
    }

    productCountNum.textContent = filteredCountries.length;

    if (filteredCountries.length === 0) {
      productGrid.innerHTML = `
        <div class="no-results">
          <img src="images/fox-hello.webp" alt="" onerror="this.remove()">
          <div>검색 결과가 없어요. 국가 이름을 다시 확인해 주세요.</div>
        </div>`;
      return;
    }

    filteredCountries.forEach(g => {
      const carriersStr = jdCompactCarriers(g.carriers);
      const speedsStr = window.jdSpeedLabel(g.network_speeds);
      const callsStr = g.carriers.some(c => String(c.calls || '').indexOf('가능') === 0) ? '통화 가능' : '데이터 전용';
      const mainNetworkType = g.network_types.has('로컬망') ? '로컬망' : '로밍망';

      const hitHint = (searchQuery && JSR) ? JSR.hint(g._m) : '';   // 다국가 상품에 '독일 포함' 표시
      const card = document.createElement('article');
      card.className = 'product-card';

      const cardFox2 = window.jdFoxThumb(g.country), cardImgUrl2 = cardFox2 || getCountryImageUrl(g.country);
      card.innerHTML = `
        <div class="card-img-wrap${cardFox2 ? ' is-fox' : ''}">
          ${cardImgUrl2 ? `<img src="${cardImgUrl2}" class="card-img" alt="${window.jdCountryLabel(g.country)} 여행지" loading="lazy" onerror="this.remove()">` : `<span class="card-flag">${jdFlagOf(g.country)}</span>`}
          <div class="card-tags">
            <span class="card-tag ${mainNetworkType === '로컬망' ? 'local' : 'roaming'}">${mainNetworkType === '로컬망' ? '현지망' : '로밍망'}</span>
            ${g.has_unlimited ? '<span class="card-tag best">무제한</span>' : ''}
          </div>
        </div>
        <div class="card-body">
          <h3 class="card-title">${window.jdCountryLabel(g.country)} eSIM <span class="card-carrier">${carriersStr}</span></h3>
          <div class="card-specs">
            ${hitHint ? `<span class="card-spec-item" style="color:#F1690D;font-weight:700;">${hitHint}</span>` : ''}
            <span class="card-spec-item">${speedsStr}</span>
            <span class="card-spec-item">${callsStr}</span>
            ${actChipHtml(g)}
          </div>
          <div class="card-footer">
            <span class="card-price-label">최저</span>
            <span class="card-price jd-price"><b>${g.minPrice.toLocaleString()}</b>원부터</span>
          </div>
        </div>
      `;
      
      card.addEventListener('click', () => {
        // 최저가인 캐리어 찾기
        let bestCarrier = g.carriers[0];
        let absoluteMin = Infinity;
        g.carriers.forEach(c => {
          if (c.plans && c.plans.length) {
            c.plans.forEach(pl => {
              if (pl.final_price < absoluteMin) {
                absoluteMin = pl.final_price;
                bestCarrier = c;
              }
            });
          } else if (typeof c.min_price === 'number' && c.min_price < absoluteMin) {
            absoluteMin = c.min_price;
            bestCarrier = c;
          }
        });
        openModal(bestCarrier, card);
      });
      
      productGrid.appendChild(card);
    });
  }

  // 11. 모달창 열기 및 데이터 연동

  // ===== 드롭다운 현대화: select를 숨기고 알약/카드 UI로 변환 =====
  // 표시용 통신사명 정리: 괄호 수식어 제거 (내부 값은 원본 유지)
  function cleanCarrierName(name) {
    // 2026-12-30 다국가 상품의 "나라=통신사 / …" 나열은 어디서든 한 줄 문구로(나라별 통신사는 상세 창의 접힌 표에서 봄)
    if (String(name).includes('=')) return '국가별 현지 통신사 자동 연결';
    return String(name).replace(/\s*\([^)]*(망|티어|다이렉트|현지)[^)]*\)/g, '').trim();
  }
  window.cleanCarrierName = cleanCarrierName;

  function enhanceOptionSelects(scope) {
    const KIND = { carrierSelect: 'cards', planTypeSelect: 'seg', capacitySelect: 'pills', durationSelect: 'pills', daysSelect: 'pills' };
    scope.querySelectorAll('select').forEach(sel => {
      const kind = KIND[sel.id];
      if (!kind || sel.options.length === 0) return;
      // 기존 변환 UI 제거 후 재생성
      const prev = sel.parentElement.querySelector('.opt-group[data-for="' + sel.id + '"]');
      if (prev) prev.remove();
      // 옵션이 많으면(9개 이상) 칩 대신 모던 드롭다운으로 표시 (예: 1~30일 상품)
      if (kind === 'pills' && sel.options.length > 8) {
        sel.classList.remove('opt-hidden-select');
        sel.classList.add('opt-select-modern');
        sel.style.cssText = '';
        return;
      }
      sel.classList.remove('opt-select-modern');
      sel.classList.add('opt-hidden-select');
      const wrap = document.createElement('div');
      wrap.className = 'opt-group opt-' + kind;
      wrap.setAttribute('data-for', sel.id);
      [...sel.options].forEach(opt => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'opt-item' + (opt.selected || opt.value === sel.value ? ' selected' : '');
        if (kind === 'cards') {
          // 통신사명 + 망종류/속도 배지 (data 속성 우선, 없으면 텍스트 정리)
          const net = opt.getAttribute('data-net') || '';
          const speed = opt.getAttribute('data-speed') || '';
          const label = cleanCarrierName(opt.getAttribute('data-name') || opt.textContent);
          const netClass = net === '로컬망' ? 'opt-net-local' : 'opt-net-roaming';
          const subHTML = (net || speed)
            ? '<span class="opt-sub">' + (net ? '<em class="opt-net ' + netClass + '">' + net + '</em>' : '') + (speed ? '<em class="opt-speed">' + speed + '</em>' : '') + '</span>'
            : '';
          btn.innerHTML = '<span class="opt-main">' + label + '</span>' + subHTML;
        } else {
          btn.textContent = opt.textContent.trim();
        }
        btn.addEventListener('click', () => {
          if (sel.value === opt.value) return;
          sel.value = opt.value;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          // 재렌더되지 않는 환경 대비 선택 표시 즉시 갱신
          wrap.querySelectorAll('.opt-item').forEach(b => b.classList.remove('selected'));
          btn.classList.add('selected');
        });
        wrap.appendChild(btn);
      });
      sel.insertAdjacentElement('afterend', wrap);
    });
  }
  window.enhanceOptionSelects = enhanceOptionSelects;

  // (리팩토링 2026-07-19: attachTripDatePicker 제거 — PC는 pcTripCal 방식, 이 함수는 무대상 잔재)
  

  // lite/full 통신사명 불일치로 병합이 빠진 상품 구제: 국가(+통신망)로 full에서 plans 복구
  function ensurePlans(carrier) {
    if (!carrier) return [];
    if (carrier.plans && carrier.plans.length) return carrier.plans;
    const full = window.PRODUCTS_DATA || [];
    // lite 그룹 ↔ full 그룹은 인덱스 1:1 — 통신사 무시하고 국가·망으로 합치던 종전 방식은 같은 망의 타 통신사 플랜을
    // 섞어 넣었다(도코모 IIJ 그룹에 소프트뱅크 7,820원 노출, 2026-09-07 사장님). 인덱스 매칭 우선, 검증 실패 시 종전 폴백.
    // lite와 full은 같은 전역명(PRODUCTS_DATA)을 써서 인덱스 참조 불가 → 국가·망 후보 중 통신사명 일치, 없으면 plan_count(그룹 고유) 일치
    const sameNet = full.filter(f => f.country === carrier.country && f.network_type === carrier.network_type && f.plans && f.plans.length);
    const norm = v => String(v || '').replace(/\s+/g, '').toLowerCase();
    let fi = sameNet.find(f => norm(f.carrier) === norm(carrier.carrier));
    if (!fi && carrier.plan_count) { const byCnt = sameNet.filter(f => f.plans.length === carrier.plan_count); if (byCnt.length === 1) fi = byCnt[0]; }
    if (!fi && sameNet.length === 1) fi = sameNet[0];
    if (fi) { carrier.plans = fi.plans.slice(); return carrier.plans; }
    const cand = full.filter(f => f.country === carrier.country && f.plans && f.plans.length);
    const byNet = cand.filter(f => f.network_type === carrier.network_type);
    const pool = byNet.length ? byNet : cand;
    const seen = {}, merged = [];
    pool.forEach(f => f.plans.forEach(pl => {
      const k = pl.product_code ? (pl.product_code + '|' + pl.duration) : (pl.data_limit + '|' + pl.duration);   // 12/3: 계단 옵션은 같은 코드가 일수만 달리 여러 번 나옴
      if (!seen[k]) { seen[k] = 1; merged.push(pl); }
    }));
    carrier.plans = merged;
    return merged;
  }

  // PC 앵커 팝업 (2026-07-20 사장님 지시): 클릭한 카드 옆에 컴팩트 팝업, 카드만 선명(스포트라이트)
  function anchorModal() {
    const box = productModal.querySelector('.modal-container');
    productModal.classList.remove('anchored');
    if (box) { box.style.left = ''; box.style.top = ''; box.style.maxHeight = ''; }
    document.querySelectorAll('.jd-spotlight').forEach(el => el.classList.remove('jd-spotlight'));
    const a = window.__modalAnchor;
    if (!a || !a.getBoundingClientRect || !box || window.innerWidth < 1024) return; // 좁은 화면은 기존 중앙 모달
    const r = a.getBoundingClientRect();
    const W = 470, GAP = 14, M = 12;
    let left = null;
    if (r.right + GAP + W + M <= window.innerWidth) left = r.right + GAP;
    else if (r.left - GAP - W >= M) left = r.left - GAP - W;
    if (left == null) return; // 옆 공간이 없으면 중앙 폴백
    productModal.classList.add('anchored');
    const H = Math.min(window.innerHeight - 2 * M, 660);
    const top = Math.max(M, Math.min(r.top, window.innerHeight - H - M));
    box.style.left = left + 'px';
    box.style.top = top + 'px';
    box.style.maxHeight = H + 'px';
    a.classList.add('jd-spotlight');
  }
  function openModal(prod, anchorEl) {
    if (anchorEl !== undefined) window.__modalAnchor = anchorEl;
    if (!window.__fullReady && (!prod.plans || !prod.plans.length)) {
      document.body.style.cursor = 'progress';
      window.ensureFullProducts(function () {
        document.body.style.cursor = '';
        openModal(prod);
      });
      return;
    }
    activeProduct = prod;

    // 동일 국가의 다른 캐리어(통신사)가 있는지 확인
    const sameCountryProducts = productsData.filter(p => p.country === prod.country);
    activeCarrier = prod;
    ensurePlans(activeCarrier);   // 병합 누락분 plans 복구

    // PC 위저드 초기화 (2026-07-20 사장님 지시): 저장된 여행 날짜가 있어도 건너뛰지 않음 — 매 구매마다 캘린더부터
    window.__pcwStep = 1; window.__pcwDays = null; window.__pcwStyle = null; window.__pcwPlan = null;

    // 데이터 및 기간 초기화
    const firstPlan = activeCarrier.plans && activeCarrier.plans[0];
    if (!firstPlan) { alert('이 상품의 요금제를 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.'); return; }
    activeDataLimit = firstPlan.data_limit;
    activeDuration = firstPlan.duration;
    activeQuantity = 1; // 수량 초기화

    renderModalContent(sameCountryProducts);
    
    productModal.classList.add('active');
    anchorModal(); // 카드 옆 앵커 + 스포트라이트 (공간 없으면 중앙 폴백)
    document.body.style.overflow = 'hidden'; // 스크롤 락
    history.pushState({ modal: true }, '', location.hash || '#home');
  }

  // ── PC 위저드 v5 (2026-07-20 사장님 지시: 모바일 구조 그대로 — 캘린더→스타일→전 통신사 통합 리스트→구매) ──
  const STYLE_META_PC = {
    '마음껏': { ic: '', t: '무제한', s: '영상·지도·핫스팟까지 마음껏' },
    '보통':   { ic: '', t: '매일 1~2GB', s: '지도·검색·SNS 위주면 충분해요' },
    '가볍게': { ic: '', t: '총 3~10GB', s: '짧은 여행, 가볍게 쓰는 분께' },
    '전체':   { ic: '', t: '전체 보기', s: '모든 요금제를 직접 비교해요' }
  };
  const JD_PENCIL_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>';
  function pcPlanCap(pl) { return String(pl.data_limit || '').replace('매일 ', '').replace('총 ', '').trim(); }
  function pcStyleOf(pl) { // 모바일 styleOf 정본과 동일 규칙
    const cap = pcPlanCap(pl);
    if (cap === '무제한') return '마음껏';
    if (/^[\d.]+\s*Mbps$/i.test(cap)) return '마음껏';
    const fup = /^([\d.]+)(GB|MB)\+/i.exec(cap);
    if (fup) { const gb = fup[2].toUpperCase() === 'GB' ? parseFloat(fup[1]) : parseFloat(fup[1]) / 1024; return gb >= 3 ? '마음껏' : (gb >= 1 ? '보통' : '가볍게'); }
    const m = /^([\d.]+)(GB|MB)$/i.exec(cap);
    if (!m) return '보통';
    const gb = m[2].toUpperCase() === 'GB' ? parseFloat(m[1]) : parseFloat(m[1]) / 1024;
    if (pl.service_type === '데일리' || pl.service_type === '무제한') return gb >= 3 ? '마음껏' : (gb >= 1 ? '보통' : '가볍게');
    return gb <= 3 ? '가볍게' : (gb > 10 ? '마음껏' : '보통');
  }
  function pcCapMB(pl) { const s = pcPlanCap(pl); if (s === '무제한') return Infinity; const m = /^([\d.]+)\s*(GB|MB)/i.exec(s); return m ? parseFloat(m[1]) * (m[2].toUpperCase() === 'GB' ? 1024 : 1) : 1e9; }
  function pcwDursUnion(opts) {
    const set = new Set();
    opts.forEach(g => { ensurePlans(g); (g.plans || []).forEach(pl => set.add(parseInt(pl.duration, 10))); });
    return Array.from(set).filter(Boolean).sort((a, b) => a - b);
  }
  function pcwSet(step) { window.__pcwStep = step; renderModalContent(window.__pcwOpts || []); }
  function renderWizardStep(carrierOptions) {
    window.__pcwOpts = carrierOptions;
    const country = (activeProduct && activeProduct.country) || '';
    const step = window.__pcwStep || 1;
    const days = window.__pcwDays, style = window.__pcwStyle;
    const rowBtn = (attrs, main, sub, right) =>
      `<button type="button" ${attrs}>
        <span style="flex:1;min-width:0;"><span class="pcw-main">${main}</span>${sub ? `<span class="pcw-sub">${sub}</span>` : ''}</span>${right || ''}
      </button>`;
    let chips = '';
    if (step > 1 && days) chips += `<button type="button" class="pcw-chip" data-step="1">${days}일 ${JD_PENCIL_SVG}</button>`;
    if (step > 2 && style) chips += `<button type="button" class="pcw-chip" data-step="2">${(STYLE_META_PC[style] || {}).t || style} ${JD_PENCIL_SVG}</button>`;
    let body = '';
    if (step === 1) {
      const uni = pcwDursUnion(carrierOptions);
      body = `<div class="config-section-title" style="margin-top:14px;">언제 출발하세요? <span class="pcw-sub-note">출발일과 귀국일을 골라 주세요</span></div>
        <div id="pcwCal" style="margin-top:8px;"></div><div id="pcwMsg" style="display:none;margin-top:7px;font-size:0.8125rem;font-weight:700;line-height:1.55;"></div>
        <details style="margin-top:10px;"><summary class="jd-plain-summary">날짜 없이 일수로 고르기</summary>
          <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-top:8px;">${uni.map(d => `<button type="button" class="pcw-dur" data-val="${d}">${d}일</button>`).join('')}</div>
        </details>`;
    } else if (step === 2) {
      const styles = ['마음껏', '보통', '가볍게'].filter(st => carrierOptions.some(g => (g.plans || []).some(pl => pcStyleOf(pl) === st)));
      styles.push('전체');
      body = `<div class="config-section-title" style="margin-top:14px;">데이터를 얼마나 쓰세요?</div>` + styles.map(st => {
        const m = STYLE_META_PC[st];
        let mn = 0;
        carrierOptions.forEach(g => (g.plans || []).forEach(pl => {
          if (st !== '전체' && pcStyleOf(pl) !== st) return;
          if (days && parseInt(pl.duration, 10) !== days) return;
          if (!mn || pl.final_price < mn) mn = pl.final_price;
        }));
        return rowBtn(`class="pcw-style pcw-row" data-style="${st}"`, m.t, `${m.s}${mn ? ' · ' + mn.toLocaleString() + '원부터' : ''}`);
      }).join('');
    } else {
      // step 3: 전 통신사 통합 리스트 — 용량 오름차순·동일 용량 가격순·무제한 뒤 (통신사 = 카드 속성)
      let items = [];
      carrierOptions.forEach(g => { ensurePlans(g); (g.plans || []).forEach(pl => {
        if (style !== '전체' && pcStyleOf(pl) !== style) return;
        items.push({ g, pl, d: parseInt(pl.duration, 10) });
      }); });
      let exact = items.filter(x => x.d === days), note = '';
      if (!exact.length && items.length) {
        const bigger = items.filter(x => x.d > days).sort((a, b) => a.d - b.d);
        if (bigger.length) { const d2 = bigger[0].d; exact = bigger.filter(x => x.d === d2); note = `<div class="pcw-msg-warn" style="font-size:0.8125rem;font-weight:700;margin-top:8px;">${days}일 상품이 없어 <b>${d2}일권</b>으로 안내해 드려요</div>`; }
      }
      exact.sort((a, b) => (pcCapMB(a.pl) - pcCapMB(b.pl)) || (a.pl.final_price - b.pl.final_price));
      // 같은 통신사·망·용량·기간·타입·소진후속도 = 고객에게 동일 상품 → 최저가 1개만 (2026-09-07 사장님 "같은 상품 두 가격")
      { const seen = new Set(); exact = exact.filter(x => { const k = [x.g.carrier, x.g.network_type, pcPlanCap(x.pl), x.d, x.pl.service_type, (window.jdLowSpeed ? window.jdLowSpeed(x.pl.product_code) : '')].join('|'); if (seen.has(k)) return false; seen.add(k); return true; }); }
      const bestIdx = exact.reduce((bi, x, i) => x.pl.final_price < exact[bi].pl.final_price ? i : bi, 0);
      window.__pcwList = exact;
      body = `<div class="config-section-title" style="margin-top:14px;">요금제 ${exact.length}개를 찾았어요 <span class="pcw-sub-note">모든 통신사 가격순 비교</span></div>` + note +
        `<div class="pcw-scroll" style="margin-top:2px;max-height:430px;overflow-y:auto;overscroll-behavior:contain;padding-right:5px;">` +
        (exact.map((x, i) => {
          const cap = pcPlanCap(x.pl);
          const capLbl = cap === '무제한' ? ((window.JD_UNL && window.JD_UNL.isTrue(x.pl.product_code)) ? '완전 무제한' : '무제한(속도정책 확인)') : ((x.pl.service_type === '데일리' || x.pl.service_type === '무제한') ? '매일 ' + cap : '전체 ' + cap);
          // 제목 = 무엇을 사는지(데이터 + 기간). 통신사·망·속도·리셋은 보조로 작게 (2026-08-02 사장님)
          const best = i === bestIdx ? ' <span class="pcw-best-badge">최저가</span>' : '';
          // 통신사를 제목 줄로 승격 — 통합 리스트에서 같은 용량·기간이 "같은 상품 두 가격"으로 읽히던 문제 (2026-09-07 사장님)
          const netTxt = x.g.network_type === '로컬망' ? '<span class="pcw-net local">현지망</span>' : '<span class="pcw-net roaming">로밍망</span>';
          const main = `${capLbl} <span style="color:var(--jd-gray-500);">· ${x.d}일</span> ${String(x.g.carrier || '').includes('=') ? '' : `<span style="color:var(--jd-gray-500);font-weight:600;">— ${window.cleanCarrierName(x.g.carrier)}</span>`} ${netTxt}${best}`;
          const lowTxt = window.jdLowLabel ? window.jdLowLabel(x.pl.product_code) : '';
          const sub = `<span> ${[x.g.network_speed || '', (x.pl.service_type === '총량' ? '기간 내 자유 사용' : '매일 리셋'), lowTxt].filter(Boolean).join(' · ')}</span>`;
          return rowBtn(`class="pcw-item pcw-row" data-i="${i}"`, main, sub,
            `<span class="pcw-price">${x.pl.final_price.toLocaleString()}<i>원</i></span>`);
        }).join('') || '<div style="font-size:0.8125rem;color:var(--jd-gray-600);font-weight:500;padding:10px 2px;">이 조합의 요금제가 없어요 — 다른 사용량이나 일수를 골라 보세요</div>') +
        `</div>`;
    }
    modalContent.innerHTML = `<div style="grid-column:1/-1;">
      <div class="modal-header" style="margin-bottom:4px;">
        <div class="modal-category">${(activeProduct && activeProduct.category) || 'eSIM'}</div>
        <h2 class="modal-title">${window.jdCountryLabel(country)} eSIM</h2>
      </div>
      <div style="margin-top:6px;">${chips}</div>
      ${body}
    </div>`;
    // 바인딩
    modalContent.querySelectorAll('.pcw-chip').forEach(b => b.addEventListener('click', () => pcwSet(parseInt(b.dataset.step, 10))));
    modalContent.querySelectorAll('.pcw-dur').forEach(b => b.addEventListener('click', () => { window.__pcwDays = parseInt(b.dataset.val, 10); pcwSet(2); }));
    modalContent.querySelectorAll('.pcw-style').forEach(b => b.addEventListener('click', () => { window.__pcwStyle = b.dataset.style; pcwSet(3); }));
    modalContent.querySelectorAll('.pcw-item').forEach(b => b.addEventListener('click', () => {
      const x = (window.__pcwList || [])[parseInt(b.dataset.i, 10)];
      if (!x) return;
      activeCarrier = x.g; ensurePlans(activeCarrier);
      window.__pcwPlan = x.pl;
      activeQuantity = 1;
      window.__pcwStep = 4;
      renderModalContent(carrierOptions);
    }));
    if (step === 1 && window.JDTripCal) {
      const calBox = modalContent.querySelector('#pcwCal'), msg = modalContent.querySelector('#pcwMsg');
      // (2026-07-20 사장님 지시) 이전 날짜 캐시 프리필 없음 — 매 구매마다 새로 선택
      window.JDTripCal.mount(calBox, { onRange: (depIso, retIso) => {
        const trip = Math.round((new Date(retIso) - new Date(depIso)) / 86400e3) + 1;
        const uni = pcwDursUnion(carrierOptions);
        if (!uni.length) return;
        const pick = uni.find(d => d >= trip) || uni[uni.length - 1];
        try { localStorage.setItem('jd_trip_dates', JSON.stringify({ dep: depIso, ret: retIso, msgPick: pick, msgTrip: trip })); } catch (e) {}
        window.__pcwDays = pick;
        if (msg) {
          msg.style.display = 'block';
          if (pick >= trip) { msg.style.color = '#0E7A47'; msg.innerHTML = trip + '일 여행 — <b>' + pick + '일권' + (pick === trip ? '이 딱 맞아요' : '으로 여유 있게 커버돼요') + '</b>'; }
          else { msg.style.color = '#935A00'; msg.innerHTML = trip + '일 여행인데 최대 <b>' + pick + '일권</b>까지 있어요 — 추가 구매 조합을 추천해요'; }
        }
        setTimeout(() => pcwSet(2), 350);
      } });
    }
    try { window.jdTrack && jdTrack('wizard_step', { step: 'pc' + step, country: country }); } catch (e) {}
  }

  // 12. 모달 세부 콘텐츠 구성 렌더링 (상품표 모든 세부 필드 연동 완료)
  function renderModalContent(carrierOptions) {
    // PC 위저드 라우팅 (2026-07-20): 1캘린더→2스타일→3통합리스트, 4=구매 확정(아래 기존 레이아웃)
    if ((window.__pcwStep || 1) !== 4) { renderWizardStep(carrierOptions); return; }
    if (window.__pcwPlan) { // 리스트에서 고른 상품으로 고정
      const pl = window.__pcwPlan;
      activeDuration = parseInt(pl.duration, 10);
      window.activePlanType = (pl.service_type === '데일리' || pl.service_type === '무제한') ? '데일리' : '총용량';
      activeDataLimit = pl.data_limit;
    }
    // 4단계 캐스케이딩 옵션 로직 (데일리/총용량 구분)
    const p = activeCarrier;
    
    // 캐스케이드 v4 (2026-07-20 사장님 지시): 질문 순서 = 모바일과 동일 — ①며칠 → ②쓰는 방식 → ③용량
    // 1. Durations: 전체 플랜의 일수 유니온 (일수가 첫 질문)
    const availableDurations = Array.from(new Set(p.plans.map(pl => parseInt(pl.duration, 10)))).sort((a, b) => a - b);
    if (!availableDurations.includes(parseInt(activeDuration, 10))) {
      activeDuration = availableDurations[0];
    }
    const durPlans = p.plans.filter(pl => parseInt(pl.duration, 10) === parseInt(activeDuration, 10));

    // 2. Types (매일 리셋 vs 전체 기간) — 선택한 일수에서 가능한 것만
    const types = new Set();
    durPlans.forEach(pl => {
      types.add((pl.service_type === '데일리' || pl.service_type === '무제한') ? '데일리' : '총용량');
    });
    const typeList = Array.from(types);
    if (!window.activePlanType || !typeList.includes(window.activePlanType)) {
      window.activePlanType = typeList[0];
    }
    const isDaily = (window.activePlanType === '데일리');
    const typeFilteredPlans = durPlans.filter(pl => (pl.service_type === '데일리' || pl.service_type === '무제한') === isDaily);

    // 3. Capacities — 용량 오름차순, 무제한은 맨 뒤 (모바일 리스트와 동일 규칙)
    const caps = new Set();
    typeFilteredPlans.forEach(pl => {
      caps.add(pl.data_limit.replace('매일 ', '').replace('총 ', '').trim());
    });
    const capList = Array.from(caps).sort((a, b) => {
      const parseSize = s => s === '무제한' ? Infinity : parseFloat(s.replace(/[^\d.]/g, '')) * (s.includes('MB') ? 1 : 1024);
      return parseSize(a) - parseSize(b);
    });
    if (!activeDataLimit || !capList.includes(activeDataLimit.replace('매일 ', '').replace('총 ', '').trim())) {
      activeDataLimit = (isDaily ? '매일 ' : (typeFilteredPlans[0].data_limit.includes('총') ? '총 ' : '')) + capList[0];
    }
    const cleanActiveData = activeDataLimit.replace('매일 ', '').replace('총 ', '').trim();

    activePlan = typeFilteredPlans.find(pl => pl.data_limit.replace('매일 ', '').replace('총 ', '').trim() === cleanActiveData) || typeFilteredPlans[0];

    // 일수 UI: 12개 이하 = 칩 그리드(+캘린더 접힘) / 초과 = 캘린더 기본(모바일 방식) + 칩 접힘
    const manyDur = availableDurations.length > 12;
    const durChipsHTML = availableDurations.map((dur, di2) => {
      const on = parseInt(dur, 10) === parseInt(activeDuration, 10);
      let span2;
      if (manyDur) span2 = 2;
      else {
        const n2 = availableDurations.length, perRow2 = 4;
        const lastStart2 = n2 - (n2 % perRow2 || perRow2);
        span2 = di2 >= lastStart2 ? 12 / (n2 - lastStart2) : 3;
      }
      return `<button type="button" class="jd-chip jd-dur-chip" data-val="${dur}" style="grid-column:span ${span2};min-height:${manyDur ? 42 : 52}px;border-radius:999px;border:1.5px solid ${on ? 'var(--accent)' : 'var(--border-color)'};background:${on ? 'var(--accent)' : 'var(--bg-tertiary)'};color:${on ? '#fff' : 'var(--text-main)'};font:inherit;font-size:${manyDur ? '0.85rem' : '1.0625rem'};font-weight:800;cursor:pointer;text-align:center;">${dur}일</button>`;
    }).join('');
    const durGridHTML = `<div style="display:grid;grid-template-columns:repeat(12,1fr);gap:7px;margin-top:8px;">${durChipsHTML}</div>`;
    const durSectionHTML = manyDur
      ? `<div style="margin-top:8px;"><div id="pcTripCal"></div><div id="pcTripMsg" style="display:none;margin-top:7px;font-size:0.8rem;font-weight:700;line-height:1.55;"></div></div>
         <details style="margin-top:9px;"><summary style="list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:6px;font-size:0.8rem;font-weight:800;color:#B04A06;">🔢 일수 직접 고르기 <b style="color:var(--accent);">현재 ${activeDuration}일</b></summary>${durGridHTML}</details>`
      : `${durGridHTML}
         <details id="pcTripPick" style="margin-top:9px;"><summary style="list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:6px;font-size:0.8rem;font-weight:800;color:#B04A06;">📅 여행 날짜로 고르기 <span style="font-size:0.72rem;font-weight:700;color:var(--text-muted);">— 출발·귀국일만 넣으면 딱 맞는 일수를 골라드려요</span></summary><div id="pcTripCal" style="margin-top:8px;"></div><div id="pcTripMsg" style="display:none;margin-top:7px;font-size:0.8rem;font-weight:700;line-height:1.55;"></div></details>`;
    
    // 최종 금액 계산
    const basePrice = activePlan.final_price;
    const finalPriceVal = Math.round(basePrice + (activeQuantity - 1) * basePrice * 0.9);

    // 무제한 정직 라벨 (speed-truth.js 실측): 진짜 무제한만 ∞, 저속전환형은 전환 속도 명시
    const unlRepPlan = typeFilteredPlans.find(pl => pl.data_limit.replace('매일 ', '').replace('총 ', '').trim() === '무제한');
    const unlOptLabel = (unlRepPlan && window.JD_UNL) ? window.JD_UNL.label(unlRepPlan.product_code) : '무제한';
    const summaryDataLabel = (activeDataLimit.includes('무제한') && window.JD_UNL)
      ? window.JD_UNL.label(activePlan.product_code)
      : activeDataLimit;
    
        // 모달 본문 HTML 조합 (정본 §3-3: 확정 화면 — 정의 리스트 6행 + 우측 결제 사이드바)
    modalContent.innerHTML = `
      <!-- Left: 상품 확정 정보 -->
      <div>
        <div class="modal-header">
          <div class="modal-category">${p.category}</div>
          <h2 class="modal-title">${window.jdCountryLabel(p.country)} eSIM${String(p.carrier || '').includes('=') ? '' : ' · ' + window.cleanCarrierName(p.carrier)}</h2>
        </div>

        <div class="config-group">
          <div class="pcw-picked">
            <div class="pcw-picked-main">${summaryDataLabel} · ${activeDuration}일</div>
            <div class="pcw-picked-sub">${String(p.carrier || '').includes('=') ? '국가별 현지 통신사 자동 연결' : window.cleanCarrierName(p.carrier)} · ${p.network_type === '로컬망' ? '현지망' : '로밍망'} · ${activePlan.service_type === '총량' ? '기간 내 자유 사용' : '매일 리셋'}</div>
          </div>
          ${String(p.carrier || '').includes('=') ? jdCarrierMapHTML(p.carrier) : ''}
          <div style="margin-top:10px;">
            <button type="button" class="pcw-chip" data-step="1">${activeDuration}일 변경 ${JD_PENCIL_SVG}</button>
            <button type="button" class="pcw-chip" data-step="2">${(STYLE_META_PC[window.__pcwStyle] || {}).t || window.__pcwStyle || '전체 보기'} 변경 ${JD_PENCIL_SVG}</button>
            <button type="button" class="pcw-chip" data-step="3">다른 요금제 보기 ${JD_PENCIL_SVG}</button>
          </div>
        </div>

        <div class="config-group">
          <dl class="jd-dl">
            <dt>데이터</dt><dd>${summaryDataLabel}</dd>
            <dt>데이터 리셋 기준</dt><dd>${isDaily ? (p.reset_data ? convertResetTime(p.reset_data, p.country) : '매일 리셋') : '기간 내 자유 사용'}</dd>
            <dt>개통 시점</dt><dd>${p.activation || '현지 접속 시 자동 개통'}</dd>
            <dt>유효기간</dt><dd>${p.validity || '구매 후 안내'}</dd>
            <dt>핫스팟</dt><dd>${p.hotspot === '가능' ? '지원' : (p.hotspot ? '미지원' : '-')}</dd>
            <dt>통신망</dt><dd>${p.network_type === '로컬망' ? '현지망' : '로밍망'} · ${p.network_speed || '5G/LTE'}</dd>
          </dl>
          <p class="jd-proof-line">개통 전 100% 환불 · 24시간 카카오톡 케어</p>
          <details class="jd-prebuy">
            <summary>구매 전 확인해 주세요</summary>
            <div class="jd-prebuy-body">
              · 다이얼 *#06# 입력 시 <b>EID가 표시되는 eSIM 지원 기종</b>에서만 사용할 수 있어요<br>
              · <b>발급(QR 생성) 후에는 취소·환불이 불가</b>해요 — 발급 전에는 100% 환불<br>
              · 설치한 eSIM 프로필은 <b>절대 삭제 금지</b> — 삭제하면 재발급이 안 돼요<br>
              · 사용 기간은 현지 도착 후 통신망 연결 시점부터 시작돼요 (유효기간 내 활성화 필요)
            </div>
          </details>
        </div>
      </div>

      <!-- Right: 결제 사이드바 -->
      <div class="modal-sidebar">
        <div class="price-summary-box">
          <div class="summary-row" style="align-items: center;">
            <span>수량</span>
            <div class="qty-selector">
              <button class="qty-btn" id="qtyMinus" aria-label="수량 줄이기">−</button>
              <span id="qtyVal">${activeQuantity}</span>
              <button class="qty-btn" id="qtyPlus" aria-label="수량 늘리기">+</button>
            </div>
          </div>
          ${activeQuantity > 1 ? `<div class="qty-note">동반인 10% 할인이 적용됐어요</div>` : ''}
          <div id="groupDiscountPromo">2개 이상 구매하면 10% 할인돼요</div>
          <div class="summary-row total" style="margin-top:14px; border-top:1px solid var(--jd-gray-200); padding-top:14px; align-items: baseline;">
            <span>결제 금액</span>
            <span class="summary-total-price">${finalPriceVal.toLocaleString()}원</span>
          </div>
          ${activeDuration > 1 ? `<div class="qty-note">하루 ${Math.round(finalPriceVal / activeQuantity / activeDuration).toLocaleString()}원 꼴이에요</div>` : ''}
        </div>

        <div class="modal-cta-zone">
          <button class="cta-buy" id="buyNowBtn">
            <span class="cta-buy-main">바로 구매하기</span>
            <span class="cta-buy-sub">${finalPriceVal.toLocaleString()}원 · 카카오페이</span>
          </button>
          <button class="cta-cart" id="addToCartBtn">장바구니 담기</button>
          ${SMARTSTORE_URL ? `
          <a href="${SMARTSTORE_URL}" target="_blank" rel="noopener" class="cta-smartstore" style="margin-top:10px;">
            <span class="cta-ss-main">네이버 스마트스토어에서 구매</span>
          </a>` : ''}
        </div>

        <div class="device-compat-banner" id="detailDeviceCheckLink">내 기기에서 되는지 확인하기</div>
      </div>
    `;

    // 4단계 캐스케이딩 드롭다운 리스너
    const cSelect = document.getElementById('carrierSelect');
    if (cSelect) {
      cSelect.addEventListener('change', (e) => {
        const targetProd = carrierOptions[Number(e.target.value)] || carrierOptions.find(co => co.carrier === e.target.value);
        if (targetProd) {
          activeCarrier = targetProd;
          ensurePlans(activeCarrier);   // 병합 누락분 plans 복구
          // Reset child states
          window.activePlanType = null;
          activeDataLimit = null;
          activeDuration = null;
          renderModalContent(carrierOptions);
        }
      });
    }

    // 위저드 ✎ 칩: 해당 스텝으로 복귀 (2026-07-20)
    modalContent.querySelectorAll('.pcw-chip').forEach(b => b.addEventListener('click', () => pcwSet(parseInt(b.dataset.step, 10))));

    // Buy Flow v3: 칩 클릭 리스너 (기존 select change와 동일한 상태 전이 — 캐스케이드 로직 보존)
    modalContent.querySelectorAll('.jd-type-chip').forEach(ch => {
      ch.addEventListener('click', () => {
        window.activePlanType = ch.dataset.val;
        activeDataLimit = null;
        activeDuration = null;
        renderModalContent(carrierOptions);
      });
    });
    modalContent.querySelectorAll('.jd-cap-chip').forEach(ch => {
      ch.addEventListener('click', () => {
        const v = ch.dataset.val;
        const isDaily = (window.activePlanType === '데일리');
        const rep = typeFilteredPlans.find(tp => tp.data_limit.replace('매일 ', '').replace('총 ', '').trim() === v);
        activeDataLimit = (isDaily && rep && rep.data_limit.includes('매일') ? '매일 ' : (rep && rep.data_limit.includes('총') ? '총 ' : '')) + v;
        activeDuration = null;
        renderModalContent(carrierOptions);
      });
    });
    // 📅 날짜로 고르기 (2026-07-19): 출발·귀국 → 일수 계산 → 해당 칩 자동 클릭
    (function bindPcTrip() {
      const calBox = modalContent.querySelector('#pcTripCal'), msg = modalContent.querySelector('#pcTripMsg');
      if (!calBox || calBox._bound || !window.JDTripCal) return;
      calBox._bound = true;
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem('jd_trip_dates') || 'null'); } catch (e) {}
      const todayIso = new Date(Date.now() - new Date().getTimezoneOffset() * 60e3).toISOString().slice(0, 10);
      if (saved && saved.dep < todayIso) saved = null;
      window.JDTripCal.mount(calBox, { dep: saved && saved.dep, ret: saved && saved.ret, onRange: (depIso, retIso) => {
        const trip = Math.round((new Date(retIso) - new Date(depIso)) / 86400e3) + 1;
        const avail = [...modalContent.querySelectorAll('.jd-dur-chip')].map(b => parseInt(b.dataset.val, 10)).filter(Boolean).sort((x, y) => x - y);
        if (!avail.length) return;
        const pick = avail.find(d => d >= trip) || avail[avail.length - 1];
        try { localStorage.setItem('jd_trip_dates', JSON.stringify({ dep: depIso, ret: retIso, msgPick: pick, msgTrip: trip })); } catch (e) {}
        const btn = modalContent.querySelector(`.jd-dur-chip[data-val="${pick}"]`);
        if (btn) btn.click(); // 클릭 → 재렌더 (아래 복원 로직이 메시지·캘린더 재표시)
      } });
      // 재렌더 복원: 저장된 판정 메시지 + 캘린더 펼침 유지
      try {
        const t = saved;
        if (t && t.msgPick && t.msgTrip) {
          const det = modalContent.querySelector('#pcTripPick');
          msg.style.display = 'block';
          if (t.msgPick >= t.msgTrip) { msg.style.color = '#0E7A47'; msg.innerHTML = t.msgTrip + '일 여행 — <b>' + t.msgPick + '일권' + (t.msgPick === t.msgTrip ? '이 딱 맞아요' : '으로 여유 있게 커버돼요') + '</b>'; }
          else { msg.style.color = '#935A00'; msg.innerHTML = t.msgTrip + '일 여행인데 최대 <b>' + t.msgPick + '일권</b>까지 있어요 — 추가 구매 조합을 추천해요'; }
          if (det) det.open = true;
        }
      } catch (e) {}
    })();
    modalContent.querySelectorAll('.jd-dur-chip').forEach(ch => {
      ch.addEventListener('click', () => {
        activeDuration = parseInt(ch.dataset.val);
        renderModalContent(carrierOptions);
      });
    });

    // 드롭다운 → 모던 선택 UI 변환
    enhanceOptionSelects(modalContent);

    // 바텀 탭 스위처 리스너
    const bottomTabHeaders = modalContent.querySelectorAll('.bottom-tab-header');
    bottomTabHeaders.forEach(th => {
      th.addEventListener('click', () => {
        bottomTabHeaders.forEach(h => h.classList.remove('active'));
        modalContent.querySelectorAll('.bottom-tab-content').forEach(c => c.classList.remove('active'));
        
        th.classList.add('active');
        const tabId = th.getAttribute('data-tab');
        document.getElementById('tab-' + tabId).classList.add('active');
      });
    });

    // 상세 모달 내 주의사항 탭 내용 동적 주입
    const tabPrecautionsInfo = document.getElementById('tab-precautions-info');
    if (tabPrecautionsInfo) {
      const customPrecs = getCustomPrecautions(activeCarrier.country, activeCarrier.carrier, activeCarrier.activation, activeCarrier.validity);
      let precHTML = `<div style="font-size:0.8rem; line-height:1.6; display:flex; flex-direction:column; gap:10px;">`;
      customPrecs.forEach(p => {
        let bgStyle = 'background: rgba(255, 255, 255, 0.01); border: 1px solid var(--border-color);';
        if (p.includes('⚠️') || p.includes('🚨') || p.includes('실명 인증') || p.includes('예약')) {
          bgStyle = 'background: rgba(217, 119, 6, 0.02); border: 1px solid rgba(217, 119, 6, 0.1);';
        }
        precHTML += `
          <div style="padding: 10px 12px; ${bgStyle} border-radius: var(--radius-sm); color: var(--text-muted);">
            ${p}
          </div>
        `;
      });
      precHTML += `</div>`;
      tabPrecautionsInfo.innerHTML = precHTML;
    }

    // 모달 우측 '장바구니 담기' 및 '즉시 구매하기' 버튼 리스너 연동
    const addToCartBtn = document.getElementById('addToCartBtn');
    const buyNowBtn = document.getElementById('buyNowBtn');
    
    addToCartBtn.addEventListener('click', () => {
      const existingIndex = cart.findIndex(item => 
        item.product.country === activeCarrier.country && 
        item.product.carrier === activeCarrier.carrier &&
        item.plan.service_type === activePlan.service_type &&
        item.plan.data_limit === activePlan.data_limit &&
        item.plan.duration === activePlan.duration
      );
      
      if (existingIndex > -1) {
        cart[existingIndex].quantity = Math.min(10, cart[existingIndex].quantity + activeQuantity);
      } else {
        cart.push({
          id: Date.now() + Math.random().toString(36).substr(2, 5),
          product: activeCarrier,
          plan: activePlan,
          quantity: activeQuantity,
          addon: false
        });
      }
      
      saveCart();
      closeModal();
      openCartDrawer();
    });

    buyNowBtn.addEventListener('click', () => {
      const instantItem = {
        id: 'instant-' + Date.now(),
        product: activeCarrier,
        plan: activePlan,
        quantity: activeQuantity,
        addon: false
      };
      openCheckoutFlow([instantItem]); // Buy Flow v3: 직행
    });

    const detailDeviceCheckLink = document.getElementById('detailDeviceCheckLink');
    if (detailDeviceCheckLink) {
      detailDeviceCheckLink.addEventListener('click', (e) => {
        e.preventDefault();
        openDeviceModal();
      });
    }

    // 수량 조절 버튼 리스너 연동
    const qtyMinus = document.getElementById('qtyMinus');
    const qtyPlus = document.getElementById('qtyPlus');
    
    qtyMinus.addEventListener('click', () => {
      if (activeQuantity > 1) {
        activeQuantity -= 1;
        renderModalContent(carrierOptions);
      }
    });
    
    qtyPlus.addEventListener('click', () => {
      if (activeQuantity < 10) {
        activeQuantity += 1;
        renderModalContent(carrierOptions);
      }
    });
  }

  // 12.45 국가/통신사별 맞춤형 실시간 주의사항 및 스펙 정보 반환 함수
  // 리드타임 정책 (2026-07-14 확정): 개통희망일 지정 상품 = 최소 2일 전 주문,
  // 미주·유럽은 시차로 현지 날짜가 어긋날 수 있어 최소 3일 전 주문 (모바일과 동일 정책)
  const LONG_LEAD_REGIONS = ['미국','캐나다','멕시코','북미','하와이','남미','브라질','아르헨티나','페루','칠레','유럽','영국','프랑스','독일','이탈리아','스페인','포르투갈','스위스','네덜란드','벨기에','오스트리아','체코','헝가리','폴란드','크로아티아','그리스','북유럽','동유럽','아이슬란드','튀르키예','터키','보다폰ES'];
  function isLongLeadCountry(name) {
    const c = String(name || '');
    return LONG_LEAD_REGIONS.some(k => c.includes(k));
  }
  function leadDaysFor(countryName) {
    return isLongLeadCountry(countryName) ? 3 : 2;
  }
  // 오늘 주문 기준 가장 빠른 개통 가능일 계산 (동적 캘린더 안내)
  function earliestActivationInfo(countryName) {
    const days = leadDaysFor(countryName);
    const d = new Date();
    d.setDate(d.getDate() + days);
    const yo = ['일','월','화','수','목','금','토'][d.getDay()];
    const pad = n => String(n).padStart(2, '0');
    return {
      days,
      label: `${d.getMonth() + 1}/${d.getDate()}(${yo})`,
      iso: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    };
  }
  // 카드용 칩: 국가 그룹(g.carriers)의 activation을 종합해 구매 타이밍 칩 반환 (모바일과 동일 정책)
  function activationChip(acts, countryName) {
    const arr = Array.isArray(acts) ? acts : [acts];
    const has = s => arr.some(a => String(a || '').includes(s));
    const all = s => arr.length > 0 && arr.every(a => String(a || '').includes(s));
    if (all('즉시 개통')) return all('발급 즉시') ? '발급 즉시 시작' : '설치 즉시 시작';
    if (all('희망일')) return isLongLeadCountry(countryName) ? '최소 3일 전 주문' : '최소 2일 전 주문';
    if (has('즉시 개통') || has('희망일')) return '구매 타이밍 확인';
    if (has('개통문자')) return '도착 후 문자 개통';
    return '';
  }
  // 카드 세 번째 스펙 칩: 치명 타이밍 = 경고색 텍스트 / 개통문자 = 안내색 / 없으면 'QR 즉시 발송'
  function actChipHtml(g) {
    const txt = activationChip((g.carriers || []).map(c => (c && c.activation) || ''), g.country);
    if (!txt) return '<span class="card-spec-item">QR 즉시 발송</span>';
    if (txt.includes('문자')) return `<span class="card-spec-item info">${txt}</span>`;
    return `<span class="card-spec-item warn">${txt}</span>`;
  }
  function leadTimeBadge(lead) {
    return `<div style="display:inline-block;background:var(--jd-danger-bg,#FEF0F1);color:var(--jd-danger-deep,#C22733);font-size:0.8125rem;font-weight:700;padding:6px 12px;border-radius:8px;margin-bottom:4px;">출국 ${lead} 전까지 주문해 주세요</div>`;
  }
  function getCustomPrecautions(country, carrier, activation, validity) {
    const list = [];
    const normalizedCountry = country.toLowerCase();
    const normalizedCarrier = carrier.toLowerCase();
    const actStr = String(activation || '');
    const isWishDate = actStr.includes('희망일');

    // 0. 주문 타이밍 배지 — 개통희망일 지정 상품에만 (activation 필드 기반, 국가 뭉뚱그림 금지)
    //    오늘 기준 "가장 빠른 개통 가능일"을 실제 날짜로 계산해 보여줌
    if (isWishDate) {
      const ea = earliestActivationInfo(country);
      list.push(leadTimeBadge(`최소 ${ea.days}일`) + `<strong>개통 희망일 지정 상품</strong> — 오늘 주문하면 <strong>${ea.label}부터</strong> 개통일로 지정할 수 있어요.${ea.days === 3 ? ' 미주·유럽은 시차로 하루 더 여유가 필요합니다.' : ''} 개통일 등록은 구매 후 케어 안내로 도와드립니다.`);
    } else if (actStr.includes('발급 즉시')) {
      // 2026-11-04 데이터 정합: QR 생성 순간 사용기간이 시작되는 상품(보다폰ES·호주 보다폰·AT&T·레바라)
      list.push("<strong>QR 발급 즉시 사용기간 시작:</strong> 발급하기를 누르는 순간부터 기간이 흘러요 — 결제 후 받는 발급 링크에서 <strong>출발일에 맞춰 자동 발급</strong>을 예약하거나, 출발 직전에 발급하세요.");
    } else if (actStr.includes('즉시 개통')) {
      list.push("<strong>QR 설치(스캔) 즉시 사용기간 시작:</strong> 미리 사두는 건 괜찮지만, 설치는 출발 당일이나 현지 도착 후에 해 주세요.");
    } else if (normalizedCountry.includes('괌') || normalizedCountry.includes('사이판')) {
      list.push("<strong>현지 도착 후 개통 문자로 시작:</strong> 도착해서 개통 문자가 발송되는 시점부터 사용일이 카운트돼요 — 미리 구매해 두셔도 기간이 줄지 않습니다.");
    }

    // 0.5 유효기간 경고 — "구매일/발급일로부터 N일" 상품
    //     (2026-07-18 사장님 확정: 희망일 지정 상품은 유효기간 표기 제거 — 지정일 개통이라 무의미. 7/14 이중표시 지시를 대체.
    //      단 개통일 지정 캘린더의 유효기간 상한 로직은 유지)
    const vm = String(validity || '').match(/(구매일|발급일)로부터\s*(\d+)일/);
    if (vm && !isWishDate) {
      const vDays = parseInt(vm[2], 10);
      if (vDays <= 15) {
        list.push(`<strong>${vm[1]}로부터 ${vDays}일 안에 현지 개통 필수:</strong> 기간이 지나면 사용할 수 없어요 — 출국 ${vDays}일 전 이내에 구매하세요.${isWishDate ? ` 개통 희망일도 ${vm[1]}로부터 ${vDays}일 안쪽으로 지정해야 합니다.` : ''}`);
      } else {
        list.push(`<strong>유효기간:</strong> ${vm[1]}로부터 ${vDays}일 내 현지 개통 — 여행 ${vDays}일 전 이내 구매를 권장해요.`);
      }
    }

    // 5. 국가별/통신사별 상세 맞춤 특이사항 (크롤링 및 매칭)
    if (normalizedCountry.includes('일본')) {
      if (normalizedCarrier.includes('소프트뱅크')) {
        list.push("<strong>소프트뱅크 사용량 집계 지연:</strong> 사용량 조회는 가능하지만 현지 통신사 집계 특성상 최대 1~2일 지연 반영될 수 있습니다.");
      } else if (normalizedCarrier.includes('도코모')) {
        list.push("<strong>도코모 APN 수동 설정:</strong> 자동 연결 실패 시 셀룰러 네트워크 설정에서 APN(spmode.ne.jp)을 수동 등록해야 개통됩니다.");
      }
    }
    
    if (normalizedCountry.includes('베트남')) {
      list.push("<strong>베트남 시간 기준 일일 리셋:</strong> 매일 23:00(베트남 시간 기준)에 일일 사용 용량이 자동 리셋/초기화됩니다.");
      list.push("<strong>비엣텔망 수동 고정:</strong> 신호 연결 시 속도가 느린 Vietnamobile로 자동 지정되는 경우, 셀룰러 설정에서 수동으로 'Viettel'망을 강제 고정해 주세요.");
    }

    if (normalizedCountry.includes('대만') && normalizedCarrier.trim() === 'chunghwa') {   // 11/28 CMI 만 — 공급사 이심은 실명 등록 불필요(사장님)
      list.push("<strong>실명 등록(KYC) 필수:</strong> 대만 법에 따라 여권으로 실명 등록을 마쳐야 데이터가 연결돼요. 출국 전 <b>global.cmlink.com/en/real-name</b> 에서 미리 하거나, 현지에서 받은 문자 링크로 등록해 주세요.");
    }

    if (normalizedCountry.includes('홍콩') && normalizedCarrier.includes('cmhk')) {   // 11/28 CMI(CMLink) 실명 등록
      list.push("<strong>홍콩 실명 등록 필수:</strong> 홍콩 법에 따라 홍콩에서 쓰려면 여권으로 실명 등록을 마쳐야 데이터가 연결돼요. 출국 전 <b>global.cmlink.com/en/real-name</b> 에서 미리 하거나, 현지에서 받은 문자 링크로 등록해 주세요. (마카오·중국에서만 쓰면 필요 없어요)");
    }


    if (normalizedCountry.includes('러시아') && normalizedCarrier.trim() === 'vimpelcom(beeline)') {   // 12/1 러시아 로밍망만 — 2025-10 부터 외국 유심·이심 24시간 차단
      list.push("<strong>도착 후 24시간 데이터 제한:</strong> 러시아 현지 정책상 해외 이심이 현지 통신망에 처음 연결된 뒤 24시간 동안 데이터가 안 될 수 있어요. 24시간이 지난 뒤에도 연결되지 않는 경우가 있어요. 기다리는 동안 이심을 지우거나 통신사를 직접 바꾸지 마세요.");
    }

    if (normalizedCountry.includes('미국') || normalizedCountry.includes('캐나다') || normalizedCountry.includes('괌') || normalizedCountry.includes('사이판')) {
      list.push("<strong>단말기 컨트리락 해제 확인:</strong> 컨트리락이 해제된 공기계에서만 해외 eSIM 사용이 가능하므로 출국 전 통신사에 락 해제 여부를 확인하세요.");
    }

    if (normalizedCountry.includes('몰디브')) {
      list.push("<strong>eSIM 프로필 삭제 절대 금지:</strong> 몰디브 디라구(Dhiraagu) 이심은 삭제할 경우 재등록이 기술적으로 차단되오니 절대 임의 삭제하지 마세요.");
      list.push("<strong>통화/문자 한도:</strong> 20GB 요금제(통화 150분/문자 150건), 30GB 요금제(통화 300분/문자 300건) 무료 제공");
      list.push("<strong>번호/사용량 조회:</strong> 다이얼러에서 *2# 입력 후 통화 시 번호가 확인되며, 727 번호로 'myusage'라고 문자를 보내 잔량을 체크할 수 있습니다.");
    }

    if (normalizedCountry.includes('몽골')) {
      list.push("<strong>통화 및 수신 전용 SMS:</strong> 요금제별 현지 무료 통화(10분~150분) 발신이 제공되며, SMS는 수신만 가능합니다 (발신 불가).");
      list.push("<strong>잔여 데이터 조회:</strong> 다이얼러에서 *1411# 입력 후 통화 버튼을 누르시면 문자로 실시간 사용량이 회신됩니다.");
    }

    if (normalizedCountry.includes('유럽')) {
      list.push("<strong>국경 통과 이동 시 재부팅:</strong> 유럽 다국가 횡단 중 국가 경계에서 신호가 끊길 경우 기기를 재부팅하시면 로컬 로밍 파트너망으로 자동 갱신됩니다.");
    }

    if (normalizedCountry.includes('한국') || normalizedCountry.includes('대한민국')) {
      list.push("<strong>QR 스캔 즉시 일수 카운트:</strong> 국내에서 등록/QR 스캔을 완료하는 즉시 사용 기한이 차감되므로 출국 시나 사용 개시일에 등록해 주세요.");
    }

    if (normalizedCountry.includes('인도')) {
      list.push("<strong>주(State) 이동 시 재부팅:</strong> 주 경계를 넘으며 망이 불안정해질 경우 기기 재부팅 또는 비행기 모드 활성화를 해주시기 바랍니다.");
    }

    if (normalizedCountry.includes('글로벌') || normalizedCountry.includes('복수국가') || normalizedCountry.includes('남미') || normalizedCountry.includes('중동') || normalizedCountry.includes('아프리카')) {
      list.push("<strong>다국가 환승 시 대처법:</strong> 국가 경유 시 5~10초간 비행기 모드를 켰다 켜거나 단말기를 종료 후 재부팅하여 파트너 로밍망을 다시 잡도록 하세요.");
    }

    // 6. 유럽 특수 통신사 매칭 (오렌지스페인, 오렌지프랑스)
    //    (2026-11-04) 보다폰 통신사명 규칙 삭제 — 유럽 로밍(그리스 Vodafone/Wind 등) 25그룹에 '즉시 개통' 경고가 오탐 발동했음.
    //    개통 시점은 상품 데이터 activation('QR 발급/설치 즉시 개통')이 정본 — 위 0번 분기가 처리.

    if (normalizedCarrier.includes('오렌지스페인') || normalizedCarrier.includes('orange스페인')) {
      list.push("<strong>개통 예약형 상품 (Orange):</strong> 개통 예약은 구매 후 케어 안내에 따라 진행됩니다.");
    }

    if (normalizedCarrier.includes('오렌지프랑스') || normalizedCarrier.includes('orange프랑스')) {
      list.push("<strong>한국 무료 발신 혜택:</strong> 요금제에 따라 한국 발신 통화(30분~120분) 및 국제문자(200건~1000건)가 무료 탑재되어 있습니다.");
      list.push("<strong>번호 및 잔량 조회:</strong> 현지에서 다이얼 <code>225</code>를 누르고 통화 버튼 클릭 시 번호와 잔량이 즉시 문자로 전송됩니다.");
      list.push("<strong>500GB 장기 요금제 실명인증:</strong> 90일 상품은 30일 이내에 수신되는 링크를 통해 여권 인증을 거쳐야 회선이 유지됩니다.");
    }

    // (2026-11-04) 쓰리(Three) 통신사명 규칙 삭제 — 위탁 시절 산물, 현 카탈로그에 해당 상품 없음. 개통 시점은 activation 데이터가 정본.

    return list;
  }

  // 12.5 주의사항 팝업 모달 제어 함수
  // ── 💰 PC 결제 쿠폰 (2026-07-17) — 회원 쿠폰 조회·적용. 원가권(type:'cost')은 단일 상품 결제에서만 동적 계산 ──
  var PC_COST_FX = { CNY: 231, HKD: 200, KRW: 1 }; // 정본: tools/pricing_constants.mjs (값 변경 시 동반 갱신)
  var JD_COST_MARKUP = 1.06;
  function pcCouponValue(c, base) {
    if (!c) return 0;
    if (c.type !== 'cost') return Math.min(c.rate ? Math.floor(base * Number(c.rate) / 1000) * 10 : (Number(c.amount) || 0), base);   // rate = 정률 쿠폰(%) (2026-12-29)
    if (!checkoutItems || checkoutItems.length !== 1) return 0;      // 원가권은 단일 상품만
    var it = checkoutItems[0];
    var fx = PC_COST_FX[it.plan.unit];
    if (!fx) return 0;                                                // 환율 미확정 통화 차단
    var qty = it.quantity || 1;
    var esimTotal = Math.round(it.plan.final_price + (qty - 1) * it.plan.final_price * 0.9);
    var cost = it.plan.original_price * fx * JD_COST_MARKUP * qty;
    var friendPay = Math.ceil((cost + 30) / 0.967 / 10) * 10;
    return Math.max(0, Math.min(esimTotal - friendPay, base));
  }
  function applyPcCoupon(idx) {
    var usable = window._pcUsableCoupons || [];
    window._pcCoupon = idx >= 0 ? usable[idx] : null;
    var base = window._pcBasePrice || 0;
    var disc = pcCouponValue(window._pcCoupon, base);
    var finalP = Math.max(0, base - disc);
    paySubmitBtn.setAttribute('data-price', finalP);
    paySubmitBtn.textContent = finalP.toLocaleString() + '원 결제하기' + (disc ? ' (쿠폰 -' + disc.toLocaleString() + ')' : '');
  }
  function loadPcCoupons(orderTotal) {
    var box = document.getElementById('pcCouponBox');
    if (!box) {
      var ess = document.getElementById('ckEssentials');
      if (!ess) return;
      box = document.createElement('div');
      box.id = 'pcCouponBox';
      ess.parentNode.insertBefore(box, ess);
    }
    box.innerHTML = '';
    var token = '';
    try { token = localStorage.getItem('jd_member_token') || ''; } catch (e) {}
    if (!token) {
      box.innerHTML = '<a href="login.html?return=' + encodeURIComponent('index.html') + '" target="_blank" rel="noopener" style="display:block;margin:10px 0 2px;padding:11px 13px;border-radius:11px;border:1.5px dashed rgba(242,117,31,0.45);background:rgba(249,115,22,0.05);font-size:0.82rem;font-weight:800;color:var(--accent);text-decoration:none;text-align:left;">쿠폰이 있으신가요? 로그인하면 자동으로 적용돼요</a>';
      return;
    }
    fetch('https://jdisim-proxy.vercel.app/api/member', { method: 'POST', headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ action: 'me' }) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j) return;
        var today = new Date().toISOString().slice(0, 10);
        var usable = (j.coupons || []).filter(function (c) { return !c.used && (!c.expires || c.expires >= today) && (!c.min_order || orderTotal >= c.min_order); });
        if (!usable.length) return;
        window._pcUsableCoupons = usable;
        var html = '<div style="margin:10px 0 2px;padding:12px 14px;border-radius:12px;border:1.5px dashed rgba(242,117,31,0.45);background:rgba(249,115,22,0.05);text-align:left;">'
          + '<div style="font-size:0.8rem;font-weight:800;color:var(--accent);margin-bottom:6px;">쿠폰 적용</div>'
          + usable.slice(0, 3).map(function (c, i) {
              var v = pcCouponValue(c, orderTotal);
              var lab = c.type === 'cost' ? (v > 0 ? '-' + v.toLocaleString() + '원 (원가 적용)' : (checkoutItems.length !== 1 ? '단일 상품 결제에서만' : '이 상품 적용불가')) : (c.rate ? Number(c.rate) + '% 할인 (-' + v.toLocaleString() + '원)' : '-' + Number(c.amount).toLocaleString() + '원');
              return '<label style="display:flex;align-items:center;gap:8px;padding:5px 0;cursor:pointer;font-size:0.84rem;font-weight:700;color:var(--text-main);"><input type="radio" name="pcCoupon" value="' + i + '" style="width:17px;height:17px;accent-color:#F2751F;"><span style="flex:1;">' + String(c.name).replace(/</g, '&lt;') + ' <b style="color:var(--accent);">' + lab + '</b></span></label>';
            }).join('')
          + '<label style="display:flex;align-items:center;gap:8px;padding:5px 0;cursor:pointer;font-size:0.84rem;font-weight:700;color:var(--text-muted);"><input type="radio" name="pcCoupon" value="-1" checked style="width:17px;height:17px;accent-color:#F2751F;"><span>적용 안 함</span></label></div>';
        box.innerHTML = html;
        box.querySelectorAll('input[name="pcCoupon"]').forEach(function (r) {
          r.addEventListener('change', function () { applyPcCoupon(parseInt(this.value, 10)); });
        });
      }).catch(function () {});
  }

  function showPrecautionModalForItems(items) {
    checkoutItems = items;
    
    const countries = [...new Set(items.map(item => item.product.country))];
    const carriers = [...new Set(items.map(item => item.product.carrier))];
    
    let html = '';

    // [0] 선택 상품 스펙 요약 (구매 직전 최종 확인)
    const totalQty = items.reduce((s, it) => s + (it.quantity || 1), 0);
    // 결제창 data-price(L1775)와 동일 공식: 1개 정가 + 2개째부터 10% 동반인 할인 (+애드온). 최종확인 총액이 실제 결제액과 일치하도록.
    const totalPrice = items.reduce((s, it) => {
      const bp = it.plan.final_price;
      let ip = Math.round(bp + ((it.quantity || 1) - 1) * bp * 0.9);
      if (it.addon) ip += 1900;
      return s + ip;
    }, 0);
    // 간결화(2026-07-16): 고객이 실제로 읽는 건 "뭘 얼마에 사는가"뿐 — 핵심만 크게, 세부는 전부 접힌 아코디언으로
    const specRows = items.map(it => `
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px dashed var(--border-color); gap: 12px;">
        <span style="font-weight: 800; color: var(--text-main); font-size: 1rem;">${it.product.country} <span style="font-weight:600;color:var(--text-muted);font-size:0.85rem;">${window.cleanCarrierName ? window.cleanCarrierName(it.product.carrier) : it.product.carrier}</span></span>
        <span style="color: var(--text-main); font-weight: 800; font-size: 0.98rem; white-space: nowrap;">${it.plan.data_limit} · ${it.plan.duration}일${(it.quantity || 1) > 1 ? ' × ' + it.quantity : ''}</span>
      </div>`).join('');
    html += `
      <div style="background: var(--accent-light); border: 1px solid rgba(242,117,31,0.25); border-radius: 14px; padding: 18px 20px; margin-bottom: 8px;">
        ${specRows}
        <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 14px;">
          <span style="font-weight: 800; font-size: 0.9rem; color: var(--text-muted);">총 ${totalQty}개 결제 금액</span>
          <span style="color: var(--accent); font-weight: 900; font-size: 1.45rem;">${totalPrice.toLocaleString()}원</span>
        </div>
      </div>
      <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 10px;">
        <div style="display:flex;align-items:center;gap:10px;background:var(--bg-tertiary);border:1px solid var(--border-color);border-radius:12px;padding:12px 14px;font-size:0.92rem;font-weight:800;color:var(--text-main);">결제하면 QR이 카카오톡·문자로 자동 발송돼요</div>
        <div style="display:flex;align-items:center;gap:10px;background:var(--bg-tertiary);border:1px solid var(--border-color);border-radius:12px;padding:12px 14px;font-size:0.92rem;font-weight:800;color:var(--text-main);">발급 전엔 100% 환불 · 발급 후엔 환불 불가</div>
      </div>
    `;

    // [0.5] 상품 스펙 아코디언 (선택창에서 이동해 온 상세 스펙)
    const specItems = items.map(it => {
      const pr = it.product;
      const rows = [
        ['망 접속/속도', `${pr.network_type} (${pr.network_speed})`],
        ['데이터 리셋', pr.reset_data || '-'],
        ['전화/문자', `전화 ${pr.calls} · 문자 ${pr.sms}`],
        ['핫스팟', pr.hotspot === '가능' ? '지원 가능' : (pr.hotspot ? '지원 불가' : '-')],
        ['개통 기준', pr.activation || '-'],
        ['소진 후 속도', it.plan.low_speed || (window.jdLowSpeed && window.jdLowSpeed(it.plan.product_code)) || '소진 후 차단'],
        ['APN', pr.apn || '자동 설정'],
        ['유효 기간', pr.validity || '-']
      ].map(([l, v]) => `<div style="display:flex; justify-content:space-between; gap:12px; padding:6px 0; border-bottom:1px dashed var(--border-color); font-size:0.8rem;"><span style="color:var(--text-dim); flex-shrink:0;">${l}</span><span style="color:var(--text-main); font-weight:600; text-align:right;">${v}</span></div>`).join('');
      return `<div style="margin-bottom:10px;"><div style="font-weight:800; font-size:0.85rem; color:var(--text-main); margin-bottom:4px;">${pr.country} · ${pr.carrier}</div>${rows}</div>`;
    }).join('');
    html += `
      <div class="prec-accordion-item">
        <div class="prec-accordion-header">
          <span>상품 스펙 한눈에 보기</span>
          <span class="arrow">▼</span>
        </div>
        <div class="prec-accordion-content">${specItems}</div>
      </div>
    `;

    // EID 아코디언 (간결화: 기본 접힘 — 제목만 보이고 탭하면 펼침)
    html += `
      <div class="prec-accordion-item">
        <div class="prec-accordion-header">
          <span>내 기기 eSIM 지원 여부 확인</span>
          <span class="arrow">▼</span>
        </div>
        <div class="prec-accordion-content">
          <div style="display: flex; flex-direction: column; gap: 6px;">
            <div>• <strong>확인 방법:</strong> 키패드에 <code>*#06#</code>을 입력하여 <strong>32자리 EID 번호</strong>가 표시되는지 확인</div>
            <div>• <strong>지원 불가 모델:</strong> EID 항목이 없는 단말기 및 중국/홍콩/마카오 구매 아이폰</div>
          </div>
        </div>
      </div>
    `;

    // 교환/환불 아코디언 (간결화: 기본 접힘 — 핵심 한 줄은 위 스트립에 이미 노출)
    html += `
      <div class="prec-accordion-item">
        <div class="prec-accordion-header">
          <span>교환·환불 및 긴급 기술지원 규정</span>
          <span class="arrow">▼</span>
        </div>
        <div class="prec-accordion-content">
          <div style="display: flex; flex-direction: column; gap: 6px;">
            <div>• <strong>단순 변심:</strong> 디지털 상품 특성상 QR코드 이메일 발송 즉시 취소/환불 불가</div>
            <div>• <strong>현지 장애 발생:</strong> <u>eSIM 프로필을 절대 지우지 마시고</u> 24시간 카카오 고객센터로 우선 기술지원 접수</div>
            <div>• <strong>환불 보장:</strong> 카카오 고객센터 접수 후 문제 미해결 시 100% 전액 즉시 환불 처리</div>
          </div>
        </div>
      </div>
    `;

    // 국가/통신사별 전용 안내 아코디언 (있을 경우만 노출)
    let combinedPrecs = [];
    items.forEach(item => {
      const precs = getCustomPrecautions(item.product.country, item.product.carrier, item.product.activation, item.product.validity);
      precs.forEach(p => {
        if (!combinedPrecs.includes(p)) {
          combinedPrecs.push(p);
        }
      });
    });

    if (combinedPrecs.length > 0) {
      let customPrecsHTML = '';
      combinedPrecs.forEach(p => {
        customPrecsHTML += `
          <li style="margin-bottom: 8px; font-size: 0.82rem; color: var(--text-main); line-height: 1.6; list-style-type: none; position: relative; padding-left: 14px;">
            <span style="position: absolute; left: 0; color: var(--accent-warning); font-weight: bold;">•</span> ${p}
          </li>
        `;
      });

      const label = countries.length > 1 ? "선택 상품들" : `${countries[0]} / ${carriers[0]}`;
      html += `
        <div class="prec-accordion-item warning-item active">
          <div class="prec-accordion-header" style="color: var(--accent-warning);">
            <span>[${label}] 필수 확인사항</span>
            <span class="arrow">▼</span>
          </div>
          <div class="prec-accordion-content">
            <ul style="margin: 0; padding: 0; display: flex; flex-direction: column;">
              ${customPrecsHTML}
            </ul>
          </div>
        </div>
      `;
    }

    const precautionContent = document.getElementById('precautionContent');
    precautionContent.innerHTML = html;

    // 아코디언 접고 펼치기 리스너 바인딩
    const accordionHeaders = precautionContent.querySelectorAll('.prec-accordion-header');
    accordionHeaders.forEach(header => {
      header.addEventListener('click', () => {
        const item = header.parentElement;
        item.classList.toggle('active');
      });
    });

    // 모달 초기화
    precautionAgreeCheck.checked = false;
    precautionConfirmBtn.disabled = true;
    precautionConfirmBtn.style.opacity = '0.5';
    precautionConfirmBtn.style.cursor = 'not-allowed';

    // 팝업 열기
    precautionModal.classList.add('active');
  }

  function closePrecautionModal() {
    precautionModal.classList.remove('active');
  }

  // 13. 모달 닫기
  function closeModal() {
    if (window.__globeSearch) {
      window.__globeSearch = false;
      const si = document.getElementById('storeSearchInput');
      if (si) si.value = '';
      searchQuery = '';
      renderGrid();
    }
    productModal.classList.remove('active');
    productModal.classList.remove('anchored');
    document.querySelectorAll('.jd-spotlight').forEach(el => el.classList.remove('jd-spotlight'));
    window.__modalAnchor = null;
    document.body.style.overflow = 'auto'; // 스크롤 복구
    if (history.state && history.state.modal) history.back(); // 히스토리 정리
  }

  // 14. 결제 입력창 열기
  function openCheckoutFlow(items) {
    if (window.resetConsent) window.resetConsent(); // 결제창 열 때마다 동의 초기화
    closeModal();
    closeCartDrawer();
    
    checkoutItems = items;
    if (checkoutNameInput) checkoutNameInput.value = '';
    checkoutEmailInput.value = '';
    checkoutPhoneInput.value = '';
    
    // 개통 희망일 입력 박스 초기화 및 활성화 여부 제어
    // activation 필드 기반 판정 (원가표 정본): '입력한 개통희망일에 개통' 상품만 날짜 지정 필요
    // 리드타임: 일반 최소 2일 / 미주·유럽 최소 3일 — date picker min으로 강제
    let requiresActivationDate = false;
    let checkoutLeadDays = 2;
    let leadCountry = '';
    let validityCapDays = 0; // "구매일/발급일로부터 N일" 상품의 개통일 상한 (0 = 제한 없음)
    items.forEach(item => {
      const act = String(item.product.activation || '');
      if (act.includes('희망일')) {
        requiresActivationDate = true;
        const d = leadDaysFor(item.product.country);
        if (d > checkoutLeadDays || !leadCountry) { checkoutLeadDays = Math.max(checkoutLeadDays, d); leadCountry = item.product.country; }
        const vm = String(item.product.validity || '').match(/(구매일|발급일)로부터\s*(\d+)일/);
        if (vm) {
          const vd = parseInt(vm[2], 10);
          if (!validityCapDays || vd < validityCapDays) validityCapDays = vd;
        }
      }
    });

    const activationDateHint = document.getElementById('activationDateHint');
    if (requiresActivationDate) {
      checkoutActivationDateGroup.style.display = 'block';
      checkoutActivationDate.required = true;
      checkoutActivationDate.value = '';
      const ea = earliestActivationInfo(checkoutLeadDays === 3 ? '미국' : leadCountry);
      checkoutActivationDate.min = ea.iso;
      let capHtml = '';
      if (validityCapDays) {
        // 유효기간 상한: 오늘 + N일까지만 개통일 지정 가능
        const cap = new Date(); cap.setDate(cap.getDate() + validityCapDays);
        const pad = n => String(n).padStart(2, '0');
        checkoutActivationDate.max = `${cap.getFullYear()}-${pad(cap.getMonth() + 1)}-${pad(cap.getDate())}`;
        capHtml = ` 이 상품은 유효기간이 있어 개통일을 <strong style="color:#b91c1c;">${cap.getMonth() + 1}/${cap.getDate()}까지</strong>만 지정할 수 있어요.`;
      } else {
        checkoutActivationDate.removeAttribute('max');
      }
      if (activationDateHint) {
        activationDateHint.innerHTML = `오늘 주문 기준 가장 빠른 개통일은 <strong style="color:#F2751F;">${ea.label}</strong>이에요 — ${ea.days === 3 ? '미주·유럽은 시차 때문에 개통 준비에 <strong>최소 3일</strong>' : '개통 준비에 <strong>최소 2일</strong>'}이 필요해요.${capHtml}`;
        activationDateHint.style.display = 'block';
      }
    } else {
      checkoutActivationDateGroup.style.display = 'none';
      checkoutActivationDate.required = false;
      checkoutActivationDate.value = '';
      checkoutActivationDate.removeAttribute('min');
      checkoutActivationDate.removeAttribute('max');
      if (activationDateHint) { activationDateHint.style.display = 'none'; activationDateHint.innerHTML = ''; }
    }
    
    // Render checking out items
    checkoutItemsList.innerHTML = '';
    let totalCartPrice = 0;
    
    items.forEach(item => {
      const basePrice = item.plan.final_price;
      // Joint purchase discount (1st unit full, 2nd+ units 10% off)
      let itemPrice = Math.round(basePrice + (item.quantity - 1) * basePrice * 0.9);
      if (item.addon) {
        itemPrice += 1900;
      }
      totalCartPrice += itemPrice;
      
      const row = document.createElement('div');
      row.className = 'checkout-item-row';
      row.innerHTML = `
        <div>
          <div class="checkout-item-name">${window.jdCountryLabel(item.product.country)} eSIM</div>
          <div class="checkout-item-sub">
            ${item.product.carrier} | ${item.plan.data_limit} / ${item.plan.duration}일
          </div>
        </div>
        <div class="checkout-item-qty-price">
          ${item.quantity}개<br>
          <span style="font-size: 0.8rem; font-weight: normal; color: var(--text-muted);">${itemPrice.toLocaleString()}원</span>
        </div>
      `;
      checkoutItemsList.appendChild(row);
    });
    
    checkoutStepInput.style.display = 'block';
    checkoutStepReceipt.style.display = 'none';
    
    paySubmitBtn.setAttribute('data-price', totalCartPrice);
    paySubmitBtn.textContent = `${totalCartPrice.toLocaleString()}원 결제하기`;

    // Buy Flow v3: 핵심 스트립 2줄 + 세부(EID·환불) 접힘 — 아이템 리스트 바로 아래 (멱등 주입)
    let ess = document.getElementById('ckEssentials');
    if (!ess) {
      ess = document.createElement('div');
      ess.id = 'ckEssentials';
      checkoutItemsList.parentNode.insertBefore(ess, checkoutItemsList.nextSibling);
    }
    ess.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:7px;margin:12px 0 2px;">
        <div style="display:flex;align-items:center;gap:9px;background:var(--bg-tertiary);border:1px solid var(--border-color);border-radius:11px;padding:11px 13px;font-size:0.88rem;font-weight:800;color:var(--text-main);text-align:left;">결제하면 QR이 카카오톡·문자로 자동 발송돼요</div>
        <div style="display:flex;align-items:center;gap:9px;background:var(--bg-tertiary);border:1px solid var(--border-color);border-radius:11px;padding:11px 13px;font-size:0.88rem;font-weight:800;color:var(--text-main);text-align:left;">발급 전엔 100% 환불 · 발급 후엔 환불 불가</div>
      </div>
      <details style="margin-top:8px;text-align:left;"><summary style="cursor:pointer;font-size:0.78rem;font-weight:700;color:var(--text-muted);padding:4px 0;">내 기기 eSIM 지원 확인 · 환불 규정 자세히</summary>
        <div style="font-size:0.78rem;color:var(--text-muted);line-height:1.7;padding:8px 2px 2px;">
          • <strong>기종 확인:</strong> 키패드에 <code>*#06#</code> 입력 시 32자리 EID가 보여야 사용 가능 (중국/홍콩/마카오 구매 아이폰 불가)<br>
          • <strong>단순 변심:</strong> QR 발송 후 취소·환불 불가 · <strong>프로필 삭제 시 재설치 불가</strong><br>
          • <strong>현지 장애:</strong> 프로필을 지우지 말고 24시간 카톡 상담 접수 — 미해결 시 100% 환불 (<a href="refund.html" target="_blank" rel="noopener" style="color:var(--accent);font-weight:800;">환불 규정 전문</a>)
        </div>
      </details>`;

    // 💰 쿠폰 (2026-07-17): ckEssentials 생성 이후에 호출해야 박스가 그 위에 삽입됨
    window._pcBasePrice = totalCartPrice;
    window._pcCoupon = null;
    loadPcCoupons(totalCartPrice);

    // 📲 기종 진단 (2026-07-17): 결제 전 자기 폰을 직접 클릭해 지원 여부 확인 — jd-devices.js 공용 위젯
    try {
      const essForDc = document.getElementById('ckEssentials');
      if (essForDc && window.jdRenderDeviceCheck) {
        let dcBox = document.getElementById('pcDeviceCheck');
        if (!dcBox) { dcBox = document.createElement('div'); dcBox.id = 'pcDeviceCheck'; }
        essForDc.insertAdjacentElement('afterend', dcBox);
        window.jdRenderDeviceCheck(dcBox);
      }
    } catch (e) {}

    // 결제창 국가별 맞춤형 스펙/주의사항 카드 동적 렌더링
    const checkoutPrecautionCard = document.getElementById('checkoutPrecautionCard');
    const checkoutPrecautionList = document.getElementById('checkoutPrecautionList');
    if (checkoutPrecautionCard && checkoutPrecautionList) {
      let combinedPrecs = [];
      items.forEach(item => {
        const precs = getCustomPrecautions(item.product.country, item.product.carrier, item.product.activation, item.product.validity);
        precs.forEach(p => {
          if (!combinedPrecs.includes(p)) combinedPrecs.push(p);
        });
      });
      
      if (combinedPrecs.length > 0) {
        let precHTML = '';
        combinedPrecs.forEach(p => {
          precHTML += `<li style="margin-bottom: 6px;">${p}</li>`;
        });
        checkoutPrecautionList.innerHTML = precHTML;
        checkoutPrecautionCard.style.display = 'block';
      } else {
        checkoutPrecautionCard.style.display = 'none';
      }
    }

    checkoutModal.classList.add('active');
  }

  // 15. 결제 모달 닫기
  function closeCheckout() {
    checkoutModal.classList.remove('active');
  }

  // 15.5 결제 통합 시작 처리 (포트원 카카오페이 무료 테스트 연동)
  function startPaymentProcess() {
    const consentCheck = document.getElementById('consentAgreeCheck');
    if (consentCheck && !consentCheck.checked) {
      alert('약관 및 결제 동의에 체크해 주셔야 결제를 진행할 수 있습니다.');
      return;
    }
    const buyerName = checkoutNameInput ? checkoutNameInput.value.trim() : '';
    const email = checkoutEmailInput.value.trim();
    const phone = checkoutPhoneInput.value.trim();
    
    if (!buyerName) {
      alert('수령인 이름을 입력해 주세요. 주문 조회에 사용됩니다.');
      return;
    }
    if (!email || !phone) {
      alert('이메일 주소와 휴대폰 번호를 모두 입력해 주셔야 이심 QR코드를 정확하게 발송해 드릴 수 있어요.');
      return;
    }
    
    if (!email.includes('@')) {
      alert('이메일 형식이 올바르지 않습니다. 혹시 오타가 없는지 한 번만 확인해 주세요!');
      return;
    }

    // 개통희망일 지정 유효성 검사 (리드타임 min 미달 선택도 차단)
    if (checkoutActivationDate.required) {
      if (!checkoutActivationDate.value) {
        alert('개통 희망일 지정 상품이 담겨 있어요. 현지 개통을 위해 개통 희망일을 지정해 주세요.');
        return;
      }
      if (checkoutActivationDate.min && checkoutActivationDate.value < checkoutActivationDate.min) {
        const [y, m, d] = checkoutActivationDate.min.split('-').map(Number);
        alert(`개통 준비 기간이 필요해 가장 빠른 개통 가능일은 ${m}월 ${d}일입니다.\n개통 희망일을 다시 선택해 주세요.\n(미주·유럽은 시차로 최소 3일, 그 외 지역은 최소 2일 전 주문이 필요해요)`);
        return;
      }
      if (checkoutActivationDate.max && checkoutActivationDate.value > checkoutActivationDate.max) {
        const [y2, m2, d2] = checkoutActivationDate.max.split('-').map(Number);
        alert(`이 상품은 유효기간이 있어 ${m2}월 ${d2}일까지만 개통일로 지정할 수 있습니다.\n(구매/발급일로부터 유효기간 안에 개통해야 하는 상품이에요)\n여행이 그보다 늦다면 출국에 더 가까운 날짜에 구매해 주세요.`);
        return;
      }
    }

    const priceVal = parseInt(paySubmitBtn.getAttribute('data-price'));
    
    let paymentName = '';
    if (checkoutItems.length === 1) {
      const first = checkoutItems[0];
      paymentName = `${first.product.country} eSIM (${first.plan.data_limit}/${first.plan.duration}일)`;
    } else {
      const first = checkoutItems[0];
      paymentName = `${first.product.country} eSIM 외 ${checkoutItems.length - 1}건`;
    }

    const randNum = Math.floor(1000 + Math.random() * 9000);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const orderCode = `ESIM-${dateStr}-${randNum}`;

    // 2026-12-30 토스페이(직접 연동) — 새 창에서 결제하고, 끝나면 서버(토스에 직접 확인)에 결제됐는지 물은 뒤 주문을 마친다
    if (window.selectedPayMethod === 'tosspay' && window.__tossReady === true) {
      const tossCode = `ESIM-${dateStr}-${randNum}-${Date.now().toString(36)}`;   // 토스 주문번호는 영원히 겹치면 안 됨
      const ORDER_API = 'https://jdisim-proxy.vercel.app/api/order';
      const win = window.open('about:blank', 'jdTossPay', 'width=480,height=760');   // 누른 순간 열어야 팝업 차단에 안 걸림
      if (!win) { alert('팝업이 차단됐어요.\n주소창 오른쪽의 팝업 차단을 풀고 다시 눌러 주세요.'); return; }
      let done = false, timer = null;
      const stop = () => { if (timer) { clearInterval(timer); timer = null; } window.removeEventListener('message', onMsg); };
      const check = (last) => fetch(ORDER_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tosspay: { status: tossCode } }) })
        .then(r => r.json()).then(j => {
          if (done) return;
          if (j && j.paid) { done = true; stop(); try { win.close(); } catch (e) {} submitPayment(tossCode, priceVal); }
          else if (j && j.test) { done = true; stop(); try { win.close(); } catch (e) {} alert('테스트 결제예요. 실제 주문으로 처리되지 않아요.'); }
          else if (last) { done = true; stop(); alert('결제가 완료되지 않았어요.\n결제하셨다면 잠시 뒤 카카오 알림톡으로 발급 링크가 와요.'); }
        }).catch(() => {});
      function onMsg(ev) { if (ev.origin === location.origin && ev.data && ev.data.jdToss && ev.data.orderNo === tossCode) { if (ev.data.cancel) { done = true; stop(); try { win.close(); } catch (e) {} } else check(false); } }
      window.addEventListener('message', onMsg);
      fetch(ORDER_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tosspay: { create: {
        orderNo: tossCode, amount: priceVal, orderName: paymentName, ret: 'pc',
        custom: {
          sku: checkoutItems[0].plan.product_code, qty: checkoutItems[0].quantity || checkoutItems[0].qty || 1,
          items: checkoutItems.map(it => ({ sku: it.plan.product_code, qty: it.quantity || it.qty || 1 })).slice(0, 10),
          name: buyerName, phone: phone, email: email, amount: priceVal
        }
      } } }) }).then(r => r.json()).then(j => {
        if (!j || !j.checkoutPage) { stop(); try { win.close(); } catch (e) {} alert('토스페이 결제창을 열지 못했어요. ' + ((j && j.error) || '') + '\n카카오페이로 결제하거나 잠시 후 다시 시도해 주세요.'); return; }
        try { sessionStorage.setItem('jd_toss_no', tossCode); } catch (e) {}
        win.location.href = j.checkoutPage;
        let n = 0;
        timer = setInterval(() => {      // 창이 닫혔거나(손님이 닫음) 3초마다 결제됐는지 확인 — 최대 20분
          if (done) return stop();
          let closed = false; try { closed = win.closed; } catch (e) {}
          if (closed) { clearInterval(timer); timer = null; setTimeout(() => check(true), 1200); return; }
          if (++n > 400) { stop(); return; }
          if (n % 2 === 0) check(false);
        }, 1500);
      }).catch(() => { stop(); try { win.close(); } catch (e) {} alert('토스페이 결제창을 열지 못했어요.\n네트워크 확인 후 다시 시도해 주세요.'); });
      return;
    }

    if (window.IMP) {
      // 선택된 결제 수단에 따라 PG 분기 (카카오페이 / 신용·체크카드)
      const method = window.selectedPayMethod || 'kakaopay';
      const pgProvider = method === 'card' ? CARD_PG_PROVIDER : PORTONE_PG_PROVIDER;

      // Check if PortOne V2 parameters are present in env
      if (window.PortOne && PORTONE_STORE_ID) {
        // 카카오페이 채널 = EASY_PAY / 카드는 실채널 키가 있을 때만 (2026-08-11 실결제 개시)
        const v2Card = method === 'card' && PORTONE_CARD_CHANNEL_KEY;
        const cardTest = !!(v2Card && PORTONE_CARD_TEST);
        // 카드사 심사 기간: 테스트 결제창 — 손님이 실제 주문으로 착각하지 않게 열기 전에 한 번 알림
        if (cardTest && !confirm("카드 결제는 지금 카드사 심사 중인 테스트 결제예요.\n결제창은 열리지만 주문은 접수되지 않아요. 구매는 카카오페이로 해 주세요.\n\n테스트 결제창을 열까요?")) return;
        window.PortOne.requestPayment({
          storeId: PORTONE_STORE_ID,
          channelKey: v2Card ? PORTONE_CARD_CHANNEL_KEY : PORTONE_CHANNEL_KEY,
          paymentId: v2Card ? orderCode.replace(/[^A-Za-z0-9]/g, '').slice(0, 32) : orderCode,   // 한국결제네트웍스: 영문·숫자 32자 이하만
          orderName: paymentName,
          totalAmount: priceVal,
          currency: "CURRENCY_KRW",
          payMethod: v2Card ? "CARD" : "EASY_PAY",
          customer: {
            email: email,
            phoneNumber: phone
          },
          // G1 (2026-07-17): 웹훅 자동발주용 주문 내용 탑재 — 서버(order.js)가 sku·수량·기대금액을 교차검증
          customData: JSON.stringify({
            sku: checkoutItems[0].plan.product_code,
            qty: checkoutItems[0].quantity || checkoutItems[0].qty || 1,   // 2026-12-25 장바구니 수량 칸 이름은 quantity — qty 로 읽어 늘 1 로 가던 문제 수정
            items: checkoutItems.map(it => ({ sku: it.plan.product_code, qty: it.quantity || it.qty || 1 })).slice(0, 10),
            name: buyerName, phone: phone, email: email, amount: priceVal
          })
        }).then(function (rsp) {
          if (rsp.code != null) {
            // 실결제 모드 — 결제 없이 주문이 생기면 안 되므로 가상결제 우회 없음
            alert(`결제가 완료되지 않았습니다.\n사유: ${rsp.message}`);
          } else if (cardTest) {
            alert("카드 결제는 아직 심사 중이라 테스트로만 처리됐어요.\n주문은 접수되지 않았습니다. 카카오페이로 다시 결제해 주세요.");   // 테스트 채널 결제 — 주문을 만들지 않음(서버도 발급으로 안 넘김)
          } else {
            submitPayment(orderCode, priceVal);
          }
        });
      } else if (window.IMP) {
        window.IMP.request_pay({
          pg: pgProvider,
          pay_method: "card",
          merchant_uid: orderCode,
          name: paymentName,
          amount: priceVal,
          buyer_email: email,
          buyer_tel: phone
        }, function (rsp) {
          if (rsp.success) {
            window.lastImpUid = rsp.imp_uid; // 서버 결제 검증용 실제 결제 ID
            submitPayment(orderCode, priceVal);
          } else {
            // 실결제 모드 — V1 폴백에서도 가상결제 우회 없음 (결제 없이 주문 금지)
            alert(`결제가 완료되지 않았습니다.\n사유: ${rsp.error_msg || '알 수 없음'}\n\n페이지를 새로고침한 뒤 다시 시도해 주세요.`);
          }
        });
      } else if (PORTONE_STORE_ID) {
        alert('결제 모듈을 불러오지 못했어요.\n네트워크 확인 후 새로고침하고 다시 시도해 주세요.'); // 실결제 모드 — 가상 결제 금지
      } else {
        alert('결제 모듈을 불러오지 못했어요.\n네트워크 확인 후 새로고침하고 다시 시도해 주세요.');
      }
    } else if (PORTONE_STORE_ID) {
      alert('결제 모듈을 불러오지 못했어요.\n네트워크 확인 후 새로고침하고 다시 시도해 주세요.'); // 실결제 모드 — 가상 결제 금지
    } else {
      alert('결제 모듈을 불러오지 못했어요.\n네트워크 확인 후 새로고침하고 다시 시도해 주세요.');
    }
  }

  // 16. 결제 완료 처리 및 가상 영수증 출력
  
  // [PlayAuto Sync] Vercel Serverless Webhook Trigger
  function triggerVercelWebhook(orderData) {
    // 🧪 사이트(jdisim.co.kr) 주문은 서버에 '테스트 수집'만 한다 — 실제 발주(공급사) API는 호출하지 않는다.
    //    관리자 EMP 화면에 🧪 테스트로 표시됨. (실제 발급은 네이버 스마트스토어 주문만 — collector→공급사)
    try {
      fetch('https://jdisim-proxy.vercel.app/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteorder: {
          orderCode: orderData.orderCode,
          buyerName: orderData.buyerName,
          phone: orderData.phone,
          email: orderData.email,
          totalPrice: orderData.totalPrice,
          items: (orderData.items || []).map(function (it) {
            return { optionName: it.optionName, productName: (it.country || '') + ' ' + (it.carrier || ''),
              productCode: it.productCode, country: it.country, quantity: it.quantity };
          })
        } })
      })
      .then(function (res) { return res.json(); })
      .then(function (data) { console.log('[사이트 테스트 주문 수집]', data); })
      .catch(function (err) { console.warn('[사이트 테스트 주문 수집 실패]', err.message); });
    } catch (e) {}
  }


  // 🧳 국가별 여행 준비물 & 알아두면 좋은 이슈 (결제 완료 화면용)
  const TRAVEL_TIPS = {
    '일본': { power: '100V · A타입 (돼지코 어댑터)', items: ['A타입(돼지코) 어댑터 — 한국 충전기 대부분 프리볼트라 어댑터만 있으면 OK', '동전 지갑 — 현금·동전 사용이 아직 많아요', '교통카드(스이카)는 아이폰 지갑에서 바로 발급 가능'], issues: ['액상형 전자담배(니코틴)는 반입 제한 — 궐련형(아이코스류)은 사용 가능', '길거리 흡연 금지 구역이 많아요 — 지정 흡연소 이용', '무비자 90일 — Visit Japan Web을 미리 작성하면 입국 심사가 빨라요'] },
    '베트남': { power: '220V · 한국 플러그 대부분 그대로 사용', items: ['모기 기피제', '얇은 긴팔 — 실내 냉방이 강해요', '소액 현금(동) — 시장·로컬 식당용'], issues: ['전자담배 반입·사용 전면 금지(2025년~) — 적발 시 처벌', '이동은 그랩(Grab) 앱이 필수 — 미리 설치하세요', '무비자 45일 — 여권 유효기간 6개월 이상 필수'] },
    '태국': { power: '220V · 한국 플러그 대부분 그대로 사용', items: ['자외선 차단제', '사원 방문용 무릎 덮는 하의', '모기 기피제'], issues: ['전자담배 반입·소지 금지 — 벌금·처벌 사례가 많아요', '왕실 관련 언행은 법적 처벌 대상 — 주의', '무비자 입국이지만 디지털 입국카드(TDAC)를 출국 전 온라인으로 작성해야 해요'] },
    '대만': { power: '110V · A타입 (돼지코 어댑터)', items: ['A타입 어댑터', '접이식 우산 — 스콜성 비가 잦아요', '교통은 이지카드 하나로 해결'], issues: ['전자담배 전면 금지(2023년~)', '지하철 안 음식물 섭취 금지 — 벌금'] },
    '필리핀': { power: '220V · 한국 플러그 대부분 호환', items: ['모기 기피제', '방수팩 — 섬·액티비티용'], issues: ['전자담배는 성인 1인 소량만 반입 가능', '야간 이동 시 소지품 주의'] },
    '싱가포르': { power: '230V · G타입(영국식) 어댑터 필수', items: ['G타입 어댑터', '얇은 겉옷 — 실내 냉방이 아주 강해요'], issues: ['껌 반입 금지 · 전자담배 소지 벌금', '무단횡단·쓰레기 투기 벌금 — 엄격해요', '입국 3일 전부터 SG 입국카드(SG Arrival Card) 온라인 제출 필수'] },
    '홍콩': { power: '220V · G타입(영국식) 어댑터 필수', items: ['G타입 어댑터', '교통·결제는 옥토퍼스 카드(모바일 발급 가능)'], issues: ['전자담배 반입 금지(2022년~)', '지하철 안 음식물 섭취 금지'] },
    '마카오': { power: '220V · G타입(영국식) 어댑터 필수', items: ['G타입 어댑터'], issues: ['카지노는 만 21세부터 입장 가능'] },
    '중국': { power: '220V · 대부분 사용 가능 (멀티어댑터 권장)', items: ['멀티 어댑터', '알리페이/위챗페이 미리 설정 — 현금보다 QR결제가 보편'], issues: ['구글·카톡·인스타가 현지에서 차단되지만, 이 로밍 eSIM은 그대로 사용 가능해요', '비자 정책이 자주 바뀌어요 — 출국 전 무비자 시행 여부를 꼭 확인하세요'] },
    '미국': { power: '120V · A/B타입 (돼지코 어댑터)', items: ['A타입 어댑터', '팁용 소액권 현금'], issues: ['팁 문화 15~20% — 식당·택시 필수', 'ESTA 사전 승인 필수 — 최소 출국 72시간 전에 신청하세요'] },
    '괌': { power: '120V · A/B타입 (돼지코 어댑터)', items: ['A타입 어댑터', '자외선 차단제'], issues: ['이심은 현지 도착 후 개통 문자로 시작 — 미리 사도 기간이 줄지 않아요'] },
    '사이판': { power: '120V · A/B타입 (돼지코 어댑터)', items: ['A타입 어댑터', '자외선 차단제'], issues: ['이심은 현지 도착 후 개통 문자로 시작 — 미리 사도 기간이 줄지 않아요'] },
    '말레이시아': { power: '240V · G타입(영국식) 어댑터 필수', items: ['G타입 어댑터'], issues: ['실내 냉방이 강해 얇은 겉옷 추천'] },
    '인도네시아': { power: '230V · 한국 플러그 대부분 호환', items: ['모기 기피제', '자외선 차단제'], issues: ['발리 입도 시 관광세 납부(온라인 사전 결제 가능)', '발리는 도착비자(VOA) — e-VOA로 미리 신청하면 줄이 짧아요'] },
    '호주': { power: '230V · I타입 어댑터 필수', items: ['I타입 어댑터', '자외선 차단제 — 자외선이 매우 강해요'], issues: ['입국 시 음식물·동식물 신고 엄격 — 라면 스프도 신고 대상', '전자담배는 반입 규제가 엄격해요', 'ETA(전자여행허가)를 앱으로 사전 신청해야 해요'] },
    '오렌지프랑스': { power: '230V · 한국 플러그 대부분 호환', items: ['크로스백 — 앞으로 메세요'], issues: ['관광지 소매치기 주의 — 특히 지하철·에펠탑 인근'] },
    '오렌지스페인': { power: '230V · 한국 플러그 대부분 호환', items: ['크로스백 — 앞으로 메세요'], issues: ['관광지 소매치기 주의'] },
    '보다폰스페인': { power: '230V · 한국 플러그 대부분 호환', items: ['크로스백 — 앞으로 메세요'], issues: ['관광지 소매치기 주의'] },
    '쓰리(THREE)': { power: '230V · G타입(영국식) 어댑터 필수', items: ['G타입 어댑터', '우산 또는 방수 자켓'], issues: ['교통은 컨택리스 카드 태그가 가장 편해요'] }
  };

  function buildTravelTipsHTML(country) {
    const t = TRAVEL_TIPS[country];
    const li = arr => arr.map(x => `<div style="display:flex;gap:8px;padding:5px 0;font-size:0.76rem;line-height:1.55;color:#334155;"><span style="flex-shrink:0;width:4.5px;height:4.5px;border-radius:50%;background:#F97316;margin-top:7px;"></span><span>${x}</span></div>`).join('');
    const box = (title, inner, open) => `
      <details ${open ? 'open' : ''} style="background:#fff;border:1px solid #eef2f7;border-radius:14px;margin-top:9px;overflow:hidden;width:100%;">
        <summary style="list-style:none;display:flex;align-items:center;gap:8px;padding:12px 14px;font-size:0.8rem;font-weight:800;color:#0f172a;cursor:pointer;-webkit-tap-highlight-color:transparent;">${title}<span style="margin-left:auto;color:#94a3b8;font-size:0.7rem;font-weight:700;">펼치기</span></summary>
        <div style="padding:2px 14px 12px;">${inner}</div>
      </details>`;
    let html = '';
    if (t) {
      html += box(`${country} 여행 준비물`,
        `<div style="font-size:0.72rem;font-weight:800;color:#F2751F;padding:3px 0 4px;">${t.power}</div>` + li(t.items), false);
      if (t.issues && t.issues.length) {
        html += box(`${country}, 이건 알고 가세요`, li(t.issues), false);
      }
    }
    html += box('모든 여행 공통',
      li(['보조배터리는 위탁수하물 금지 — 반드시 기내 가방에!', '여권 유효기간 6개월 이상 남았는지 확인', 'QR 도착 전 eSIM 지원 기종인지 한 번 더 확인(*#06# → EID)']), false);
    return html;
  }

  function submitPayment(orderCode, finalPriceVal) {
    // 쿠폰 사용 확정 마킹 (서버 지갑 검증 — 이중 사용 차단). 실차감은 data-price에 이미 반영됨
    if (window._pcCoupon) {
      try {
        fetch('https://jdisim-proxy.vercel.app/api/member', { method: 'POST', headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + (localStorage.getItem('jd_member_token') || '') },
          body: JSON.stringify({ action: 'use_coupon', code: window._pcCoupon.code, order_total: window._pcBasePrice || finalPriceVal, mid: orderCode }) }).catch(function(){});
      } catch (e) {}
      window._pcCoupon = null;
    }
    const buyerName = checkoutNameInput ? checkoutNameInput.value.trim() : '';
    const email = checkoutEmailInput.value.trim();
    const phone = checkoutPhoneInput.value.trim();
    const activationDateVal = checkoutActivationDate.value;
    
    // 주문 내역 로컬 스토리지 저장
    const newOrder = {
      orderCode: orderCode,
      buyerName: buyerName,
      date: new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }),
      email: email,
      phone: phone,
      totalPrice: finalPriceVal,
      activationDate: activationDateVal || '',
      items: checkoutItems.map(item => {
        
        // 데이터 용량 추정(내 여행 사용량 표시용) — 정규식으로 GB/MB 일반 파싱 (T-011)
        const planLimitStr = item.plan.data_limit;
        let totalBytes;
        if (String(planLimitStr).includes('무제한')) {
          totalBytes = 100 * 1024 * 1024 * 1024; // 무제한은 100GB로 취급
        } else {
          const mm = String(planLimitStr).match(/(\d+(?:\.\d+)?)\s*(GB|MB)/i);
          if (mm) {
            const mul = /mb/i.test(mm[2]) ? 1024 * 1024 : 1024 * 1024 * 1024;
            totalBytes = Math.round(parseFloat(mm[1]) * mul);
          } else {
            totalBytes = 10 * 1024 * 1024 * 1024; // 파싱 불가 시 기본 10GB
          }
        }
        
        const prodCode = item.plan.product_code || 'LS2026-eSIM-00000';
        const duration = item.plan.duration;
        const lookupKey = `${prodCode}_${duration}`;
        
        // 옵션코드(옵션명) 조회
        let optionName = (window.OPTION_CODES_MAP && window.OPTION_CODES_MAP[lookupKey]);
        if (!optionName) {
          const exactCarrier = (window.FULL_CARRIER_MAP && window.FULL_CARRIER_MAP[prodCode]) || item.product.carrier;
          if (prodCode.startsWith('LS2026-eSIM-031')) {
            optionName = `SGT_아시아 3개국_${item.plan.data_limit}_${duration}일`;
          } else {
            optionName = `${item.product.country}_${exactCarrier}_${item.plan.data_limit}_${duration}일`;
          }
        }
        
        return {
          country: item.product.country,
          carrier: item.product.carrier,
          planLimit: item.plan.data_limit,
          planDuration: item.plan.duration,
          productCode: prodCode,
          optionName: optionName, // 사용일수 옵션명 (예: JSX_일본소프트뱅크_매일5GB_01일)
          quantity: item.quantity,
          addon: item.addon || false,
          iccid: '',
          totalBytes: totalBytes,
          usedBytes: 0
        };
      })
    };
    
    let savedOrders = JSON.parse(localStorage.getItem('esim_orders') || '[]');
    savedOrders.unshift(newOrder);
    localStorage.setItem('esim_orders', JSON.stringify(savedOrders));
    triggerVercelWebhook(newOrder);
    
    // 플레이오토 EMP 주문 수집 API 연동 페이로드 모의 콘솔 로깅
    if (typeof logPlayAutoSyncPayload === 'function') {
      logPlayAutoSyncPayload(newOrder);
    }

    receiptItemsContainer.innerHTML = '';
    
    checkoutItems.forEach(item => {
      const basePrice = item.plan.final_price;
      let itemPrice = Math.round(basePrice + (item.quantity - 1) * basePrice * 0.9);
      if (item.addon) {
        itemPrice += 1900;
      }
      
      const card = document.createElement('div');
      card.className = 'receipt-item-card';
      
      card.innerHTML = `
        <div class="receipt-item-header">
          <div class="receipt-item-title">${window.jdCountryLabel(item.product.country)} eSIM</div>
          <div class="receipt-item-code">${item.quantity}개 · ${itemPrice.toLocaleString()}원</div>
        </div>
        <div style="font-size:0.8rem;color:var(--text-muted);padding:6px 2px 2px;">${item.plan.data_limit || ''} / ${item.days || item.plan.duration || ''}일</div>
      `;
      receiptItemsContainer.appendChild(card);
    });
    
    document.getElementById('receiptEmail').textContent = email;
    document.getElementById('receiptOrderNum').textContent = orderCode;
    document.getElementById('receiptPrice').textContent = `${finalPriceVal.toLocaleString()}원`;
    
    // Clear cart if this was a cart checkout
    const isInstantCheckout = checkoutItems.length > 0 && checkoutItems[0].id.toString().startsWith('instant-');
    if (!isInstantCheckout) {
      cart = [];
      saveCart();
    }
    
    checkoutStepInput.style.display = 'none';
    checkoutStepReceipt.style.display = 'block';

    // 🎫 발급 링크 CTA (서버 연동 전엔 이 기기 테스트 주문으로 흐름 체험)
    const tipsBox0 = document.getElementById('receiptTravelTips');
    if (tipsBox0) {
      tipsBox0.insertAdjacentHTML('beforebegin', `
        <div style="display:flex;gap:10px;margin-top:18px;">
          ${[['카카오톡으로','발급 링크 도착'],['원하는 때','링크에서 발급'],['현지 도착 후','로밍 켜면 개통']].map((s,i)=>`
          <div style="flex:1;background:var(--jd-gray-50);border:1px solid var(--jd-gray-200);border-radius:12px;padding:13px 8px;text-align:center;">
            <div style="font-size:0.75rem;font-weight:700;color:var(--jd-brand-700);">STEP ${i+1}</div>
            <div style="font-size:0.75rem;font-weight:500;color:var(--text-muted);margin-top:5px;">${s[0]}</div>
            <div style="font-size:0.8125rem;font-weight:700;color:var(--text-main);margin-top:2px;">${s[1]}</div>
          </div>`).join('')}
        </div>
        <a href="issue.html?local=${encodeURIComponent(orderCode)}" target="_blank" rel="noopener"
           style="display:block;text-align:center;margin-top:14px;padding:15px;border-radius:12px;background:var(--jd-brand-500);color:#fff;font-weight:700;font-size:0.9375rem;text-decoration:none;">지금 QR 발급받기</a>
        <div style="font-size:0.74rem;color:var(--text-muted);text-align:center;margin-top:8px;">같은 링크가 카카오톡 알림톡으로도 발송돼요</div>`);
    }

    // 🧳 해당 국가 여행 준비물·이슈 드롭다운 채우기
    const tipsBox = document.getElementById('receiptTravelTips');
    if (tipsBox && checkoutItems.length) {
      const firstCountry = checkoutItems[0].country || (checkoutItems[0].product && checkoutItems[0].product.country) || '';
      tipsBox.innerHTML = buildTravelTipsHTML(firstCountry);
    }
    
    let successMsg = `결제가 완료됐어요.\n카카오톡으로 eSIM 발급 링크를 보내드려요. 링크에서 원하시는 시점에 발급하시면 됩니다.`;
    const requiresActivation = checkoutActivationDate.required && checkoutActivationDate.value;
    if (requiresActivation) {
      successMsg = `예약 결제가 완료됐어요.\n입력하신 이메일(${email})로 안내 메일이 발송되었습니다.\n(지정하신 개통일 [${checkoutActivationDate.value}]에 맞춰 현지망 활성화가 순차 진행됩니다.)`;
    }
    
    successMsg += `\n\n구매하신 내역은 우측 상단의 [주문 조회] 메뉴에서 입력하신 정보(${email} / ${phone})로 언제든지 다시 확인하실 수 있습니다.`;
    
    setTimeout(() => {
      alert(successMsg);
    }, 100);
  }

  function completeCheckoutFlow() {
    closeCheckout();
  }

  // 18. 리뷰 아코디언/더보기 토글 로직
  function initReviewToggles() {
    const reviewCards = document.querySelectorAll('.review-card');
    reviewCards.forEach(card => {
      const textElem = card.querySelector('.review-text');
      if (!textElem) return;
      
      // 글자 수가 100자 이상일 때만 더보기 버튼 동적 노출
      const fullText = textElem.textContent.trim();
      if (fullText.length > 100) {
        const toggleBtn = document.createElement('button');
        toggleBtn.className = 'review-toggle-btn';
        toggleBtn.innerHTML = '더보기 ▾';
        
        // 텍스트 엘리먼트 바로 뒤에 버튼 삽입
        textElem.parentNode.insertBefore(toggleBtn, textElem.nextSibling);
        
        toggleBtn.addEventListener('click', () => {
          const isExpanded = card.classList.contains('expanded');
          if (isExpanded) {
            card.classList.remove('expanded');
            toggleBtn.innerHTML = '더보기 ▾';
            // 접었을 때 해당 리뷰 카드가 화면 밖으로 나가지 않도록 살짝 스크롤 포커싱
            card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          } else {
            card.classList.add('expanded');
            toggleBtn.innerHTML = '접기 ▴';
          }
        });
      }
    });
  }

    // eSIM 기종 호환성 기기 정보 데이터베이스 (구조화 매핑 - 글로벌 전체 서칭 통합판)
  const DIAG_BRAND_MODELS = (window.JD_DEVICES || {}); // 기종 DB 정본은 jd-devices.js — 2026-07-17 추출(중복 제거)
  // 자가진단 관련 DOM
  const deviceModal = document.getElementById('deviceModal');
  const deviceModalCloseBtn = document.getElementById('deviceModalCloseBtn');
  const diagBrandSelect = document.getElementById('diagBrandSelect');
  const diagModelSelect = document.getElementById('diagModelSelect');
  const diagResultPanel = document.getElementById('diagResultPanel');

  function openDeviceModal() {
    deviceModal.classList.add('active');
    document.body.style.overflow = 'hidden';
    
    // Reset forms
    diagBrandSelect.value = "";
    diagModelSelect.innerHTML = '<option value="" disabled selected>기종 선택</option>';
    diagModelSelect.disabled = true;
    diagResultPanel.innerHTML = '';
    diagResultPanel.style.display = 'none';
  }

  function closeDeviceModal() {
    deviceModal.classList.remove('active');
    if (!productModal.classList.contains('active') && !checkoutModal.classList.contains('active') && !cartDrawerOverlay.classList.contains('active')) {
      document.body.style.overflow = '';
    }
  }

  function handleDiagBrandChange() {
    const brand = diagBrandSelect.value;
    diagModelSelect.innerHTML = '';
    diagResultPanel.style.display = 'none';
    diagResultPanel.innerHTML = '';

    if (!brand) {
      diagModelSelect.innerHTML = '<option value="" disabled selected>기종 선택</option>';
      diagModelSelect.disabled = true;
      return;
    }

    const models = DIAG_BRAND_MODELS[brand] || [];
    
    // Add default option
    const defaultOpt = document.createElement('option');
    defaultOpt.value = "";
    defaultOpt.disabled = true;
    defaultOpt.selected = true;
    defaultOpt.textContent = "기종 선택";
    diagModelSelect.appendChild(defaultOpt);

    // Populate dropdown
    models.forEach((model, index) => {
      const opt = document.createElement('option');
      opt.value = index;
      opt.textContent = model.name;
      diagModelSelect.appendChild(opt);
    });

    diagModelSelect.disabled = false;
  }

  function handleDiagModelChange() {
    const brand = diagBrandSelect.value;
    const modelIndex = diagModelSelect.value;
    if (!brand || modelIndex === "") return;

    const model = DIAG_BRAND_MODELS[brand][modelIndex];
    if (!model) return;

    renderDiagResult(model);
  }

  function renderDiagResult(device) {
    diagResultPanel.className = 'diag-result-card';
    diagResultPanel.classList.add(`status-${device.status}`);

    let titleIcon = '';
    let titleText = 'eSIM 개통이 가능한 기기예요';
    let detailHTML = '이 단말기는 내부에 eSIM 모듈칩이 장착되어 있어, 구매 후 제공받으신 QR코드 스캔을 통해 즉시 현지 데이터망 사용이 가능한 요금제입니다. 안심하고 구매하세요!';

    if (device.status === 'warning') {
      titleIcon = '';
      titleText = 'eSIM 지원 여부 확인 대상 (해외·직구폰)';
      detailHTML = device.note || '해외 사양 단말기인 경우 모델에 따라 지원 여부가 상이할 수 있습니다. 구매 전에 반드시 다이얼러에서 *#06#를 입력하여 EID 항목이 뜨는지 확인하시고 구매해 주세요.';
    } else if (device.status === 'danger') {
      titleIcon = '';
      titleText = 'eSIM 이용이 불가능한 기기예요';
      detailHTML = device.note || '이 기종은 가상 eSIM 기능을 지원하는 하드웨어 칩이 내장되어 있지 않습니다. 이 요금제 구매 시 사용이 불가능하므로, 대신 <strong>인천공항 수령 유심(USIM)</strong> 또는 로밍 에그 상품을 권장합니다.';
    }

    detailHTML += `
      <div style="margin-top: 12px; padding-top: 10px; border-top: 1px dashed rgba(0,0,0,0.08); font-size: 0.72rem; color: var(--text-dim); display: flex; flex-direction: column; gap: 4px;">
        <div><strong>필수 체크 리스트:</strong></div>
        <div>• 컨트리락(락폰) 해제 필수: 기존 통신망 계약상 컨트리락이 걸려있는 기기는 이심 프로필 설치가 거부됩니다.</div>
        <div>• 듀얼 물리 유심 기종 미지원: 중국/홍콩 출시 아이폰 등 유심 트레이가 2개인 기종은 이심이 탑재되지 않습니다.</div>
      </div>
    `;

    diagResultPanel.innerHTML = `
      <div class="diag-result-title" style="font-size: 0.92rem; font-weight: 800; display: flex; align-items: center; gap: 6px; margin-bottom: 8px; text-align: left;">
        <span>${titleText}</span>
      </div>
      <div class="diag-result-desc" style="font-size: 0.78rem; line-height: 1.5; color: var(--text-muted); text-align: left;">
        ${detailHTML}
      </div>
    `;
    diagResultPanel.style.display = 'block';
  }

  function setupDeviceDiagnosticsListeners() {
    diagBrandSelect.addEventListener('change', handleDiagBrandChange);
    diagModelSelect.addEventListener('change', handleDiagModelChange);

    // Close modal bounds
    deviceModalCloseBtn.addEventListener('click', closeDeviceModal);
    deviceModal.addEventListener('click', (e) => {
      if (e.target === deviceModal) {
        closeDeviceModal();
      }
    });
  }

  // 19. eSIM 주문 내역 조회 및 마이 QR코드 렌더링 로직
  // 주문 조회: 서버 API가 있으면 서버에서, 없으면 이 기기의 구매 기록에서
  // 서버 주문조회 (T-016): 프록시 orders:index에서 email+phone 정확일치 조회 → 크로스기기에서도 내역 확인
  window.ORDERS_API = 'https://jdisim-proxy.vercel.app/api/order'; // GET ?email=&phone= → {orders:[...]}

  function handleOrderLookup() {
    const emailInput = document.getElementById('lookupEmail').value.trim();
    const phoneInput = document.getElementById('lookupPhone').value.trim();
    const resultsContainer = document.getElementById('orderLookupResults');

    if (!emailInput || !phoneInput) {
      alert('주문할 때 쓴 이메일(또는 이름)과 휴대폰 번호를 모두 입력해 주세요.');
      return;
    }
    const byName = !emailInput.includes('@');   // 2026-12-23: 이메일 없이 주문한 경우(실물 유심 등) 이름 + 휴대폰으로 조회
    if (byName && emailInput.length < 2) { alert('이름을 두 글자 이상 입력해 주세요.'); return; }

    const ne = emailInput.toLowerCase();
    const np = phoneInput.replace(/[^0-9]/g, '');
    const savedOrders = JSON.parse(localStorage.getItem('esim_orders') || '[]');
    const localMatched = savedOrders.filter(o => (byName ? (o.buyerName || '') === emailInput : (o.email || '').toLowerCase() === ne) && (o.phone || '').replace(/[^0-9]/g, '') === np);
    if (window.ORDERS_API) {
      resultsContainer.style.display = 'block';
      resultsContainer.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-muted);">조회 중...</div>';
      fetch(window.ORDERS_API + (byName ? '?name=' + encodeURIComponent(emailInput) : '?email=' + encodeURIComponent(ne)) + '&phone=' + encodeURIComponent(np))
        .then(r => { if (!r.ok) throw 0; return r.json(); })
        .then(d => {
          // 로컬(발급링크 등 풍부) 우선 + 서버(크로스기기)로 보충 — orderCode 중복 제거
          const seen = {};
          localMatched.forEach(o => { if (o.orderCode) seen[o.orderCode] = true; });
          const serverOnly = ((d && d.orders) || []).filter(o => o.orderCode && !seen[o.orderCode]);
          renderPcOrderCards(localMatched.concat(serverOnly));
        })
        .catch(() => renderPcOrderCards(localMatched)); // 서버 실패 시 로컬 폴백 (기존 동작 보존)
      return;
    }
    renderPcOrderCards(localMatched);
  }

  function jdUsimOrderCard(o) {
    var e = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
    var st = o.status === 'shipped' ? ['발송 완료', '#0E7A47'] : o.status === 'canceled' ? ['취소됨', '#8B95A1'] : ['배송 준비 중', '#935A00'];
    var inv = String(o.invoice || '').replace(/[^0-9]/g, ''), rc = /^https:\/\//.test(String(o.receiptUrl || '')) ? o.receiptUrl : '';
    var bt = 'display:block;text-align:center;padding:12px;border-radius:12px;font-weight:700;font-size:0.84375rem;text-decoration:none;margin-top:8px;';
    return '<div class="order-card" style="background:#fff;border:1px solid #E5E8EB;border-radius:14px;padding:16px;margin-bottom:12px;text-align:left;">'
      + '<div style="display:flex;justify-content:space-between;gap:8px;font-size:0.78rem;color:#6B7684;margin-bottom:8px;"><span style="word-break:break-all;">주문번호: ' + e(o.orderCode) + '</span><span style="color:' + st[1] + ';font-weight:700;white-space:nowrap;">' + st[0] + '</span></div>'
      + (o.items || []).map(function (it) { return '<div style="font-size:0.875rem;font-weight:600;color:#191F28;margin-bottom:4px;">' + e(it.productName) + ' (' + e(it.quantity || 1) + '장)</div>'; }).join('')
      + '<div style="font-size:0.8rem;color:#4E5968;margin-top:6px;">' + e(o.date) + ' · 결제 ' + Number(o.totalPrice || 0).toLocaleString() + '원 · 실물 유심(택배)</div>'
      + (inv ? '<div style="font-size:0.8rem;color:#4E5968;margin-top:6px;">CJ대한통운 송장 ' + e(inv) + '</div><a href="https://trace.cjlogistics.com/next/tracking.html?wblNo=' + e(inv) + '" target="_blank" rel="noopener" style="' + bt + 'background:#F1690D;color:#fff;">배송 조회</a>' : '')
      + (rc ? '<a href="' + e(rc) + '" target="_blank" rel="noopener" style="' + bt + 'background:#F2F4F6;color:#191F28;">결제 영수증 보기</a>' : '')
      + '</div>';
  }
  function renderPcOrderCards(matchedOrders) {
    const resultsContainer = document.getElementById('orderLookupResults');
    resultsContainer.style.display = 'block';
    if (!matchedOrders.length) {
      resultsContainer.innerHTML = `
        <div style="text-align: center; padding: 50px 20px; background: rgba(255, 255, 255, 0.02); border: 1px solid var(--border-color); border-radius: var(--radius-md); box-shadow: var(--shadow-sm);">
          
          <div style="font-weight: 800; color: var(--text-main); font-size: 1.05rem; margin-bottom: 8px;">일치하는 주문 내역이 없어요</div>
          <div style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.5; max-width: 400px; margin: 0 auto;">
            구매 시 입력하셨던 정보가 맞는지 다시 확인해 주세요. 특히 이메일 오타나 휴대폰 하이픈(-) 입력 여부에 유의해 주시기 바랍니다.
          </div>
        </div>`;
      return;
    }
    resultsContainer.innerHTML = matchedOrders.map(order => {
      if (order.usim) return jdUsimOrderCard(order);
      const it = (order.items && order.items[0]) || {};
      const lpa = it.lpa || ''; // ★ 실제 발급 데이터가 있을 때만 QR·설치 UI 노출
      const issued = !!lpa;
      const issueUrl = order.issueUrl || (order.issueToken ? ('issue.html?t=' + encodeURIComponent(order.issueToken)) : (order.orderCode ? ('issue.html?local=' + encodeURIComponent(order.orderCode)) : ''));
      return `
      <div style="background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 26px; margin-bottom: 16px; box-shadow: var(--shadow-md);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="font-size:0.8rem;color:var(--text-muted);font-weight:700;">주문번호 ${order.orderCode || ''}</span>
          <span style="font-size:0.72rem;font-weight:900;padding:5px 11px;border-radius:12px;${issued ? 'color:#15803d;background:rgba(34,197,94,0.1);' : 'color:#b45309;background:rgba(245,158,11,0.12);'}">${issued ? '발급 완료' : '발급 대기'}</span>
        </div>
        <div style="font-weight:800;font-size:0.98rem;color:var(--text-main);margin-bottom:14px;">${it.productName || order.productName || ''} ${it.quantity ? '(' + it.quantity + '개)' : ''}</div>
        ${issued ? `
        <div style="display:flex;gap:22px;align-items:center;flex-wrap:wrap;">
          <div style="background:#fff;border-radius:14px;padding:12px;box-shadow:0 8px 22px rgba(15,23,42,0.1);">
            <img src="https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(lpa)}" width="150" height="150" alt="eSIM QR" style="display:block;">
          </div>
          <div style="flex:1;min-width:240px;">
            ${it.iccid ? `<div style="font-size:0.76rem;color:var(--text-muted);font-family:monospace;margin-bottom:10px;">ICCID: ${it.iccid}</div>` : ''}
            <button class="action-btn" style="width:100%;margin-bottom:8px;" onclick="navigator.clipboard&&navigator.clipboard.writeText('${lpa}').then(()=>alert('설치 코드가 복사됐어요 — 폰의 설정 → 셀룰러 → eSIM 추가 → 세부사항 직접 입력에 붙여넣으세요'))">설치 코드 복사</button>
            ${issueUrl ? `<a href="${issueUrl}" target="_blank" rel="noopener" class="action-btn" style="display:block;text-align:center;width:100%;text-decoration:none;">발급 페이지 열기 (설치·사용량 확인)</a>` : ''}
            <div style="font-size:0.72rem;color:var(--text-muted);line-height:1.6;margin-top:10px;">폰 카메라로 위 QR을 스캔하거나, 발급 페이지를 폰에서 열면 탭 한 번 설치(iOS)도 가능해요.</div>
          </div>
        </div>`
        : (issueUrl ? `
        <a href="${issueUrl}" target="_blank" rel="noopener" class="action-btn" style="display:block;text-align:center;width:100%;text-decoration:none;background:var(--jd-brand-500);color:#fff;border:none;">지금 QR 발급받기</a>
        <div style="font-size:0.74rem;color:var(--text-muted);line-height:1.6;margin-top:10px;">발급 전에는 100% 환불 가능 · 발급 후 취소 불가 · 사용일은 현지 활성화부터 카운트돼요. 카카오톡으로 받으신 발급 링크와 동일한 페이지입니다.</div>`
        : `
        <div style="background:rgba(249,115,22,0.06);border:1px solid rgba(249,115,22,0.2);border-radius:12px;padding:14px;font-size:0.8rem;font-weight:700;color:#9a5b16;line-height:1.6;">발급 정보를 준비 중이에요 — 준비되면 카카오톡으로 발급 링크를 보내드려요.</div>
        <a href="https://pf.kakao.com/_GSixcn/chat" target="_blank" rel="noopener" class="action-btn" style="display:block;text-align:center;width:100%;text-decoration:none;margin-top:10px;">발급 링크 다시 받기 (카카오톡 상담)</a>`)}
      </div>`;
    }).join('');
  }

  function openAppSimulator(iccid) {
    activeSimIccid = iccid;
    appSimulatorModal.classList.add('active');
    document.body.style.overflow = 'hidden';
    
    // Update Clock time inside simulator dynamically
    const now = new Date();
    const timeStr = now.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
    document.getElementById('simTime').textContent = timeStr;

    // Load active item and render screen details
    const savedOrders = JSON.parse(localStorage.getItem('esim_orders') || '[]');
    let foundItem = null;
    
    for (let order of savedOrders) {
      foundItem = order.items.find(item => item.iccid === iccid);
      if (foundItem) break;
    }
    
    if (!foundItem) {
      alert("해당 이심 정보를 찾을 수 없습니다.");
      closeAppSimulator();
      return;
    }
    
    document.getElementById('simCountryName').textContent = `${foundItem.country} eSIM`;
    document.getElementById('simCarrierName').textContent = `${foundItem.carrier} 5G | 로컬 연결망`;
    document.getElementById('simIccidVal').textContent = foundItem.iccid;
    document.getElementById('simPlanVal').textContent = `${foundItem.planLimit} / ${foundItem.planDuration}일`;
    document.getElementById('simExpiryVal').textContent = `${foundItem.planDuration}일 남음 (만료 전 자동 연장)`;

    updateSimulatorUI(foundItem);
  }

  function closeAppSimulator() {
    appSimulatorModal.classList.remove('active');
    if (!productModal.classList.contains('active') && !checkoutModal.classList.contains('active') && !cartDrawerOverlay.classList.contains('active') && !deviceModal.classList.contains('active')) {
      document.body.style.overflow = '';
    }
  }

  function updateSimulatorUI(item) {
    const remainBytes = item.totalBytes - item.usedBytes;
    const remainBytesClamped = Math.max(remainBytes, 0);
    
    // Format remaining bytes to human-readable GB/MB
    let remainStr = '';
    if (remainBytesClamped >= 1024 * 1024 * 1024) {
      remainStr = (remainBytesClamped / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    } else {
      remainStr = (remainBytesClamped / (1024 * 1024)).toFixed(0) + ' MB';
    }
    
    let totalStr = '';
    if (item.totalBytes >= 1024 * 1024 * 1024) {
      totalStr = '/ ' + (item.totalBytes / (1024 * 1024 * 1024)).toFixed(0) + ' GB';
    } else {
      totalStr = '/ ' + (item.totalBytes / (1024 * 1024)).toFixed(0) + ' MB';
    }

    simGaugeValue.textContent = remainStr;
    simGaugeTotal.textContent = totalStr;

    // Draw conic-gradient progress circle
    const usedPct = (item.usedBytes / item.totalBytes) * 100;
    const usedPctClamped = Math.min(Math.max(usedPct, 0), 100);
    const remainPct = 100 - usedPctClamped;

    // conic gradient showing remaining data in accent color
    simGaugeCircle.style.background = `conic-gradient(var(--accent) ${remainPct}%, rgba(255, 255, 255, 0.08) 0%)`;

    // Draw today's chart bar today
    simChartBarToday.style.height = Math.max(usedPctClamped, 5) + '%';

    // Warnings and Push alerts
    if (usedPctClamped >= 100) {
      simPushAlertDesc.textContent = "데이터가 100% 소진되어 연결 속도가 차단되었습니다. 추가 요금제 충전이 필요합니다.";
      simPushAlert.style.display = 'flex';
      simGaugeCircle.style.background = `conic-gradient(#ef4444 100%, rgba(255, 255, 255, 0.08) 0%)`; // red gauge when empty
    } else if (usedPctClamped >= 80) {
      simPushAlertDesc.textContent = "데이터 소진율 80% 돌파! 만료 전 리필 상품 충전을 이용할 수 있습니다.";
      simPushAlert.style.display = 'flex';
      simGaugeCircle.style.background = `conic-gradient(var(--accent-warning) ${remainPct}%, rgba(255, 255, 255, 0.08) 0%)`; // orange warning
    } else {
      simPushAlert.style.display = 'none';
    }
  }

  function simulateConsumption(megabytes) {
    if (!activeSimIccid) return;
    
    const savedOrders = JSON.parse(localStorage.getItem('esim_orders') || '[]');
    let activeOrder = null;
    let activeItem = null;

    for (let order of savedOrders) {
      activeItem = order.items.find(item => item.iccid === activeSimIccid);
      if (activeItem) {
        activeOrder = order;
        break;
      }
    }

    if (!activeItem) return;

    // Add consumed bytes
    const consumedBytes = megabytes * 1024 * 1024;
    activeItem.usedBytes = Math.min(activeItem.usedBytes + consumedBytes, activeItem.totalBytes);

    // Save updated back to localStorage
    localStorage.setItem('esim_orders', JSON.stringify(savedOrders));
    triggerVercelWebhook(newOrder);

    // Update screen
    updateSimulatorUI(activeItem);
  }

  function resetConsumption() {
    if (!activeSimIccid) return;

    const savedOrders = JSON.parse(localStorage.getItem('esim_orders') || '[]');
    let activeItem = null;

    for (let order of savedOrders) {
      activeItem = order.items.find(item => item.iccid === activeSimIccid);
      if (activeItem) break;
    }

    if (!activeItem) return;

    activeItem.usedBytes = 0;
    localStorage.setItem('esim_orders', JSON.stringify(savedOrders));
    triggerVercelWebhook(newOrder);
    updateSimulatorUI(activeItem);
  }

  function setupSimulatorListeners() {
    appSimulatorCloseBtn.addEventListener('click', closeAppSimulator);
    appSimulatorModal.addEventListener('click', (e) => {
      if (e.target === appSimulatorModal) {
        closeAppSimulator();
      }
    });

    document.getElementById('btnSimYoutube').addEventListener('click', () => simulateConsumption(300));
    document.getElementById('btnSimMap').addEventListener('click', () => simulateConsumption(50));
    document.getElementById('btnSimWeb').addEventListener('click', () => simulateConsumption(20));
    document.getElementById('btnSimReset').addEventListener('click', resetConsumption);
  }

  // 19. 자주 묻는 질문(FAQ) 아코디언 토글 리스너
  function setupFaqAccordion() {
    const faqQuestions = document.querySelectorAll('.faq-question');
    faqQuestions.forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        const accordion = btn.closest('.faq-accordion');
        const isActive = item.classList.contains('active');
        
        // 해당 아코디언 컨테이너 내부의 다른 항목들만 닫아주기
        if (accordion) {
          accordion.querySelectorAll('.faq-item').forEach(el => {
            el.classList.remove('active');
          });
        }
        
        if (!isActive) {
          item.classList.add('active');
        }
      });
    });
  }

  // 20. 플레이오토 EMP API 주문 수집 연동 페이로드 모의 로거
  window.logPlayAutoSyncPayload = function(newOrder) {
    const playAutoPayload = {
      api_key: "YOUR_PLAYAUTO_API_KEY",
      action: "order_collect_push",
      order_info: {
        order_num: newOrder.orderCode,
        mall_id: "jdisim",
        mall_name: "JDISIM 자사몰",
        order_date: new Date().toISOString(),
        payment_price: newOrder.totalPrice,
        buyer: {
          name: newOrder.email.split('@')[0] || "자사몰고객",
          phone: newOrder.phone,
          email: newOrder.email
        },
        receiver: {
          name: newOrder.email.split('@')[0] || "자사몰고객",
          phone: newOrder.phone,
          zipcode: "00000",
          address1: "이메일/알림톡 실시간 전송 (무배송 상품)",
          address2: ""
        },
        items: newOrder.items.map(item => ({
          product_code: item.productCode,
          product_name: item.optionName || `${item.country} ${item.carrier} (${item.planLimit} / ${item.planDuration}일)`,
          quantity: item.quantity,
          price: item.quantity > 0 ? Math.round(newOrder.totalPrice / item.quantity) : 0,
          iccid_issued: item.iccid
        }))
      }
    };
    
    console.group("%c⚙️ [PlayAuto EMP API Sync Demo]", "color: #ff6b6b; font-weight: bold; font-size: 1.1em;");
    console.log("주문이 완료되어 플레이오토 EMP 규격에 부합하는 주문 연동 Payload를 작성했습니다.");
    console.log("해당 Payload가 백엔드(playauto_webhook.js)를 통해 플레이오토 API로 자동 전송됩니다.");
    console.log("전송할 JSON 데이터:", playAutoPayload);
    console.groupEnd();
  };

  // 리얼 후기 동적 렌더링 (대표님 피드백 반영: 한글 짤림/가공 없는 원본 리뷰 본문 출력)
  function renderReviews() {
    const reviewTrack = document.getElementById('reviewTrack');
    if (!reviewTrack || !window.REVIEWS_DATA) return;

    // 캡션 주입 (정본 §2-6: 실측 REVIEWS_META 연동 시에만 건수 노출)
    const countEl = document.querySelector('.review-track-count');
    if (countEl && window.REVIEWS_META && window.REVIEWS_META.total) {
      countEl.textContent = '네이버 스마트스토어 실구매 인증 후기 ' + window.REVIEWS_META.total + '건';
    }

    const FLAG = { '일본': '🇯🇵', '베트남': '🇻🇳', '태국': '🇹🇭', '대만': '🇹🇼', '미국': '🇺🇸', '중국': '🇨🇳', '유럽': '🇪🇺', '뉴질랜드': '🇳🇿', '인도네시아': '🇮🇩' };
    reviewTrack.innerHTML = '';
    window.REVIEWS_DATA.forEach(rev => {
      const card = document.createElement('div');
      card.className = 'review-track-card rv-card';
      card.setAttribute('data-category', rev.country);
      if (rev.photo) card.setAttribute('data-photo', '1');
      if (rev.best) card.setAttribute('data-best', '1');
      const stars = '★'.repeat(rev.rating) + '☆'.repeat(5 - rev.rating);
      card.innerHTML = `
        <div class="rv-top">
          <span class="rv-stars">${stars}</span>
          ${rev.best ? '<span class="rv-best">베스트</span>' : ''}
        </div>
        <div class="rv-chips">
          <span class="rv-chip rv-chip-country">${FLAG[rev.country] || '🌏'} ${rev.country}</span>
          ${rev.type ? '<span class="rv-chip rv-chip-type">' + rev.type + '</span>' : ''}
        </div>
        ${rev.photo ? '<img class="rv-photo" loading="lazy" src="' + rev.photo + '" alt="구매 후기 사진" onerror="this.remove()">' : ''}
        <p class="rv-body">${rev.body}</p>
        <div class="rv-foot">
          <span class="rv-author">${rev.author} <em>구매 인증</em></span>
          <span class="rv-date">${rev.date}</span>
        </div>
      `;
      reviewTrack.appendChild(card);
    });
  }

  // 21. 리얼 후기 태그 필터링 및 슬라이더 연동
  function initReviewFiltering() {
    const filterTags = document.querySelectorAll('.review-filter-tag');
    const reviewTrack = document.getElementById('reviewTrack');
    const reviewCards = document.querySelectorAll('.review-track-card');
    
    if (!filterTags.length || !reviewTrack || !reviewCards.length) return;
    
    filterTags.forEach(btn => {
      btn.addEventListener('click', () => {
        // 기존 액티브 클래스 제거
        filterTags.forEach(el => el.classList.remove('active'));
        btn.classList.add('active');
        
        const filterVal = btn.getAttribute('data-filter');
        
        // 카드 필터링 처리
        reviewCards.forEach(card => {
          let show;
          if (filterVal === 'all') show = true;
          else if (filterVal === 'photo') show = card.hasAttribute('data-photo');
          else if (filterVal === 'best') show = card.hasAttribute('data-best');
          else show = card.getAttribute('data-category') === filterVal;
          card.style.display = show ? 'flex' : 'none';
        });
      });
    });
  }

  // 22. 글로벌 함수 노출 (HTML onclick 속성 연동 목적)
  window.switchView = switchView;

  // 뒤로가기/앞으로가기 대응: 해시 기준으로 뷰 복원
  const VALID_VIEWS = ['home', 'store', 'orders', 'faq', 'terms', 'privacy', 'refunds', 'partnership'];
  window.addEventListener('popstate', () => {
    // 상품 팝업이 열려 있으면 페이지 이동 대신 팝업만 닫기
    if (productModal && productModal.classList.contains('active')) {
      productModal.classList.remove('active');
      productModal.classList.remove('anchored');
      document.querySelectorAll('.jd-spotlight').forEach(el => el.classList.remove('jd-spotlight'));
      window.__modalAnchor = null;
      document.body.style.overflow = 'auto';
      if (window.__globeSearch) {
        window.__globeSearch = false;
        const si = document.getElementById('storeSearchInput');
        if (si) si.value = '';
        searchQuery = '';
        renderGrid();
      }
      return;
    }
    const v = (location.hash || '#home').replace('#', '');
    suppressHistory = true;
    switchView(VALID_VIEWS.includes(v) ? v : 'home');
    suppressHistory = false;
  });
  // 나라 페이지(/guide/<나라>)에서 넘어온 ?c=일본 → 그 나라 요금제 창을 바로 엶 (2026-12-14)
  (function jdDeepCountry() {
    try {
      const c = new URLSearchParams(location.search).get('c'); if (!c) return;
      const tryOpen = function (n) {
        const list = (window.PRODUCTS_DATA || []).filter(function (p) { return p.country === c; });
        if (!list.length) { if (n < 20) setTimeout(function () { tryOpen(n + 1); }, 300); return; }
        let best = list[0], m = Infinity;
        list.forEach(function (x) { const v = typeof x.min_price === 'number' ? x.min_price : Infinity; if (v < m) { m = v; best = x; } });
        openModal(best);
      };
      setTimeout(function () { tryOpen(0); }, 700);
    } catch (e) {}
  })();
  // 새로고침/링크 직접 진입 시 해시에 맞는 뷰로 시작
  (function restoreFromHash() {
    const v = location.hash.replace('#', '');
    if (v && v !== 'home' && VALID_VIEWS.includes(v)) {
      suppressHistory = true;
      switchView(v);
      suppressHistory = false;
    }
  })();
  window.scrollToElement = function(elementId) {
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };


  // 23. 리얼 후기 마우스 드래그 스와이프 기능 연동 (PC 데스크톱 드래그 대응)
  function initDragScroll() {
    const slider = document.getElementById('reviewTrack');
    if (!slider) return;
    
    let isDown = false;
    let startX;
    let scrollLeft;
    
    slider.addEventListener('mousedown', (e) => {
      isDown = true;
      slider.style.cursor = 'grabbing';
      startX = e.pageX - slider.offsetLeft;
      scrollLeft = slider.scrollLeft;
    });
    
    slider.addEventListener('mouseleave', () => {
      isDown = false;
      slider.style.cursor = 'grab';
    });
    
    slider.addEventListener('mouseup', () => {
      isDown = false;
      slider.style.cursor = 'grab';
    });
    
    slider.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - slider.offsetLeft;
      const walk = (x - startX) * 1.5; // 스크롤 민감도 계수
      slider.scrollLeft = scrollLeft - walk;
    });
    
    // 기본 마우스 커서 grab 설정
    slider.style.cursor = 'grab';
  }

  // 24. 리얼 후기 섹션 접기/펼치기 아코디언 제어
  function initReviewExpander() {
    const expandWrapper = document.getElementById('reviewExpandWrapper');
    const expandBtn = document.getElementById('reviewExpandBtn');
    if (!expandWrapper || !expandBtn) return;
    
    expandBtn.addEventListener('click', () => {
      const isExpanded = expandWrapper.classList.contains('expanded');
      if (isExpanded) {
        expandWrapper.classList.remove('expanded');
        expandBtn.innerHTML = '후기 더 보기 <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
        // 접었을 때 섹션 위로 포커싱 이동
        const section = document.querySelector('.review-track-section');
        if (section) {
          section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } else {
        expandWrapper.classList.add('expanded');
        expandBtn.innerHTML = '접기 <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>';
      }
    });
  }


  // 25. 제휴 및 파트너십 문의 접수 처리
  window.submitPartnershipInquiry = function() {
    const company = document.getElementById('partnerCompany').value.trim();
    const name = document.getElementById('partnerName').value.trim();
    const email = document.getElementById('partnerEmail').value.trim();
    const phone = document.getElementById('partnerPhone').value.trim();
    const details = document.getElementById('partnerDetails').value.trim();
    
    if (!company || !name || !email || !phone || !details) {
      alert("모든 필수 항목을 입력해 주세요.");
      return;
    }
    
    alert(`제휴 문의가 성공적으로 접수되었습니다!\n\n담당자가 제안 내용을 확인한 후 남겨주신 이메일(${email})로 영업일 기준 24시간 이내에 정성껏 회신 드리겠습니다. JDISIM과의 소중한 인연에 감사드립니다.`);
    
    // 폼 초기화 후 메인화면으로 이동
    document.getElementById('partnershipForm').reset();
    switchView('home');
  };

  renderReviews();
  initReviewFiltering();
  setupFaqAccordion();
  initDragScroll();
  initReviewExpander();
  // ================= [프리미엄 리디자인] 마퀴 · 여우 카드 · 결제 수단 =================
  window.selectedPayMethod = 'kakaopay';

  function initPremiumUI() {
    // 1. 국가 해시태그 마퀴 렌더링 (2벌 복제로 무한 스크롤)
    // 지구본/마퀴 공용: 국가명으로 스토어 이동
    window.jdisimGoCountry = function (country) {
      const input = document.getElementById('storeSearchInput');
      if (input) input.value = window.jdCountryLabel(country);   // 검색창에는 짧은 이름만(다국가 상품의 나라 목록 원문 노출 방지)
      searchQuery = String(country).toLowerCase();
      window.__globeSearch = true; // 지구본/전광판/마퀴에서 건 검색 표시
      switchView('store');
      renderGrid();
    };

    // 인기 여행지 카드 (2026-08-02: 가로 마퀴 대체) — 실제 판매 최저가를 함께 노출
    //   ⚠️ 데이터 소스는 window.PRODUCTS_DATA 직참조 (클로저 productsData가 아직 비어 있는
    //      타이밍에 섹션이 통째로 사라지던 문제 방지). 렌더 실패해도 섹션은 지우지 않는다.
    window.__jdRenderHotDest = function () {
    const hotGrid = document.getElementById('hotDestGrid');
    const pdata = (window.PRODUCTS_DATA && window.PRODUCTS_DATA.length) ? window.PRODUCTS_DATA : productsData;
    if (hotGrid && pdata && pdata.length) {
      const FLAG = { '일본': '🇯🇵', '베트남': '🇻🇳', '태국': '🇹🇭', '중국': '🇨🇳', '대만': '🇹🇼',
        '싱가포르': '🇸🇬', '필리핀': '🇵🇭', '말레이시아': '🇲🇾', '인도네시아': '🇮🇩', '홍콩': '🇭🇰',
        '마카오': '🇲🇴', '미국': '🇺🇸', '괌': '🇬🇺', '사이판': '🇲🇵', '유럽': '🇪🇺', '호주': '🇦🇺',
        '몽골': '🇲🇳', '캄보디아': '🇰🇭', '라오스': '🇱🇦', '한국': '🇰🇷', '터키': '🇹🇷', '영국': '🇬🇧' };
      const HOT = ['일본', '베트남', '태국', '대만', '중국', '싱가포르', '필리핀', '유럽'];
      const cards = [];
      HOT.forEach(name => {
        const hit = pdata.filter(p => String(p.country || '').indexOf(name) === 0);
        if (!hit.length) return;
        let min = Infinity;
        hit.forEach(p => (p.plans || []).forEach(pl => {
          const v = Number(pl.final_price) || 0;
          if (v > 0 && v < min) min = v;
        }));
        if (!isFinite(min)) return;
        const flag = FLAG[name] || '🌏';
        cards.push(`<button type="button" class="hotdest-card" data-country="${hit[0].country}">` +
          (window.jdFoxThumb(name) ? `<img class="hotdest-fox" src="${window.jdFoxThumb(name)}" alt="" loading="lazy">` : `<span class="hotdest-flag">${flag}</span>`) +
          `<span class="hotdest-body"><span class="hotdest-name">${name}</span>` +
          `<span class="hotdest-price"><b>${min.toLocaleString()}</b>원부터</span></span></button>`);
      });
      if (cards.length) {
        hotGrid.innerHTML = cards.join('');
        if (!hotGrid.__bound) {
          hotGrid.__bound = true;
          hotGrid.addEventListener('click', (e) => {
            const card = e.target.closest('.hotdest-card');
            if (!card) return;
            window.jdisimGoCountry(card.getAttribute('data-country'));
          });
        }
        return true;
      }
    }
    return false;
    };
    // 즉시 시도 → 실패 시 상품 데이터 도착을 기다려 재시도 (최대 10초)
    if (!window.__jdRenderHotDest()) {
      let tries = 0;
      const t = setInterval(() => {
        if (window.__jdRenderHotDest() || ++tries > 20) clearInterval(t);
      }, 500);
    }

    // 2. 여우 기종진단 카드
    const foxDevice = document.getElementById('foxDeviceCheckCard');
    if (foxDevice) foxDevice.addEventListener('click', () => openDeviceModal());

    // 3. 결제 수단 선택
    const payGroup = document.getElementById('payMethodGroup');
    if (payGroup) {
      payGroup.addEventListener('click', (e) => {
        const btn = e.target.closest('.pay-method-btn');
        if (!btn) return;
        payGroup.querySelectorAll('.pay-method-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        window.selectedPayMethod = btn.getAttribute('data-method');
        const cn = document.getElementById('payCardNote');
        if (cn) cn.style.display = (window.selectedPayMethod === 'card' && PORTONE_CARD_TEST) ? 'block' : 'none';
      });
      // 2026-12-30 토스페이 버튼 — 서버에 키가 들어가 있을 때만 보임
      const tossBtn = payGroup.querySelector('[data-method="tosspay"]');
      if (tossBtn) fetch('https://jdisim-proxy.vercel.app/api/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tosspay: { ready: 1 } }) })
        .then(r => r.json()).then(j => { let tt = false; try { if (/[?&]tosstest=1/.test(location.search)) sessionStorage.setItem('jd_tosstest', '1'); tt = sessionStorage.getItem('jd_tosstest') === '1'; } catch (e) {} window.__tossReady = !!(j && (j.ready || (j.test && tt))); if (window.__tossReady) tossBtn.style.display = ''; }).catch(() => { window.__tossReady = false; });
      // 실결제 개시(2026-08-11): 카드 실채널 계약 전 — 카드 버튼 숨김(카카오페이 단일). 카드 채널 키가 생기면 자동 복귀.
      if (PORTONE_STORE_ID && !PORTONE_CARD_CHANNEL_KEY) {
        const cardBtn = payGroup.querySelector('[data-method="card"]');
        if (cardBtn) cardBtn.style.display = 'none';
        window.selectedPayMethod = 'kakaopay';
      }
    }
  }

  await init();
  initPremiumUI();
});
