
(function () {
  'use strict';

  const BOOT_AT = Date.now();
  const BOOT_TOAST_TEXT = '새 상품 등록 양식이 준비되었습니다.';
  const BOOT_GUARD_MS = 3500;
  const ROW_HIDE_MODE = 'exact';

  const SUBVIEW_PAIRS = [
    ['subtab-btn-delivery',    'ndelivery-sub-delivery'],
    ['subtab-btn-stock',       'ndelivery-sub-stock'],
    ['subtab-btn-sales',       'ndelivery-sub-sales'],
    ['po-subtab-btn-supply',   'po-sub-supply'],
    ['po-subtab-btn-purchase', 'po-sub-purchase'],
    ['btn-sales-view-trend',   'sales-view-trend'],
    ['btn-sales-view-product', 'sales-view-product'],
    ['btn-sales-view-records', 'sales-view-records'],
    ['buy-view-btn-summary',   'buy-po-preview-summary-wrap'],
    ['buy-view-btn-subtotal',  'buy-po-preview-subtotal-wrap']
  ];
  const DROPDOWN_IDS = ['viewer-autocomplete-list', 'manager-autocomplete-list', 'compare-ac-list', 'ndelivery-step1-ac-list', 'stock-ac-list', 'sales-ac-list', 'po-ac-list'];
  const KNOWN_CATEGORY_RE = /^(?:[●•⬤◆▪]\s*)?(전기요\s*싱글|전기요\s*더블|전기담요|히팅패드|찜질기|전동칫솔|구강케어|가습기|공기청정기|제습기|써큘레이터|메디컬|혈압계|체온계|체중계|마사지기|발마사지기|풋워머|뷰티|온열|의료기기|건강관리|생활가전|주방가전|계절가전|액세서리|기타)$/;

  // 정확 토큰 집합 (hover:bg-* 접두사가 붙은 클래스는 절대 매칭되지 않음 -> 깜빡임/색상 변조 원천 차단!)
  const PRIMARY_TOKENS = new Set(['bg-slate-900', 'bg-slate-800', 'bg-zinc-900', 'bg-neutral-900', 'bg-black', 'bg-indigo-600', 'bg-indigo-500', 'bg-emerald-600', 'bg-emerald-500', 'bg-green-600', 'bg-teal-600', 'bg-violet-600', 'bg-purple-600', 'bg-blue-600', 'bg-sky-600', 'bg-naver-500']);
  const DANGER_TOKENS = new Set(['bg-red-500', 'bg-red-600', 'bg-rose-500', 'bg-rose-600', 'bg-rose-50', 'text-red-600', 'text-rose-600']);

  let isApplying = false;

  function getKnownCategoriesSet() {
    const set = new Set();
    if (Array.isArray(window.categories)) window.categories.forEach((c) => { if (c) set.add(String(c).trim()); });
    if (Array.isArray(window.products)) window.products.forEach((p) => { if (p && p.category) set.add(String(p.category).trim()); });
    return set;
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const cs = window.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function isPureImageBox(el) {
    if (!el || el.nodeType !== 1) return false;
    const imgs = el.querySelectorAll('img');
    if (imgs.length !== 1) return false;
    if ((el.textContent || '').trim().length > 0) return false;
    if (el.querySelector('button, input, select, textarea, a, p, h1, h2, h3, h4, table')) return false;
    return true;
  }

  function stripShellClasses(el) {
    if (!el) return;
    const rm = [];
    el.classList.forEach((c) => { if (/^(bg-|from-|via-|to-|border|rounded|shadow|ring-|p-|px-|py-|pt-|pb-|pl-|pr-)/.test(c)) rm.push(c); });
    if (rm.length > 0) rm.forEach((c) => el.classList.remove(c));
    if (el.hasAttribute('data-z-lg-banner-fix')) el.removeAttribute('data-z-lg-banner-fix');
  }

  function wrapShowToast() {
    if (typeof window.showToast === 'function' && !window.showToast.__v33Wrapped) {
      const orig = window.showToast;
      const wrapped = function (msg) {
        if (Date.now() - BOOT_AT < BOOT_GUARD_MS && typeof msg === 'string' && msg.includes(BOOT_TOAST_TEXT)) return;
        return orig.apply(this, arguments);
      };
      wrapped.__v33Wrapped = true;
      window.showToast = wrapped;
    }
  }
  wrapShowToast();

  /* ===================================================================
   * [1] normalizeInteractiveUI 안전 대체 (hover:bg-* 오매칭 완전 차단)
   * =================================================================== */
  function safeNormalizeInteractiveUI() {
    const roots = [
      document.getElementById('main-content'),
      document.getElementById('custom-modal'),
      document.getElementById('z-lg-settings-modal'),
      document.getElementById('z-lg-excel-modal')
    ].filter(Boolean);

    roots.forEach((root) => {
      (root.id==='main-content'?root.querySelector('.tab-view:not(.hidden)')||root:root).querySelectorAll('button').forEach((b) => {
        if (b.id === 'brand-logo-button' || b.id === 'quick-nav-open' || b.getAttribute('role') === 'switch' || b.getAttribute('data-z-lg-cat-chip') === '1' || b.classList.contains('ui-close-btn') || b.classList.contains('v3-compare-chip-close') || b.classList.contains('ui-text-btn')) return;

        const tokens = String(b.className || '').split(/\s+/);
        const tx = (b.textContent || '').replace(/\s+/g, ' ').trim();
        const isDanger = tokens.some((t) => DANGER_TOKENS.has(t)) || /^(?:삭제|초기화|자료\s*초기화|전체\s*삭제|비우기|품목\s*삭제)$/.test(tx);
        const hasSubSync = b.hasAttribute('data-z-lg-sub-active');
        const isPrimary = !isDanger && (
          hasSubSync
            ? b.getAttribute('data-z-lg-sub-active') === '1'
            : (b.classList.contains('active') || b.classList.contains('is-active') || b.getAttribute('aria-selected') === 'true' || b.getAttribute('aria-pressed') === 'true' || tokens.some((t) => PRIMARY_TOKENS.has(t)))
        );

        if (isDanger) {
          if (b.getAttribute('data-z-lg-danger') !== '1') b.setAttribute('data-z-lg-danger', '1');
          if (b.hasAttribute('data-z-lg-primary')) b.removeAttribute('data-z-lg-primary');
        } else if (isPrimary) {
          if (b.getAttribute('data-z-lg-primary') !== '1') b.setAttribute('data-z-lg-primary', '1');
          if (b.hasAttribute('data-z-lg-danger')) b.removeAttribute('data-z-lg-danger');
        } else {
          if (b.hasAttribute('data-z-lg-primary')) b.removeAttribute('data-z-lg-primary');
          if (b.hasAttribute('data-z-lg-danger')) b.removeAttribute('data-z-lg-danger');
        }
      });
    });
  }

  /* ===================================================================
   * [2] 설정 모달(#z-lg-settings-modal) 통합: 마스터/카테고리/양식/초기화 한곳에 모으기
   * =================================================================== */
  function closeSettingsAndRun(fn) {
    const bd = document.getElementById('z-lg-settings-backdrop');
    if (bd) bd.classList.remove('open');
    if (typeof fn === 'function') fn();
  }

  function injectConsolidatedSettingsCards() {
    const body = document.querySelector('#z-lg-settings-modal .z-set-body');
    if (!body) return;

    if (!document.getElementById('z-set-master-mgmt-card')) {
      const card1 = document.createElement('div');
      card1.id = 'z-set-master-mgmt-card';
      card1.className = 'z-set-card';
      card1.innerHTML =
        '<div class="z-set-sec-title"><i class="fa-solid fa-sliders"></i> 마스터 · 카테고리 · 양식 관리</div>' +
        '<div class="z-set-desc">판매처와 채널, 카테고리·색상, 상품등록 스펙 양식을 한곳에서 관리합니다.</div>' +
        '<div class="z-set-btn-grid">' +
          '<button type="button" id="z-set-open-vendor-dir" data-z-lg-primary="1"><i class="fa-solid fa-building-user"></i> 거래처 및 채널 관리</button>' +
          '<button type="button" id="z-set-open-cat-modal"><i class="fa-solid fa-palette"></i> 카테고리 · 색상 관리</button>' +
          '<button type="button" id="z-set-open-spec-tpl"><i class="fa-solid fa-clipboard-list"></i> 상품등록 양식 관리</button>' +
        '</div>';
      card1.querySelector('#z-set-open-vendor-dir').addEventListener('click', () => closeSettingsAndRun(window.openVendorDirectoryModal));
      card1.querySelector('#z-set-open-cat-modal').addEventListener('click', () => closeSettingsAndRun(window.openCategoryModal));
      card1.querySelector('#z-set-open-spec-tpl').addEventListener('click', () => closeSettingsAndRun(window.openSpecTemplateModal));

      const firstCard = body.firstElementChild;
      if (firstCard) firstCard.insertAdjacentElement('afterend', card1);
      else body.appendChild(card1);
    }

    if (!document.getElementById('z-set-templates-reset-card')) {
      const card2 = document.createElement('div');
      card2.id = 'z-set-templates-reset-card';
      card2.className = 'z-set-card';
      card2.innerHTML =
        '<div class="z-set-sec-title"><i class="fa-solid fa-file-arrow-down"></i> 업로드 양식 다운로드 · 데이터 초기화</div>' +
        '<div class="z-set-desc">재고·매입 주문서 표준 엑셀 양식을 내려받거나 자료별 선택 초기화를 실행합니다.</div>' +
        '<div class="z-set-btn-grid">' +
          '<button type="button" data-sheet-action="out" id="z-set-dl-stock-tpl"><i class="fa-solid fa-file-lines"></i> N배송 재고 업로드 양식</button>' +
          '<button type="button" data-sheet-action="out" id="z-set-dl-buypo-tpl"><i class="fa-solid fa-file-excel"></i> 매입 주문서 양식</button>' +
          '<button type="button" id="z-set-open-reset-center" data-z-lg-danger="1"><i class="fa-solid fa-rotate-left"></i> 데이터 선택 초기화 센터</button>' +
          '<button type="button" id="z-set-reset-stock" data-z-lg-danger="1"><i class="fa-solid fa-boxes-stacked"></i> 재고 기본값 초기화</button>' +
          '<button type="button" id="z-set-reset-sales" data-z-lg-danger="1"><i class="fa-solid fa-chart-line"></i> 매출자료 초기화</button>' +
        '</div>';
      card2.querySelector('#z-set-dl-stock-tpl').addEventListener('click', () => closeSettingsAndRun(window.downloadStockExcelTemplate));
      card2.querySelector('#z-set-dl-buypo-tpl').addEventListener('click', () => closeSettingsAndRun(window.downloadBuyPoOrderTemplate));
      card2.querySelector('#z-set-open-reset-center').addEventListener('click', () => closeSettingsAndRun(window.openResetCenterModal));
      card2.querySelector('#z-set-reset-stock').addEventListener('click', () => closeSettingsAndRun(() => window.confirmResetAction && window.confirmResetAction('stockValues')));
      card2.querySelector('#z-set-reset-sales').addEventListener('click', () => closeSettingsAndRun(() => window.confirmResetAction && window.confirmResetAction('salesData')));
      body.appendChild(card2);
    }
  }

  /* ===================================================================
   * [3] 각 메뉴 상단 바 정리 + 설정 창으로 이동한 버튼 숨김 + 중복 제거
   * =================================================================== */
  function stripTopBarToRightButtons(barEl) { if (!barEl || barEl.classList.contains('v37-unified-card') || barEl.dataset.v37Unified === '1' || barEl.id === 'ndelivery-unified-top-card' || barEl.querySelector('#compare-search-input, #po-vendor-chips, #buy-ch-btn-ndelivery')) return;
    if (!barEl || !barEl.isConnected || barEl.dataset.v33TopCleaned === '1') return;
    if (!barEl.querySelector('button, label')) return;
    if (barEl.querySelector('table, textarea, #viewer-category-bar, #manager-product-list')) return;

    stripShellClasses(barEl);
    barEl.classList.add('v31-top-action-bar');
    let row = barEl;
    if (barEl.children.length === 1 && barEl.firstElementChild && barEl.firstElementChild.tagName === 'DIV') {
      row = barEl.firstElementChild;
      stripShellClasses(row);
      row.classList.add('v31-top-action-inner');
    }
    Array.from(row.children).forEach((ch) => {
      if (ch.querySelector('button, label, input, select')) ch.classList.add('v31-uniform-bar');
      else if (ch.querySelector('h1, h2, h3') || ch.tagName === 'H2' || ch.tagName === 'H3') ch.remove();
    });
    barEl.dataset.v33TopCleaned = '1';
  }

  function cleanTopBarsAndMoveButtonsToSettings() {
    stripTopBarToRightButtons(document.querySelector('#view-compare > div:first-child'));
    stripTopBarToRightButtons(document.querySelector('#view-manager > div:first-child'));
    stripTopBarToRightButtons(document.querySelector('#ndelivery-sub-sales > div:first-child'));
    stripTopBarToRightButtons(document.querySelector('#po-sub-supply > div:first-child'));
    stripTopBarToRightButtons(document.querySelector('#po-sub-purchase > div:first-child'));

    // N배송 관리 최상단 바 정리
    const ndBar = document.querySelector('#view-ndelivery > div:first-child');
    if (ndBar && ndBar.id !== 'ndelivery-sub-delivery' && ndBar.dataset.v33TopCleaned !== '1') {
      stripShellClasses(ndBar);
      ndBar.classList.add('v31-top-action-bar');
      ndBar.querySelectorAll('span').forEach((sp) => { if ((sp.textContent || '').trim() === '보이러 통합 관리 센터') sp.remove(); });
      const deliveryBtn = document.getElementById('subtab-btn-delivery');
      const stockBtn = document.getElementById('subtab-btn-stock');
      const salesBtn = document.getElementById('subtab-btn-sales');
      if (deliveryBtn && stockBtn) {
        const rightGroup = document.createElement('div');
        rightGroup.className = 'v31-uniform-bar';
        rightGroup.appendChild(deliveryBtn);
        rightGroup.appendChild(stockBtn);
        if (salesBtn) rightGroup.appendChild(salesBtn);
        ndBar.replaceChildren(rightGroup);
        ndBar.dataset.v33TopCleaned = '1';
      }
    }

    // 상품 뷰어: '검색/필터 초기화' 이동 + 상단 바 제거 + '카테고리/색상 관리' 설정 통합으로 숨김
    const viewViewer = document.getElementById('view-viewer');
    if (viewViewer) {
      const topBar = viewViewer.firstElementChild;
      if (topBar && !topBar.querySelector('#viewer-category-bar, #viewer-product-list') && (topBar.textContent || '').includes('상품 정보 뷰어')) {
          const resetBtn = topBar.querySelector('button[onclick="resetViewerFilters()"]');
        const compareAddBtn = Array.from(viewViewer.querySelectorAll('button')).find((b) => String(b.getAttribute('onclick') || '').includes('selectAllForCompare'));
        if (resetBtn && compareAddBtn) {
          resetBtn.classList.add('v3-viewer-inline-reset');
          compareAddBtn.insertAdjacentElement('beforebegin', resetBtn);
          topBar.remove();
        }
      }
    }

    // 설정 창으로 이동한 버튼들 전 메뉴에서 숨김 (핵심 작업 버튼만 유지)
    const mainEl = document.getElementById('main-content');
    if (mainEl) {
      mainEl.querySelectorAll('button').forEach((btn) => {
        if (btn.classList.contains('v31-hidden')) return;
        const oc = String(btn.getAttribute('onclick') || '');
        const tx = (btn.textContent || '').replace(/\s+/g, ' ').trim();
        const movedToSettings =
          oc.includes('openVendorDirectoryModal(') ||
          oc.includes('openCategoryModal(') ||
          oc.includes('openSpecTemplateModal(') ||
          oc.includes('openResetCenterModal(') ||
          oc.includes('openOrderHistoryModal(') ||
          oc.includes('downloadStockExcelTemplate(') ||
          oc.includes('downloadBuyPoOrderTemplate(') ||
          oc.includes("confirmResetAction('stockValues')") ||
          oc.includes("confirmResetAction('salesData')") ||
          (btn.closest('#view-manager .lg\\:col-span-4') && oc.includes('requestSwitchManagerProduct(null)') && tx.includes('신규'));
        if (movedToSettings) btn.classList.add('v31-hidden');
      });
    }

    // 공급 발주서 STEP 1 구조 정리 & STEP 3 중복 다운로드 숨김
    const supplyStep1 = document.querySelector('#po-sub-supply > div:nth-child(2)');
    if (supplyStep1 && supplyStep1.dataset.v33Structured !== '1') {
      const vendorChips = document.getElementById('po-vendor-chips');
      const customInput = document.getElementById('po-custom-vendor-input');
      const bulkAddBtn = Array.from(supplyStep1.querySelectorAll('button')).find((b) => (b.getAttribute('onclick') || '').includes('addAllRecommendedVendorItemsToPo'));
      if (vendorChips && customInput && bulkAddBtn) {
        const vendorRow = document.createElement('div');
        vendorRow.className = 'v3-supply-vendor-row';
        vendorChips.insertAdjacentElement('beforebegin', vendorRow);
        vendorRow.appendChild(vendorChips);
        const actions = document.createElement('div');
        actions.className = 'v3-supply-vendor-actions';
        actions.appendChild(customInput);
        actions.appendChild(bulkAddBtn);
        vendorRow.appendChild(actions);
        supplyStep1.dataset.v33Structured = '1';
      }
    }
    const poPurchase = document.getElementById('po-sub-purchase');
    if (poPurchase) {
      const hideBtns = Array.from(poPurchase.querySelectorAll('button')).filter((b) => String(b.getAttribute('onclick') || '').includes('toggleBuyPoQuickVendorBox'));
      for (let i = 1; i < hideBtns.length; i++) hideBtns[i].classList.add('v31-hidden');
      poPurchase.querySelectorAll('span, p, div').forEach((el) => {
        if (el.children.length > 1) return;
        const t = el.textContent || '';
        if (t.includes('(아래 거래처 버튼을 클릭하면')) el.textContent = t.replace(/\s*\([^)]*아래 거래처 버튼을 클릭하면[^)]*\)/g, '').trim();
      });
    }


  }

  /* ===================================================================
   * [4] 상품 뷰어 상세(#viewer-detail-panel) 카드 통일
   * =================================================================== */
  function normalizeViewerDetailPanel() {
    const detail = document.getElementById('viewer-detail-panel');
    if (!detail) return;

    const editMainBtn = Array.from(detail.querySelectorAll('button')).find((b) => (b.textContent || '').includes('이 상품 정보 수정하기'));
    if (editMainBtn) {
      let topBar = editMainBtn.parentElement;
      if (topBar && topBar.parentElement && topBar.parentElement !== detail) {
        const pTxt = topBar.parentElement.textContent || '';
        if (pTxt.includes('즐겨찾기') || pTxt.includes('품목코드')) topBar = topBar.parentElement;
      }
      if (topBar) {
        if (!topBar.classList.contains('v33-detail-top-bar')) topBar.classList.add('v33-detail-top-bar');
        topBar.querySelectorAll('button, a').forEach((el) => { if (!el.classList.contains('v33-detail-top-btn')) el.classList.add('v33-detail-top-btn'); });
      }
    }

    Array.from(detail.children).forEach((sec) => {
      if (sec.tagName !== 'DIV' && sec.tagName !== 'SECTION') return;
      if (sec.classList.contains('hidden')) return;
      const isTwoCol = /\bgrid\b/.test(String(sec.className || '')) && sec.children.length >= 2 &&
        Array.from(sec.children).every((c) => c.tagName === 'DIV' || c.tagName === 'SECTION') &&
        !(sec.textContent || '').includes('3대 매입 단가');
      if (isTwoCol) {
        Array.from(sec.children).forEach((col) => { if (!col.classList.contains('v33-detail-card')) col.classList.add('v33-detail-card'); });
      } else if (!sec.classList.contains('v33-detail-card')) {
        sec.classList.add('v33-detail-card');
      }
    });
  }

  /* ===================================================================
   * [5] 사이드바 단일 활성 소스 / 카테고리 바 / 잔여 배지 / 드롭다운 / 구매확정일 / BOM 열 / 이미지
   * =================================================================== */
  function unifiedSyncActiveState() {
    const railNav = document.getElementById('z-lg-rail-nav');
    if (railNav) {
      const vManager = document.getElementById('view-manager');
      const vCompare = document.getElementById('view-compare');
      const vNd = document.getElementById('view-ndelivery');
      const vPo = document.getElementById('view-po');
      const subSales = document.getElementById('ndelivery-sub-sales');
      const subBuy = document.getElementById('po-sub-purchase');

      let activeBtnId = 'tab-btn-viewer';
      if (vManager && !vManager.classList.contains('hidden')) activeBtnId = 'tab-btn-manager';
      else if (vCompare && !vCompare.classList.contains('hidden')) activeBtnId = 'tab-btn-compare';
      else if (vNd && !vNd.classList.contains('hidden')) activeBtnId = (subSales && !subSales.classList.contains('hidden')) ? 'z-lg-nav-sales' : 'tab-btn-ndelivery';
      else if (vPo && !vPo.classList.contains('hidden')) activeBtnId = (subBuy && !subBuy.classList.contains('hidden')) ? 'z-lg-nav-buy-po' : 'tab-btn-po';

      railNav.querySelectorAll(':scope > button').forEach((btn) => {
        if (btn.id === activeBtnId) { if (btn.getAttribute('data-z-lg-active') !== '1') btn.setAttribute('data-z-lg-active', '1'); }
        else if (btn.hasAttribute('data-z-lg-active')) btn.removeAttribute('data-z-lg-active');
      });

      if (vNd && vNd.firstElementChild && vNd.firstElementChild.id !== 'ndelivery-sub-delivery') {
        const shouldHide = activeBtnId === 'z-lg-nav-sales';
        if (vNd.firstElementChild.classList.contains('v31-hidden') !== shouldHide) vNd.firstElementChild.classList.toggle('v31-hidden', shouldHide);
      }

      const buyBtn = document.getElementById('z-lg-nav-buy-po');
      const srcBadge = document.getElementById('buy-po-count-badge');
      if (buyBtn && srcBadge) {
        const cnt = (srcBadge.textContent || '').trim();
        let badgeEl = buyBtn.querySelector('.v3-rail-badge');
        if (cnt && cnt !== '0') {
          if (!badgeEl) { badgeEl = document.createElement('span'); badgeEl.className = 'v3-rail-badge'; buyBtn.appendChild(badgeEl); }
          if (badgeEl.textContent !== cnt) badgeEl.textContent = cnt;
        } else if (badgeEl) badgeEl.remove();
      }
    }
    SUBVIEW_PAIRS.forEach(([btnId, panelId]) => {
      const btn = document.getElementById(btnId);
      const panel = document.getElementById(panelId);
      if (!btn || !panel) return;
      const val = panel.classList.contains('hidden') ? '0' : '1';
      if (btn.getAttribute('data-z-lg-sub-active') !== val) btn.setAttribute('data-z-lg-sub-active', val);
    });
  }
  window.__LG_V33_SYNC_ACTIVE__ = unifiedSyncActiveState;

  function setupNativeSidebarRail() {
    const railNav = document.getElementById('z-lg-rail-nav');
    if (!railNav) return;
    const brandBtn = document.getElementById('tab-btn-ndelivery');
    const poBtn = document.getElementById('tab-btn-po');
    if (!poBtn) return;

    const poTxt = poBtn.querySelector('.z-lg-nav-txt');
    if (poTxt && poTxt.textContent !== '공급 발주서 작성') { poTxt.textContent = '공급 발주서 작성'; poBtn.title = '공급 발주서 작성'; }
    if (!poBtn.dataset.v33Bound) {
      poBtn.dataset.v33Bound = '1';
      poBtn.onclick=()=>switchTab('po','supply');
    }
    if (!document.getElementById('z-lg-nav-buy-po')) {
      const buyBtn = document.createElement('button');
      buyBtn.type = 'button'; buyBtn.id = 'z-lg-nav-buy-po'; buyBtn.title = '매입 발주서 작성';
      buyBtn.innerHTML = '<i class="fa-solid fa-boxes-packing"></i><span class="z-lg-nav-txt">매입 발주서 작성</span>';
      buyBtn.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        window.switchTab('po','purchase');
        unifiedSyncActiveState();
      });
      poBtn.insertAdjacentElement('afterend', buyBtn);
    }
    if (!document.getElementById('z-lg-nav-sales')) {
      const salesBtn = document.createElement('button');
      salesBtn.type = 'button'; salesBtn.id = 'z-lg-nav-sales'; salesBtn.title = '보이러 매출 분석';
      salesBtn.innerHTML = '<i class="fa-solid fa-chart-line"></i><span class="z-lg-nav-txt">보이러 매출 분석</span>';
      salesBtn.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        if (typeof window.openNDeliveryWithSubTab === 'function') window.openNDeliveryWithSubTab('sales');
        else { if (typeof window.switchTab === 'function') window.switchTab('ndelivery'); if (typeof window.switchNDeliverySubTab === 'function') window.switchNDeliverySubTab('sales'); }
        unifiedSyncActiveState();
      });
      if (brandBtn) brandBtn.insertAdjacentElement('afterend', salesBtn);
      else railNav.appendChild(salesBtn);
    }
    if (brandBtn && !brandBtn.dataset.v33Bound) {
      brandBtn.dataset.v33Bound = '1';
      brandBtn.addEventListener('click', () => {
        const subSales = document.getElementById('ndelivery-sub-sales');
        if (subSales && !subSales.classList.contains('hidden') && typeof window.switchNDeliverySubTab === 'function') window.switchNDeliverySubTab('delivery');
        unifiedSyncActiveState();
      });
    }
    unifiedSyncActiveState();
  }

  function unifiedStyleCategoryChips() {
    const bar = document.getElementById('viewer-category-bar');
    if (!bar) return;
    Array.from(bar.querySelectorAll('button')).forEach((btn) => {
      if (btn.getAttribute('data-z-lg-cat-chip') !== '1') btn.setAttribute('data-z-lg-cat-chip', '1');
      const txt = (btn.textContent || '').replace(/\s+/g, ' ').trim();
      const cls = String(btn.className || '');
      const isAll = /^전체\b/.test(txt);
      const isActive = btn.hasAttribute("aria-pressed")?btn.getAttribute("aria-pressed")==="true":(isAll && (cls.includes('bg-slate-900') || cls.includes('text-white'))) || (!isAll && (cls.includes('border-transparent') || !!btn.querySelector('.bg-white') || cls.includes('bg-slate-900')));
      if (isActive) { if (btn.getAttribute('data-v3-cat-active') !== '1') btn.setAttribute('data-v3-cat-active', '1'); }
      else if (btn.hasAttribute('data-v3-cat-active')) btn.removeAttribute('data-v3-cat-active');
      if (btn.style.background || btn.style.backgroundColor || btn.style.color) { btn.style.removeProperty('background'); btn.style.removeProperty('background-color'); btn.style.removeProperty('color'); btn.style.removeProperty('border-color'); }
      const dotColor = window.getSigCatDotColor(txt);
      btn.querySelectorAll('span, i').forEach((ch) => {
        if (ch.classList.contains('v3-cat-dot')) return;
        const ct = (ch.textContent || '').trim();
        const cCls = String(ch.className || '');
        if (ct === '' || /^[●•⬤]$/.test(ct) || cCls.includes('z-lg-cat-dot') || ch.getAttribute('data-z-lg-orig-dot') === '1') ch.remove();
      });
      let dot = btn.querySelector('.v3-cat-dot');
      if (!dot) { dot = document.createElement('span'); dot.className = 'v3-cat-dot'; btn.prepend(dot); }
      if (dot.style.backgroundColor !== dotColor) dot.style.setProperty('background-color', dotColor, 'important');
    });
  }


  function unifiedDecorateFallbackBadges() {
    const mainEl = document.getElementById('main-content');
    if (!mainEl) return;
    const liveCats = getKnownCategoriesSet();
    mainEl.querySelectorAll('.tab-view:not(.hidden) span').forEach((el) => {
      if (el.classList.contains('v3-cat-badge') || el.classList.contains('v3-cat-dot') || el.closest('.v3-cat-badge, .v3-product-card, #viewer-category-bar, button, a, select, option, h1, h2, h3, h4, .v3-lg-select-wrap')) return;
      if (el.children.length > 2) return;
      const clean = (el.textContent || '').replace(/\s+/g, ' ').replace(/^[●•⬤◆▪\s]+/, '').trim();
      if (!clean || clean.length > 22) return;
      if (KNOWN_CATEGORY_RE.test(clean) || liveCats.has(clean)) {
        const hasInner = Array.from(el.children).some((c) => { const ct = (c.textContent || '').replace(/^[●•⬤◆▪\s]+/, '').trim(); return KNOWN_CATEGORY_RE.test(ct) || liveCats.has(ct); });
        if (!hasInner) {
          const color = window.getSigCatDotColor(clean);
          el.removeAttribute('style'); el.className = 'v3-cat-badge';
          el.innerHTML = '<span class="v3-cat-dot" style="background-color:' + color + '"></span><span></span>';
          el.lastElementChild.textContent = clean;
        }
      }
    });
  }


  function hookCoreRenderers() {
    if (typeof window.renderCategoryPillsAndSelects === 'function' && !window.renderCategoryPillsAndSelects.__v33Wrapped) {
      const orig = window.renderCategoryPillsAndSelects;
      window.renderCategoryPillsAndSelects = function () { const r = orig.apply(this, arguments); unifiedStyleCategoryChips(); return r; };
      window.renderCategoryPillsAndSelects.__v33Wrapped = true;
    }
    if (typeof window.showSearchAutocomplete === 'function' && !window.showSearchAutocomplete.__v33Wrapped) {
      const orig = window.showSearchAutocomplete;
      window.showSearchAutocomplete = function () { const r = orig.apply(this, arguments); syncDropdownsTopmost(); return r; };
      window.showSearchAutocomplete.__v33Wrapped = true;
    }
    if (typeof window.renderViewerDetail === 'function' && !window.renderViewerDetail.__v33Wrapped) {
      const orig = window.renderViewerDetail;
      window.renderViewerDetail = function () {
        const r = orig.apply(this, arguments);
        normalizeViewerDetailPanel();
        safeWhitenProductImageFrames();
        safeNormalizeInteractiveUI();
        return r;
      };
      window.renderViewerDetail.__v33Wrapped = true;
    }
  }
  hookCoreRenderers();

  function boostAncestorsForOverlay(el, enable) {
    let anc = el ? el.parentElement : null;
    while (anc && anc !== document.body && anc !== document.documentElement) {
      if (enable) {
        const cs = window.getComputedStyle(anc);
        if (!anc.classList.contains('v3-dropdown-ancestor-boost')) anc.classList.add('v3-dropdown-ancestor-boost');
        if (cs.position === 'static' && !anc.classList.contains('v3-dropdown-ancestor-rel')) anc.classList.add('v3-dropdown-ancestor-rel');
      } else { anc.classList.remove('v3-dropdown-ancestor-boost', 'v3-dropdown-ancestor-rel'); }
      anc = anc.parentElement;
    }
  }
  function syncDropdownsTopmost() {
    if (!document.querySelector('.v3-lg-select-wrap.open')) {
      document.querySelectorAll('.v3-dropdown-ancestor-boost').forEach((el) => el.classList.remove('v3-dropdown-ancestor-boost', 'v3-dropdown-ancestor-rel'));
    }
    DROPDOWN_IDS.forEach((id) => { const dd = document.getElementById(id); if (dd && !dd.classList.contains('hidden') && isVisible(dd)) boostAncestorsForOverlay(dd, true); });
  }
  if (!window.__v33OutsideClickBound) {
    window.__v33OutsideClickBound = true;
    document.addEventListener('mousedown', (e) => {
      DROPDOWN_IDS.forEach((id) => {
        const dd = document.getElementById(id);
        if (!dd || dd.classList.contains('hidden')) return;
        if (dd.parentElement && dd.parentElement.contains(e.target)) return;
        dd.classList.add('hidden'); boostAncestorsForOverlay(dd, false);
      });
    }, true);
  }

  function hideBomColumnsInSalesTables() {
    const salesWrap = document.getElementById('ndelivery-sub-sales');
    if (!salesWrap) return;
    salesWrap.querySelectorAll('table').forEach((tbl) => {
      const headRows = tbl.querySelectorAll('thead tr');
      if (!headRows.length) return;
      const ths = Array.from(headRows[headRows.length - 1].children);
      const bomCols = [];
      ths.forEach((th, idx) => {
        const clean = (th.textContent || '').replace(/\s+/g, ' ').trim();
        if (/^(?:BOM|BOM\s*코드|BOM\s*CODE)$/i.test(clean) || (/\bBOM\b/i.test(clean) && !/(상품명|제품명|제품\(|모델명|품목명|주문|매출|수량|금액|단가|일자|날짜|합계)/.test(clean))) {
          bomCols.push(idx);
          if (!th.classList.contains('v3-bom-col-hidden')) th.classList.add('v3-bom-col-hidden');
        }
      });
      if (!bomCols.length) return;
      tbl.querySelectorAll('tbody tr, tfoot tr').forEach((tr) => {
        const cells = Array.from(tr.children);
        if (cells.length === 1 && cells[0].colSpan > 1) {
          if (cells[0].dataset.v33ColspanFixed !== '1') { cells[0].colSpan = Math.max(1, cells[0].colSpan - bomCols.length); cells[0].dataset.v33ColspanFixed = '1'; }
          return;
        }
        let colPos = 0;
        cells.forEach((cell) => {
          const span = Math.max(1, cell.colSpan || 1);
          if (span === 1 && bomCols.includes(colPos)) { if (!cell.classList.contains('v3-bom-col-hidden')) cell.classList.add('v3-bom-col-hidden'); }
          else if (span > 1) {
            let ov = 0; bomCols.forEach((b) => { if (b >= colPos && b < colPos + span) ov++; });
            if (ov > 0 && cell.dataset.v33ColspanFixed !== '1') { cell.colSpan = Math.max(1, span - ov); cell.dataset.v33ColspanFixed = '1'; }
          }
          colPos += span;
        });
      });
    });
  }

  function upgradeSalesDateBasisDropdown() {
    const sel = document.getElementById('sales-date-basis');
    if (!sel || !sel.parentElement) return;
    let wrap = sel.parentElement.querySelector('.v3-lg-select-wrap');
    if (!wrap) {
      sel.classList.add('v3-native-select-hidden');
      wrap = document.createElement('div'); wrap.className = 'v3-lg-select-wrap';
      const trigger = document.createElement('button'); trigger.type = 'button'; trigger.className = 'v3-lg-select-trigger';
      trigger.innerHTML = '<span class="v3-lg-select-val"></span><i class="fa-solid fa-chevron-down v3-lg-select-chevron"></i>';
      const menu = document.createElement('div'); menu.className = 'v3-lg-select-menu';
      trigger.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        const willOpen = !wrap.classList.contains('open');
        document.querySelectorAll('.v3-lg-select-wrap.open').forEach((w) => w.classList.remove('open'));
        if (willOpen) { wrap.classList.add('open'); boostAncestorsForOverlay(wrap, true); } else boostAncestorsForOverlay(wrap, false);
      });
      wrap.appendChild(trigger); wrap.appendChild(menu); sel.insertAdjacentElement('afterend', wrap);
      if (!window.__v33SelectDocBound) {
        window.__v33SelectDocBound = true;
        document.addEventListener('click', (e) => { document.querySelectorAll('.v3-lg-select-wrap.open').forEach((w) => { if (!w.contains(e.target)) { w.classList.remove('open'); boostAncestorsForOverlay(w, false); } }); });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.querySelectorAll('.v3-lg-select-wrap.open').forEach((w) => { w.classList.remove('open'); boostAncestorsForOverlay(w, false); }); });
      }
    }
    const valSpan = wrap.querySelector('.v3-lg-select-val');
    const menu = wrap.querySelector('.v3-lg-select-menu');
    const opts = Array.from(sel.options || []);
    const activeOpt = opts.find((o) => o.value === sel.value) || opts[0];
    if (valSpan && activeOpt && valSpan.textContent !== activeOpt.textContent) valSpan.textContent = activeOpt.textContent;
    if (menu && menu.children.length !== opts.length) {
      menu.innerHTML = '';
      opts.forEach((o) => {
        const item = document.createElement('button'); item.type = 'button'; item.className = 'v3-lg-select-opt'; item.dataset.val = o.value;
        item.innerHTML = '<span>' + o.textContent + '</span><i class="fa-solid fa-check" style="font-size:11px;opacity:' + (o.value === sel.value ? '1' : '0') + '"></i>';
        item.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          sel.value = o.value; wrap.classList.remove('open'); boostAncestorsForOverlay(wrap, false);
          if (typeof window.setSalesDateBasis === 'function') window.setSalesDateBasis(o.value); else sel.dispatchEvent(new Event('change', { bubbles: true }));
          upgradeSalesDateBasisDropdown();
        });
        menu.appendChild(item);
      });
    } else if (menu) {
      Array.from(menu.children).forEach((item) => {
        const target = item.dataset.val === sel.value ? '1' : '0';
        if (item.getAttribute('data-selected') !== target) item.setAttribute('data-selected', target);
        const chk = item.querySelector('i.fa-check'); if (chk && chk.style.opacity !== target) chk.style.opacity = target;
      });
    }
  }

  function safeWhitenProductImageFrames() {
    const list = document.getElementById('manager-product-list');
    if (list) {
      if (list.classList.contains('max-h-[850px]')) list.classList.remove('max-h-[850px]');
      const panel = list.parentElement;
      if (panel && !panel.classList.contains('v3-sticky-panel')) {
        panel.classList.add('v3-sticky-panel');
        let anc = panel.parentElement;
        for (let i = 0; i < 4 && anc && anc !== document.body; i++) {
          const cs = window.getComputedStyle(anc);
          if (cs.overflow === 'hidden' || cs.overflowY === 'hidden') anc.classList.add('v3-sticky-ancestor');
          anc = anc.parentElement;
        }
      }
    }
    document.querySelectorAll('[data-z-lg-img-frame="1"]').forEach((el) => {
      if (!isPureImageBox(el)) { el.removeAttribute('data-z-lg-img-frame'); el.classList.remove('v3-img-white-box', 'v3-img-large', 'v3-img-thumb'); el.style.removeProperty('background'); el.style.removeProperty('background-color'); }
    });
    const mainEl = document.getElementById('main-content');
    if (!mainEl) return;
    mainEl.querySelectorAll('img').forEach((img) => {
      if (img.id === 'brand-logo-img' || !img.src) return;
      const box = img.parentElement;
      if (!box || box === mainEl || box.tagName === 'BODY') return;
      if (isPureImageBox(box)) {
        const isLarge = img.id==='preview-thumb-img'||!!box.closest('#viewer-detail-panel,#compare-matrix-container');
        if (box.getAttribute('data-z-lg-img-frame') !== '1') box.setAttribute('data-z-lg-img-frame', '1');
        const want = isLarge ? 'v3-img-large' : 'v3-img-thumb';
        const drop = isLarge ? 'v3-img-thumb' : 'v3-img-large';
        if (!box.classList.contains('v3-img-white-box')) box.classList.add('v3-img-white-box');
        if (!box.classList.contains(want)) box.classList.add(want);
        if (box.classList.contains(drop)) box.classList.remove(drop);
        if (box.classList.contains('rounded-full')) box.classList.remove('rounded-full');
        if (img.classList.contains('rounded-full')) img.classList.remove('rounded-full');
      } else {
        if (box.hasAttribute('data-z-lg-img-frame')) box.removeAttribute('data-z-lg-img-frame');
        if (!img.classList.contains('v3-img-self-white')) img.classList.add('v3-img-self-white');
        if (img.classList.contains('rounded-full')) img.classList.remove('rounded-full');
      }
    });
  }
  window.__LG_V33_SAFE_WHITEN__ = safeWhitenProductImageFrames;
  window.whitenProductImageFrames = safeWhitenProductImageFrames;

  const SUMMARY_PREFIXES = [['등록된 보이러 상품', 'v33-kpi-0'], ['N배송 운영 상품', 'v33-kpi-1'], ['N배송 현재고 총합', 'v33-kpi-2'], ['N배송 발주/입고 필요', 'v33-kpi-3'], ['보이러 총 매출', 'v33-kpi-4']];
  const METRIC_KWS = ['현재고 / 소진일', '주간 / 일간판매', '추천수량', '목표 재고 유지 일수', '리드타임 일괄 조정', '안전재고 버퍼 일수', '성수기 판매량 변동'];
  const HIDE_PATS = ['임의 매입가(VAT별도)를 직접 입력할 수 있습니다', '적용 매입가(일반/공구/폐쇄몰)를 선택하거나', '일반 매입가 우선 대조', '판매자 상품코드·BOM·상품명으로 등록 상품을 연결합니다', '마지막 열에서 매칭 정보 확인 또는 미등록 상품 등록이 가능합니다', '매입/공급 발주서 탭에서 단가별 비교 및 다운로드가 가능합니다', '이미지를 URL로 관리하여 JSON 백업·복구 시 완벽한 호환성을 보장합니다', '소진 가능일 7일 이하'];
  const STRIP_RES = [/\s*\(\s*일반 매입가 우선 대조\s*&\s*적용 매입가 임의 입력 지원\s*\)/g, /\s*\([^)]*소진 가능일 7일 이하[^)]*\)/g, /\s*판매자 상품코드·BOM·상품명으로 등록 상품을 연결합니다\.?/g, /\s*마지막 열에서 매칭 정보 확인 또는 미등록 상품 등록이 가능합니다\.?/g, /\s*적용 매입가\(일반\/공구\/폐쇄몰\)를 선택하거나 숫자 입력창에 임의 매입가\(VAT별도\)를 직접 입력할 수 있습니다\.?/g];

  function cleanupMiscAndSummary() {
    document.querySelectorAll('#main-content .tab-view:not(.hidden) :is(p,span,div,small)').forEach((el) => {
      if (!el.isConnected || el.classList.contains('v31-hidden') || el.closest('button, a, [role="tab"]') || el.querySelector('input, select, textarea, button, table, form')) return;
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!txt || txt.length > 260 || !HIDE_PATS.some((p) => txt.includes(p))) return;
      if (Array.from(el.children).some((c) => HIDE_PATS.some((p) => (c.textContent || '').includes(p)))) return;
      let stripped = txt; STRIP_RES.forEach((re) => { stripped = stripped.replace(re, '').trim(); });
      if (stripped.length === 0 || HIDE_PATS.some((p) => stripped.includes(p))) el.classList.add('v31-hidden');
      else if (el.children.length === 0) el.textContent = stripped;
      else { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null); let n; while ((n = w.nextNode())) { let v = n.nodeValue; STRIP_RES.forEach((re) => { v = v.replace(re, ''); }); if (v !== n.nodeValue) n.nodeValue = v.trim(); } }
    });

    const labelRe = ROW_HIDE_MODE === 'exact' ? /^(폼\s*코드|품\s*코드)$/ : /^(폼\s*코드|품\s*코드|품목\s*코드)$/;
    document.querySelectorAll('#main-content .tab-view:not(.hidden) table tr').forEach((tr) => {
      if (tr.classList.contains('v31-hidden')) return;
      const fc = tr.querySelector('th, td');
      if (fc && labelRe.test((fc.textContent || '').replace(/[:*•\s]+/g, ' ').trim())) tr.classList.add('v31-hidden');
    });

    const drawer = document.getElementById('z-lg-summary-drawer');
    if (drawer && drawer.dataset.v33Aligned !== '1') {
      ['padding-left', 'padding-right'].forEach((p) => drawer.style.setProperty(p, '0px', 'important'));
      drawer.style.setProperty('width', '100%', 'important'); drawer.style.setProperty('max-width', 'none', 'important');
      if (drawer.firstElementChild) {
        ['padding-left', 'padding-right', 'margin-left', 'margin-right'].forEach((p) => drawer.firstElementChild.style.setProperty(p, '0px', 'important'));
        drawer.firstElementChild.style.setProperty('width', '100%', 'important'); drawer.firstElementChild.style.setProperty('max-width', 'none', 'important');
      }
      drawer.querySelectorAll('div, span, p, h2, h3, h4').forEach((el) => {
        if (el.children.length > 2) return;
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txt || txt.length > 50) return;
        for (const [prefix, cls] of SUMMARY_PREFIXES) {
          if (txt.startsWith(prefix)) {
            if (Array.from(el.children).some((c) => (c.textContent || '').trim().startsWith(prefix))) break;
            el.style.removeProperty('color'); el.style.removeProperty('-webkit-text-fill-color'); el.classList.add(cls); break;
          }
        }
      });
      drawer.dataset.v33Aligned = '1';
    }

    document.querySelectorAll('#main-content .tab-view:not(.hidden) div').forEach((el) => {
      const text = (el.textContent || '').trim();
      if (!text || text.length>=180 || !METRIC_KWS.some(kw=>text.includes(kw)))return;
      if (el.classList.contains('v3-card-radius') || el.classList.contains('v3-cat-badge') || isPureImageBox(el)) return;
      const r = el.getBoundingClientRect();
      if (r.width < 90 || r.height < 42 || r.height > 230) return;
      if (parseFloat(window.getComputedStyle(el).borderTopLeftRadius || '0') < 16) return;
      el.classList.add('v3-card-radius');
    });

    if (Date.now() - BOOT_AT < BOOT_GUARD_MS) {
      document.querySelectorAll('[role="status"], [role="alert"], .toast, [id*="toast"], [class*="toast"]').forEach((t) => {
        if ((t.textContent || '').includes(BOOT_TOAST_TEXT)) t.classList.add('v31-hidden');
      });
    }
  }

  function flattenObject(prefix, obj, out) {
    if (!obj || typeof obj !== 'object') return;
    Object.keys(obj).forEach((k) => { const val = obj[k]; const key = `${prefix}.${k}`; if (val && typeof val === 'object' && !Array.isArray(val)) flattenObject(key, val, out); else if (out[key] === undefined) out[key] = Array.isArray(val) ? val.join(', ') : val; });
  }
  function hookExcelExport() {
    if (!window.XLSX || !window.XLSX.utils || typeof window.XLSX.utils.json_to_sheet !== 'function' || window.XLSX.utils.json_to_sheet.__v33Hooked) return;
    const orig = window.XLSX.utils.json_to_sheet;
    const wrapped = function (rows, opts) {
      if (Array.isArray(rows) && rows.length > 0 && typeof rows[0] === 'object') {
        const catalog = Array.isArray(window.products) ? window.products : [];
        const enriched = rows.map((row) => {
          const next = Object.assign({}, row);
          if (next.ecommercePrices && typeof next.ecommercePrices === 'object') { flattenObject('ecommercePrices', next.ecommercePrices, next); delete next.ecommercePrices; }
          if (next.ndelivery && typeof next.ndelivery === 'object') { flattenObject('ndelivery', next.ndelivery, next); delete next.ndelivery; }
          if (catalog.length > 0) {
            const keys = [next.id, next.itemCode, next['품목코드'], next.name, next['상품명']].filter(Boolean).map((v) => String(v).trim());
            const matched = catalog.find((p) => [p.id, p.itemCode, p.name].filter(Boolean).map((v) => String(v).trim()).some((k) => keys.includes(k)));
            if (matched) { if (matched.ecommercePrices) flattenObject('ecommercePrices', matched.ecommercePrices, next); if (matched.nDelivery) flattenObject('ndelivery', matched.nDelivery, next); }
          }
          return next;
        });
        return orig.call(this, enriched, opts);
      }
      return orig.apply(this, arguments);
    };
    wrapped.__v33Hooked = true;
    window.XLSX.utils.json_to_sheet = wrapped;
  }

  let debounceTimer = null;
  function runAllV33Now() {
    if (isApplying) return;
    isApplying = true;
    try {
      wrapShowToast();
      hookCoreRenderers();
      setupNativeSidebarRail();
      injectConsolidatedSettingsCards();
      cleanTopBarsAndMoveButtonsToSettings();
      normalizeViewerDetailPanel();
      hideBomColumnsInSalesTables();
      unifiedStyleCategoryChips();
      unifiedDecorateFallbackBadges();
      upgradeSalesDateBasisDropdown();
      syncDropdownsTopmost();
      safeWhitenProductImageFrames();
      safeNormalizeInteractiveUI();
      cleanupMiscAndSummary();
      hookExcelExport();
    } finally {
      setTimeout(() => { isApplying = false; }, 16);
    }
  }
  function scheduleV33() {
    if (isApplying || debounceTimer) return;
    debounceTimer = setTimeout(() => { debounceTimer = null; requestAnimationFrame(runAllV33Now); }, 30);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', runAllV33Now); else runAllV33Now();
  window.addEventListener('load', () => { runAllV33Now(); setTimeout(runAllV33Now, 250); });
  document.addEventListener('click', e => { if(e.target.closest('#z-lg-rail-toggle,#quoteSheet'))return;setTimeout(() => { unifiedSyncActiveState(); unifiedStyleCategoryChips(); hideBomColumnsInSalesTables(); syncDropdownsTopmost(); safeNormalizeInteractiveUI(); }, 30); }, true);
  document.addEventListener('focusin', (e) => { if (e.target && e.target.tagName === 'INPUT') setTimeout(syncDropdownsTopmost, 30); }, true);

  function attachObserver() {
    const target = document.getElementById('main-content') || document.body;
    if (!target) return;
    new MutationObserver(() => { if (!isApplying) scheduleV33(); }).observe(target, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attachObserver); else attachObserver();
})();
