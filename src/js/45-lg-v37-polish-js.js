
(function () {
  'use strict';

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ===================================================================
   * [0] 하단 하얀색 바(footer) 물리 삭제
   * =================================================================== */
  function removeFooterBar() {
    document.querySelectorAll('footer').forEach((f) => f.remove());
  }

  /* ===================================================================
   * [1] 공급 발주서 · 제품 비교 · 매입 발주서 상단 단일 카드 통합 + 매출 필터 정돈
   * =================================================================== */
  function unifySupplyPoTopHeader() {
    const supply = document.getElementById('po-sub-supply');
    if (!supply) return;
    const vendorChips = document.getElementById('po-vendor-chips');
    if (!vendorChips) return;
    const step1Card = vendorChips.closest('#po-sub-supply > div');
    if (!step1Card || step1Card.dataset.v37Unified === '1') return;

    const topBar = supply.firstElementChild;
    if (topBar !== step1Card && topBar.querySelector('button[onclick*="openOrderHistoryModal"]')) topBar.remove();

    const costBtnGen = document.getElementById('po-cost-btn-general');
    const costBtnGrp = document.getElementById('po-cost-btn-group');
    const costBtnCls = document.getElementById('po-cost-btn-closed');
    const customInput = document.getElementById('po-custom-vendor-input');
    const bulkAddBtn = Array.from(step1Card.querySelectorAll('button')).find((b) => (b.getAttribute('onclick') || '').includes('addAllRecommendedVendorItemsToPo'));


    const costBtnNd = document.getElementById('po-cost-btn-ndelivery');
    if (!costBtnGen || !costBtnGrp || !costBtnCls) return;

    step1Card.classList.add('v37-unified-card');

    // STEP 1 매입가 기준 선택
    const row1 = document.createElement('div');
    row1.className = 'v37-unified-row';

    const leftCost = document.createElement('div');
    leftCost.className = 'v37-unified-group';
    const stepBadge = document.createElement('span');
    stepBadge.className = 'ui-status-pill font-extrabold';
    stepBadge.textContent = 'STEP 1';
    const costLabel = document.createElement('span');
    costLabel.style.cssText = 'font-size:12px;font-weight:700;color:var(--v33-ink-muted,#64748b);margin:0 2px 0 4px;';
    costLabel.innerHTML = '<i class="fa-solid fa-calculator" style="margin-right:4px"></i>매입가 기준';
    leftCost.append(stepBadge, costLabel, costBtnGen, costBtnGrp, costBtnCls, costBtnNd);

    row1.append(leftCost);

    // Row 2: 좌측 거래처 칩 | 우측 거래처명 직접 입력 + 추천 품목 일괄 담기
    const row2 = document.createElement('div');
    row2.className = 'v37-unified-row v37-divider-top';
    row2.appendChild(vendorChips);
    const vendorActs = document.createElement('div');
    vendorActs.className = 'v37-unified-actions';
    if (customInput) vendorActs.appendChild(customInput);
    if (bulkAddBtn) vendorActs.appendChild(bulkAddBtn);
    row2.appendChild(vendorActs);

    step1Card.replaceChildren(row1, row2);




    step1Card.dataset.v37Unified = '1';
  }

  function unifyCompareTopHeader() {
    const compare = document.getElementById('view-compare');
    if (!compare) return;
    const searchInput = document.getElementById('compare-search-input');
    if (!searchInput) return;
    const searchCard = searchInput.closest('#view-compare > div');
    if (!searchCard || searchCard.dataset.v37Unified === '1') return;

    const topBar = compare.firstElementChild;
    const hasSeparateTopBar = topBar && topBar !== searchCard && !!topBar.querySelector('button[onclick*="selectAllProductsToCompare"]');
    if (!hasSeparateTopBar) return;

    const catSel = document.getElementById('compare-cat-filter');
    const subSel = document.getElementById('compare-subtitle-filter');
    const searchWrap = searchInput.parentElement;
    const chipsEl = document.getElementById('compare-selector-chips');
    const chipsRow = chipsEl ? chipsEl.parentElement : null;

    searchCard.classList.add('v37-unified-card');

    const row1 = document.createElement('div');
    row1.className = 'v37-unified-row';

    const leftSearch = document.createElement('div');
    leftSearch.className = 'v37-compare-search-left';
    if (catSel) leftSearch.appendChild(catSel);
    if (subSel) leftSearch.appendChild(subSel);
    if (searchWrap) leftSearch.appendChild(searchWrap);

    const rightActs = document.createElement('div');
    rightActs.className = 'v37-unified-actions';
    Array.from(topBar.querySelectorAll('label, button')).forEach((el) => rightActs.appendChild(el));
    topBar.remove();

    row1.append(leftSearch, rightActs);

    searchCard.replaceChildren(row1);
    if (chipsRow) {
      chipsRow.classList.add('v37-unified-row', 'v37-divider-top');
      searchCard.appendChild(chipsRow);
    }
    searchCard.dataset.v37Unified = '1';
  }

  function unifyBuyPoTopHeader() {
    const buyRoot = document.getElementById('po-sub-purchase');
    if (!buyRoot) return;
    const chBtnNd = document.getElementById('buy-ch-btn-ndelivery');
    if (!chBtnNd) return;
    const step1Card = chBtnNd.closest('#po-sub-purchase > div');
    if (!step1Card || step1Card.dataset.v37Unified === '1') return;

    const topBar = buyRoot.firstElementChild;
    const hasSeparateTopBar = topBar && topBar !== step1Card && !!topBar.querySelector('button[onclick*="exportBuyPoMultiSheetExcel"]');

    const chBtnGrp = document.getElementById('buy-ch-btn-group');
    const chBtnCls = document.getElementById('buy-ch-btn-closed');
    const chBtnGen = document.getElementById('buy-ch-btn-general');
    const typeFilter = document.getElementById('buy-po-vendor-type-filter');
    const toggleQuickBtn = document.getElementById('btn-toggle-buy-po-quick-vendor');
    const quickChips = document.getElementById('buy-po-vendor-quick-chips');
    const quickBox = quickChips ? quickChips.parentElement : null;

    step1Card.classList.add('v37-unified-card');

    // STEP 1 매입가 선택, STEP 3 주문서 작업
    const row1 = document.createElement('div');
    row1.className = 'v37-unified-row';

    const leftChannels = document.createElement('div');
    leftChannels.className = 'v37-unified-group';
    const stepBadge = document.createElement('span');
    stepBadge.className = 'ui-status-pill font-extrabold';
    stepBadge.textContent = 'STEP 1';
    leftChannels.appendChild(stepBadge);
    [chBtnNd, chBtnGrp, chBtnCls, chBtnGen].filter(Boolean).forEach((b) => leftChannels.appendChild(b));

    const rightActs = document.createElement('div');
    rightActs.className = 'v37-unified-actions';
    if (hasSeparateTopBar) {
      Array.from(topBar.querySelectorAll('label, button')).forEach((el) => {
        const oc = String(el.getAttribute('onclick') || '');
        if (oc.includes('downloadBuyPoOrderTemplate')) { el.classList.add('v37-hidden'); return; }
        rightActs.appendChild(el);
      });
      topBar.remove();
    }
    row1.append(leftChannels);
    const preview = document.getElementById('buy-po-preview-summary-wrap');
    if (preview && rightActs.children.length) {
      rightActs.id='buy-order-actions';
      rightActs.setAttribute('role','group');
      rightActs.setAttribute('aria-label','매입 발주서 작업');
      const reset=rightActs.querySelector('button[onclick*="buyPoAll"]');
      if(reset)rightActs.append(reset);
      preview.before(rightActs);
    } else if(rightActs.children.length) row1.append(rightActs);

    // Row 2: 좌측 거래처 구분 필터 + 수동 선택 토글 | 우측 선택 해제 / 전체 체크
    const row2 = document.createElement('div');
    row2.className = 'v37-unified-row v37-divider-top';

    const leftFilter = document.createElement('div');
    leftFilter.className = 'v37-unified-group';
    if (typeFilter) leftFilter.appendChild(typeFilter);
    if (toggleQuickBtn) leftFilter.appendChild(toggleQuickBtn);

    const rightQuickActs = document.createElement('div');
    rightQuickActs.className = 'v37-unified-actions';
    if (quickBox) {
      Array.from(quickBox.querySelectorAll('button')).forEach((b) => {
        if (quickChips && quickChips.contains(b)) return;
        const oc = String(b.getAttribute('onclick') || '');
        if (oc.includes('toggleBuyPoQuickVendorBox')) { b.classList.add('v37-hidden'); return; }
        rightQuickActs.appendChild(b);
      });
    }
    row2.append(leftFilter, rightQuickActs);

    step1Card.replaceChildren(row1, row2);
    if (quickBox) {
      // 불필요한 구 헤더 제거 후 그리드만 유지 (원본 토글 ID/hidden 제어 호환)
      Array.from(quickBox.children).forEach((ch) => { if (ch !== quickChips) ch.remove(); });
      quickBox.style.cssText = 'padding:0;margin:0;border:none;background:transparent;box-shadow:none;';
      step1Card.appendChild(quickBox);
    }
    step1Card.dataset.v37Unified = '1';
  }

  function polishSalesFilterAndTopBar() {
    const sales = document.getElementById('ndelivery-sub-sales');
    if (!sales) return;
    // 설정 모달에 이미 통합된 '매출자료 초기화' 숨김 보장
    sales.querySelectorAll('button').forEach((b) => {
      const oc = String(b.getAttribute('onclick') || '');
      if (oc.includes("confirmResetAction('salesData')")) b.classList.add('v37-hidden');
    });
    const basisSel = document.getElementById('sales-date-basis');
    if (basisSel) {
      const filterCard = basisSel.closest('#ndelivery-sub-sales > div');
      if (filterCard && !filterCard.classList.contains('v37-sales-filter-card')) {
        filterCard.classList.add('v37-sales-filter-card');
      }
    }
  }

  /* ===================================================================
   * [2] 전 화면 버튼 시맨틱 분류기 (업로드/다운로드 동일 리퀴드 글래스 + 아이콘 구분)
   * =================================================================== */
  const ACTIVE_BG_TOKENS = new Set(['bg-slate-900', 'bg-slate-800', 'bg-black', 'bg-sky-600', 'bg-teal-600', 'bg-indigo-600', 'bg-violet-600', 'bg-emerald-600', 'bg-naver-500']);

  function classifyAllSemanticButtons() {
    const roots = [
      document.getElementById('main-content'),
      document.getElementById('custom-modal'),
      document.getElementById('z-lg-settings-modal'),
      document.getElementById('z-lg-excel-modal')
    ].filter(Boolean);

    roots.forEach((root) => {
      (root.id==='main-content'?root.querySelector('.tab-view:not(.hidden)')||root:root).querySelectorAll('button, a.ui-action-btn, label').forEach((el) => {
        if (
          el.getAttribute('role') === 'switch' ||
          el.classList.contains('ui-close-btn') ||
          el.classList.contains('ui-text-btn') ||
          el.classList.contains('v3-compare-chip-close') ||
          el.classList.contains('v3-lg-select-trigger') ||
          el.classList.contains('v3-lg-select-opt') ||
          el.classList.contains('v35-btn-fav') ||
          el.classList.contains('v35-btn-copy') ||
          el.closest('#viewer-category-bar')
        ) return;

        const tag = el.tagName;
        const hasFileInput = tag === 'LABEL' && !!el.querySelector('input[type="file"]');
        if (tag === 'LABEL' && !hasFileInput) return;

        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        const oc = String(el.getAttribute('onclick') || '');
        const id = String(el.id || '');
        const tokens = String(el.className || '').split(/\s+/);

        let role = 'neutral';

        // 1) 선택/활성 전용 토글 그룹만 슬레이트 차콜 허용
        const isToggleGroupBtn =
          el.hasAttribute('data-z-lg-sub-active') ||
          id.startsWith('po-cost-btn-') ||
          id.startsWith('buy-ch-btn-') ||
          id.startsWith('btn-group-') ||
          id.startsWith('sales-product-sort-') ||
          !!el.closest('#buy-po-vendor-quick-chips, #po-vendor-chips, #po-vendor-note-filter-bar, .ui-subtab-group, [data-z-lg-seg="1"]');

        if (isToggleGroupBtn) {
          let isActive = false;
          if (el.closest('#buy-po-vendor-quick-chips')) {
            const hasChecked = !!el.querySelector('.fa-square-check, .fa-circle-check, .fa-check-square, .fa-check-circle');
            const hasUnchecked = !!el.querySelector('.fa-square:not(.fa-square-check), .fa-circle:not(.fa-circle-check)');
            isActive = hasChecked || (!hasUnchecked && tokens.some((t) => ACTIVE_BG_TOKENS.has(t)));
          } else if (el.hasAttribute('data-z-lg-sub-active')) {
            isActive = el.getAttribute('data-z-lg-sub-active') === '1';
          } else {
            isActive =
              el.classList.contains('active') ||
              el.classList.contains('is-active') ||
              el.getAttribute('aria-selected') === 'true' ||
              el.getAttribute('aria-pressed') === 'true' ||
              tokens.some((t) => ACTIVE_BG_TOKENS.has(t));
          }
          role = isActive ? 'active' : 'neutral';
        }
        // 2) 업로드 · 데이터 입력 (통일 리퀴드 글래스 + 블루 아이콘)
        else if (
          hasFileInput ||
          oc.includes('openSalesPasteModal') ||
          oc.includes('importJson') ||
          /업로드|붙여넣기|불러오기|복구/.test(txt)
        ) {
          role = 'io-upload';
        }
        // 3) 다운로드 · 엑셀 추출 · 양식 받기 (통일 리퀴드 글래스 + 에메랄드 아이콘)
        else if (
          /다운로드|엑셀|양식/.test(txt) && !/양식\s*관리|양식\s*적용/.test(txt) ||
          /export|download/i.test(oc) ||
          id === 'z-set-spec-excel' ||
          id === 'z-ex-dl-selected'
        ) {
          role = 'io-download';
        }
        // 4) 삭제 · 초기화 · 제외 (소프트 로즈 글래스)
        else if (
          /삭제|초기화|비우기|^제외$/.test(txt) ||
          /confirmReset|Delete|remove/i.test(oc) ||
          tokens.includes('bg-rose-500') ||
          tokens.includes('bg-rose-50') ||
          tokens.includes('text-rose-600')
        ) {
          role = 'danger';
        }
        // 5) 저장 · 신규 등록 · 정보 수정 · 일괄적용 (소프트 인디고 블루)
        else if (
          /저장하기|공급가 저장|신규 상품 등록|이 상품 정보 수정하기|일괄적용|^적용$|거래처 및 채널 관리/.test(txt) ||
          oc.includes('saveProductFromManager') ||
          oc.includes('saveSection3VendorsOnly') ||
          oc.includes('requestSwitchManagerProduct(null)')
        ) {
          role = 'primary';
        }
        // 6) 일반 보조 (클린 프로스트 글래스 — '개별 거래처 선택 해제' 포함)
        else {
          role = 'neutral';
        }

        // 구 테마의 primary 강제 속성이 입출력/보조 버튼에 남지 않도록 정리
        if (role !== 'active' && role !== 'primary' && el.hasAttribute('data-z-lg-primary')) {
          el.removeAttribute('data-z-lg-primary');
        }
        if (el.getAttribute('data-v37-role') !== role) {
          el.setAttribute('data-v37-role', role);
        }
      });
    });
  }

  /* ===================================================================
   * [3] 사이드바 '상품 관리' 이동 / 상품 뷰어 2행 고정 헤더 / 공급 STEP 3 / N배송 / 매입 드롭다운
   * =================================================================== */
  function syncMovedManagerActive() {
    const mgrBtn = document.getElementById('tab-btn-manager');
    const vMgr = document.getElementById('view-manager');
    if (!mgrBtn || !vMgr) return;
    const isOpen = !vMgr.classList.contains('hidden');
    if (isOpen) { if (mgrBtn.getAttribute('data-z-lg-active') !== '1') mgrBtn.setAttribute('data-z-lg-active', '1'); }
    else if (mgrBtn.hasAttribute('data-z-lg-active')) mgrBtn.removeAttribute('data-z-lg-active');
  }

  function moveManagerButtonAboveDarkToggle() {
    const foot = document.getElementById('z-lg-rail-foot');
    const themeBtn = document.getElementById('z-lg-theme-btn');
    const mgrBtn = document.getElementById('tab-btn-manager');
    if (!foot || !themeBtn || !mgrBtn) return;
    if (mgrBtn.parentElement !== foot || mgrBtn.nextElementSibling !== themeBtn) {
      mgrBtn.title = '상품 정보 관리';
      mgrBtn.innerHTML = '<i class="fa-solid fa-pen-ruler"></i><span>상품 관리</span>';
      themeBtn.insertAdjacentElement('beforebegin', mgrBtn);
    }
    if (typeof window.__LG_V33_SYNC_ACTIVE__ === 'function' && !window.__LG_V33_SYNC_ACTIVE__.__v37Wrapped) {
      const origSync = window.__LG_V33_SYNC_ACTIVE__;
      const wrapped = function () { const r = origSync.apply(this, arguments); syncMovedManagerActive(); return r; };
      wrapped.__v37Wrapped = true;
      window.__LG_V33_SYNC_ACTIVE__ = wrapped;
    }
    syncMovedManagerActive();
  }

  function syncViewerSplitContainers() {
    const listEl = document.getElementById('viewer-product-list');
    const detailPanel = document.getElementById('viewer-detail-panel');
    if (!listEl || !detailPanel) return;
    let leftCol = listEl.parentElement, rightCol = detailPanel, grid = null, curL = listEl.parentElement;
    while (curL && curL !== document.body) {
      if (curL.parentElement && curL.parentElement.contains(detailPanel)) {
        grid = curL.parentElement; leftCol = curL;
        let curR = detailPanel;
        while (curR && curR.parentElement !== grid) curR = curR.parentElement;
        if (curR && curR.parentElement === grid) rightCol = curR;
        break;
      }
      curL = curL.parentElement;
    }
    if (grid && leftCol && rightCol && leftCol !== rightCol) {
      grid.classList.add('v35-viewer-split-grid');
      leftCol.classList.add('v35-viewer-list-panel');
      rightCol.classList.add('v35-viewer-detail-col');
    }
  }

  function restructureViewerDetailHeader() {
    const detail = document.getElementById('viewer-detail-panel');
    if (!detail) return;
    const topCard = detail.firstElementChild;
    if (!topCard) return;

    if (topCard.dataset.v37HeaderFixed !== '1') {
      const editMainBtn = Array.from(topCard.querySelectorAll('button')).find((b) => (b.textContent || '').includes('이 상품 정보 수정하기'));
      if (editMainBtn) {
        const actionGroup = editMainBtn.parentElement;
        const headerFlex = actionGroup ? actionGroup.parentElement : null;
        if (actionGroup && headerFlex && !headerFlex.classList.contains('v35-detail-title-row')) {
          const leftBlock = Array.from(headerFlex.children).find((c) => c !== actionGroup);
          if (leftBlock) {
            const metaRow = leftBlock.firstElementChild;
            const h2El = leftBlock.querySelector('h2');
            const subEl = leftBlock.querySelector('p');
            if (metaRow && h2El && metaRow !== h2El && metaRow.tagName !== 'H2' && !metaRow.contains(h2El)) {
              headerFlex.classList.remove('v33-detail-top-bar');
              headerFlex.classList.add('v35-detail-header-shell');
              metaRow.className = 'v35-detail-meta-row';

              const titleRow = document.createElement('div');
              titleRow.className = 'v35-detail-title-row';
              const titleGroup = document.createElement('div');
              titleGroup.className = 'v35-detail-title-group';
              titleGroup.appendChild(h2El);
              const subNode = subEl || document.createElement('p');
              if (!subEl || !(subNode.textContent || '').trim()) subNode.textContent = '\u00A0';
              titleGroup.appendChild(subNode);

              actionGroup.className = 'v35-detail-action-group';
              actionGroup.querySelectorAll('button, a').forEach((el) => el.classList.add('v33-detail-top-btn'));
              titleRow.append(titleGroup, actionGroup);
              headerFlex.replaceChildren(metaRow, titleRow);
              topCard.dataset.v37HeaderFixed = '1';
            }
          }
        }
      }
    }

    const metaRowNow = topCard.querySelector('.v35-detail-meta-row');
    if (metaRowNow) {
      metaRowNow.querySelectorAll('button').forEach((btn) => {
        const oc = String(btn.getAttribute('onclick') || '');
        const txt = (btn.textContent || '').trim();
        btn.classList.add('v33-detail-top-btn');
        if (oc.includes('toggleFavoriteProduct')) { btn.classList.add('v35-btn-fav'); btn.setAttribute('data-fav', txt.includes('즐겨찾기 상품') ? '1' : '0'); }
        else if (oc.includes('copyCodeBadgeValue')) btn.classList.add('v35-btn-copy');
      });
      metaRowNow.querySelectorAll('span.ui-status-pill').forEach((sp) => {
        const txt = (sp.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt === 'N배송 운영' || txt === 'N배송 미운영') {
          const isOn = txt === 'N배송 운영';
          sp.classList.add('v35-status-nd'); sp.setAttribute('data-nd', isOn ? '1' : '0');
          if (!sp.querySelector('.v35-nd-dot')) {
            const dot = document.createElement('span'); dot.className = 'v35-nd-dot';
            dot.style.backgroundColor = isOn ? '#10b981' : '#94a3b8'; sp.prepend(dot);
          }
        }
      });
    }
  }

  function hookViewerDetailV37() {
    if (typeof window.renderViewerDetail === 'function' && !window.renderViewerDetail.__v37Wrapped) {
      const orig = window.renderViewerDetail;
      window.renderViewerDetail = function () {
        const r = orig.apply(this, arguments);
        restructureViewerDetailHeader();
        syncViewerSplitContainers();
        classifyAllSemanticButtons();
        return r;
      };
      window.renderViewerDetail.__v37Wrapped = true;
    }
  }
  hookViewerDetailV37();

  function repairSupplyPoStep3Layout() {
    const step2 = document.getElementById('po-step2-panel');
    if (!step2 || !step2.parentElement) return;
    const step3 = Array.from(step2.parentElement.children).find((el) => el !== step2);
    if (!step3) return;
    step3.classList.add('v36-po-step3-panel');

    const divs = Array.from(step3.querySelectorAll('div'));
    const kpiGrid = divs.find((d) => {
      if (d.children.length !== 4) return false;
      const t = d.textContent || '';
      return t.includes('선택 품목') && t.includes('예상 총 마진') &&
        !Array.from(d.children).some((c) => (c.textContent || '').includes('예상 총 마진') && (c.textContent || '').includes('선택 품목'));
    });
    if (kpiGrid) {
      kpiGrid.classList.add('v36-po-kpi-grid');
      Array.from(kpiGrid.children).forEach((card) => card.classList.add('v36-po-kpi-card'));
    }
    const quoteCandidates = divs.filter((d) => !d.querySelector('table') && (d.textContent || '').includes('목표 마진') && (d.textContent || '').includes('상시가 할인'));
    if (quoteCandidates.length > 0) quoteCandidates[quoteCandidates.length - 1].classList.add('v36-po-quote-bar');
  }

  function polishNDeliveryHeaderAndStep1() {
    const sub = document.getElementById('ndelivery-sub-delivery');
    if (!sub) return;
    sub.querySelectorAll('button').forEach((b) => { if (String(b.getAttribute('onclick') || '').includes('toggleNDeliveryStep1')) b.classList.add('v37-hidden'); });
    const topBox = sub.firstElementChild;
    if (!topBox) return;
    topBox.querySelectorAll('h2, div, span').forEach((el) => {
      if (el.classList.contains('v37-hidden') || el.querySelector('input, select, button, table')) return;
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!txt || txt.length > 90) return;
      if (txt.includes('파렛트(PLT) 단위 추천수량') || txt === 'N배송 납품 관리' || txt.includes('리드타임 일괄 시뮬레이터')) {
        if (!Array.from(el.children).some((c) => { const ct = (c.textContent || '').trim(); return ct.includes('파렛트(PLT) 단위 추천수량') || ct === 'N배송 납품 관리'; })) {
          el.classList.add('v37-hidden');
        }
      }
    });
    topBox.querySelectorAll('div').forEach((d) => {
      if (d.classList.contains('v37-hidden') || d.querySelector('input, select, button')) return;
      if (d.children.length > 0 && Array.from(d.children).every((c) => c.classList.contains('v37-hidden'))) d.classList.add('v37-hidden');
    });
  }

  function boostAncestors(el, on) {
    let anc = el ? el.parentElement : null;
    while (anc && anc !== document.body && anc !== document.documentElement) {
      if (on) {
        const cs = window.getComputedStyle(anc);
        anc.classList.add('v3-dropdown-ancestor-boost');
        if (cs.position === 'static') anc.classList.add('v3-dropdown-ancestor-rel');
      } else { anc.classList.remove('v3-dropdown-ancestor-boost', 'v3-dropdown-ancestor-rel'); }
      anc = anc.parentElement;
    }
  }

  function renderBuyPoAutocomplete() {
    const inputEl = document.getElementById('buy-po-picker-search');
    const dropEl = document.getElementById('buy-po-ac-list');
    if (!inputEl || !dropEl) return;
    const q = (inputEl.value || '').trim().toLowerCase();
    const catFilter = (document.getElementById('buy-po-picker-cat')?.value) || 'ALL';
    const allProds = Array.isArray(window.products) ? window.products : [];
    const list = allProds.filter((p) => {
      if (typeof window.isProductEligibleForBuyPo === 'function' && !window.isProductEligibleForBuyPo(p)) return false;
      if (catFilter !== 'ALL' && p.category !== catFilter) return false;
      if (!q) return true;
      const bom = typeof window.getProductBomCode === 'function' ? window.getProductBomCode(p) : '';
      return [p.name, p.subtitle, p.itemCode, bom, p.barcode, p.category].some((f) => String(f || '').toLowerCase().includes(q));
    }).sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ko', { numeric: true }));

    const headerHtml = '<div><span><i class="fa-solid fa-wand-magic-sparkles" style="margin-right:5px"></i>전체 연관 제품 (' + list.length + '건) — 클릭하여 바로 선택</span><button type="button" id="buy-po-ac-close" class="ui-close-btn" style="position:static;transform:none;width:24px;height:24px"><i class="fa-solid fa-xmark"></i></button></div>';
    if (list.length === 0) {
      dropEl.innerHTML = headerHtml + '<div style="justify-content:center;color:var(--v33-ink-muted,#64748b);font-size:12px">일치하는 등록 상품이 없습니다.</div>';
    } else {
      dropEl.innerHTML = headerHtml + list.slice(0, 40).map((p) => {
        const badge = typeof window.renderSigCatBadge === 'function' ? window.renderSigCatBadge(p.category) : '';
        return '<div data-buy-ac-name="' + escHtml(p.name) + '"><div style="min-width:0"><div style="font-size:12px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(p.name) + '</div>' + (p.subtitle ? '<div style="font-size:11px;color:var(--v33-ink-muted,#64748b);margin-top:2px">' + escHtml(p.subtitle) + '</div>' : '') + '</div>' + badge + '</div>';
      }).join('');
    }
    const closeBtn = dropEl.querySelector('#buy-po-ac-close');
    if (closeBtn) closeBtn.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); dropEl.classList.add('hidden'); boostAncestors(dropEl, false); });
    dropEl.querySelectorAll('[data-buy-ac-name]').forEach((row) => {
      row.addEventListener('mousedown', (e) => {
        e.preventDefault(); inputEl.value = row.getAttribute('data-buy-ac-name') || '';
        dropEl.classList.add('hidden'); boostAncestors(dropEl, false);
        if (typeof window.renderBuyPoProductPicker === 'function') window.renderBuyPoProductPicker();
      });
    });
    dropEl.classList.remove('hidden'); boostAncestors(dropEl, true);
  }

  function setupBuyPoSearchDropdown() {
    const inputEl = document.getElementById('buy-po-picker-search');
    if (!inputEl || !inputEl.parentElement) return;
    if (!document.getElementById('buy-po-ac-list')) {
      const dd = document.createElement('div'); dd.id = 'buy-po-ac-list';
      dd.className = 'autocomplete-dropdown hidden absolute left-0 right-0 top-full mt-1';
      inputEl.parentElement.appendChild(dd);
    }
    if (!inputEl.dataset.v37AcBound) {
      inputEl.dataset.v37AcBound = '1';
      inputEl.addEventListener('focus', renderBuyPoAutocomplete);
      inputEl.addEventListener('click', renderBuyPoAutocomplete);
      inputEl.addEventListener('input', renderBuyPoAutocomplete);
    }
    if (!window.__v37AcOutsideBound) {
      window.__v37AcOutsideBound = true;
      document.addEventListener('mousedown', (e) => {
        const dd = document.getElementById('buy-po-ac-list');
        if (!dd || dd.classList.contains('hidden')) return;
        if (dd.parentElement && dd.parentElement.contains(e.target)) return;
        dd.classList.add('hidden'); boostAncestors(dd, false);
      }, true);
    }
  }

  let scheduled = false;
  function runV37() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      removeFooterBar();
      hookViewerDetailV37();
      moveManagerButtonAboveDarkToggle();
      syncViewerSplitContainers();
      restructureViewerDetailHeader();
      unifySupplyPoTopHeader();
      unifyCompareTopHeader();
      unifyBuyPoTopHeader();
      polishSalesFilterAndTopBar();
      repairSupplyPoStep3Layout();
      polishNDeliveryHeaderAndStep1();
      setupBuyPoSearchDropdown();
      classifyAllSemanticButtons();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', runV37); else runV37();
  window.addEventListener('load', () => { runV37(); setTimeout(runV37, 250); });
  document.addEventListener('click', e => !e.target.closest('#z-lg-rail-toggle,#quoteSheet') && setTimeout(() => { syncMovedManagerActive(); repairSupplyPoStep3Layout(); classifyAllSemanticButtons(); }, 35), true);

  function attachV37Observer() {
    const target = document.getElementById('main-content') || document.body;
    if (!target) return;
    new MutationObserver(runV37).observe(target, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attachV37Observer); else attachV37Observer();
})();
