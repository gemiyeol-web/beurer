
(function () {
  'use strict';

  const ACTIVE_BG_RE = /\b(?:bg-teal-600|bg-sky-600|bg-indigo-600|bg-violet-600|bg-slate-900|bg-naver-500)\b/;

  /* ===================================================================
   * [1] N배송 '추천 파렛트 올림 단위' 숨김 (1 PLT 기본값 유지) + 공급/매입 라벨 정리
   * =================================================================== */
  function hidePalletRoundingOption() {
    const ndRoot = document.getElementById('view-ndelivery');
    if (!ndRoot) return;
    ndRoot.querySelectorAll('select').forEach((sel) => {
      const box = sel.closest('label') || sel.parentElement;
      const boxTxt = (box ? box.textContent : '') || '';
      const optTxt = Array.from(sel.options || []).map((o) => o.textContent || '').join(' ');
      if (boxTxt.includes('추천 파렛트 올림 단위') || optTxt.includes('1 PLT 단위 올림')) {
        const defOpt = Array.from(sel.options || []).find((o) => (o.textContent || '').includes('1 PLT'));
        if (defOpt && sel.value !== defOpt.value) {
          sel.value = defOpt.value;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (box && !box.querySelector('table')) {
          box.classList.add('v48-hidden');
          // 바깥 래퍼가 이 컨트롤만 담고 있었다면 빈 껍데기도 숨김
          const wrap = box.parentElement;
          if (wrap && !wrap.querySelector('table') && Array.from(wrap.children).every((c) => c.classList.contains('v48-hidden'))) {
            wrap.classList.add('v48-hidden');
          }
        } else {
          sel.classList.add('v48-hidden');
        }
      }
    });
  }

  function cleanCostLabelsAndNames() {
    const supply = document.getElementById('po-sub-supply');
    if (supply) {
      supply.querySelectorAll('span').forEach((sp) => {
        if (sp.closest('button') || sp.classList.contains('v48-hidden')) return;
        const txt = (sp.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt === '매입가 기준' || txt === '매입가 기준:') sp.classList.add('v48-hidden');
      });
    }
    [
      ['buy-ch-btn-ndelivery', '① N배송 매입가'],
      ['buy-ch-btn-group',     '② 공동구매 매입가'],
      ['buy-ch-btn-closed',    '③ 폐쇄몰 매입가'],
      ['buy-ch-btn-general',   '④ 일반 매입가']
    ].forEach(([id, label]) => {
      const btn = document.getElementById(id);
      if (btn && btn.textContent.replace(/\s+/g, ' ').trim() !== label) btn.textContent = label;
    });
  }

  /* ===================================================================
   * [2] 매출 분석: [일별 매출 추이 | 월별 매출 추이 | 제품별 순위 | 상세 주문 내역] 통합
   *     + 상단 업로드/붙여넣기/다운로드 캡슐을 우측 집계 단위 자리에 통합 배치
   * =================================================================== */
  function unifySalesSubviewAndActions() {
    const sales = document.getElementById('ndelivery-sub-sales');
    if (!sales) return;

    const btnTrend = document.getElementById('btn-sales-view-trend');
    const btnProd = document.getElementById('btn-sales-view-product');
    const btnRec = document.getElementById('btn-sales-view-records');
    const btnDaily = document.getElementById('btn-group-daily');
    const btnMonthly = document.getElementById('btn-group-monthly');
    if (!btnTrend || !btnProd || !btnRec) return;

    const tabPill = btnTrend.parentElement;
    const subviewBar = tabPill ? tabPill.closest('#ndelivery-sub-sales > div') : null;
    if (!tabPill || !subviewBar) return;

    subviewBar.classList.add('v48-sales-unified-bar');

    // 1) 일별/월별 매출 추이 2버튼을 동일 세그먼트 안에 합치기 (원본 ID는 숨겨 100% 호환)
    if (!document.getElementById('v48-sales-tab-daily')) {
      btnTrend.hidden = true;
      btnTrend.classList.add('v48-hidden');

      const dBtn = document.createElement('button');
      dBtn.type = 'button';
      dBtn.id = 'v48-sales-tab-daily';
      dBtn.innerHTML = '<i class="fa-solid fa-chart-column"></i><span>일별 매출 추이</span>';
      dBtn.addEventListener('click', (e) => {
        e.preventDefault();
        moveSegDropletTo(tabPill, dBtn, true);
        const trendPanel = document.getElementById('sales-view-trend');
        if (trendPanel && trendPanel.classList.contains('hidden')) btnTrend.click();
        if (btnDaily) btnDaily.click();
      });

      const mBtn = document.createElement('button');
      mBtn.type = 'button';
      mBtn.id = 'v48-sales-tab-monthly';
      mBtn.innerHTML = '<i class="fa-solid fa-calendar-days"></i><span>월별 매출 추이</span>';
      mBtn.addEventListener('click', (e) => {
        e.preventDefault();
        moveSegDropletTo(tabPill, mBtn, true);
        const trendPanel = document.getElementById('sales-view-trend');
        if (trendPanel && trendPanel.classList.contains('hidden')) btnTrend.click();
        if (btnMonthly) btnMonthly.click();
      });

      btnTrend.insertAdjacentElement('afterend', mBtn);
      btnTrend.insertAdjacentElement('afterend', dBtn);

      // 우측 버튼 라벨 간결화 (상세 주문 내역 건수 배지 #sales-records-count-badge 그대로 유지)
      btnProd.innerHTML = '<i class="fa-solid fa-trophy"></i><span>제품별 순위</span>';
      const recBadge = document.getElementById('sales-records-count-badge');
      btnRec.innerHTML = '<i class="fa-solid fa-list-ul"></i><span>상세 주문 내역</span>';
      if (recBadge) btnRec.appendChild(recBadge);
    }

    // 2) 기존 우측 '집계 단위: 일별/월별' 컨테이너 숨김 (원본 버튼은 DOM 유지)
    if (btnDaily) {
      let grpBox = btnDaily.parentElement;
      while (grpBox && grpBox.parentElement && grpBox.parentElement !== subviewBar) {
        grpBox = grpBox.parentElement;
      }
      if (grpBox && grpBox !== tabPill && !grpBox.contains(btnProd)) {
        grpBox.classList.add('v48-hidden');
      }
    }

    // 3) 상단 액션 바(주문 엑셀 누적 업로드 / 붙여넣기 / 다운로드)를 우측 집계 단위 자리로 이동
    if (!subviewBar.querySelector('.v48-sales-moved-actions')) {
      const topBar = sales.firstElementChild;
      if (topBar && topBar !== subviewBar && topBar.querySelector('input[type="file"], button[onclick*="openSalesPasteModal"], button[onclick*="export"]')) {
        const cap = document.createElement('div');
        cap.className = 'v37-unified-actions v48-sales-moved-actions';
        Array.from(topBar.querySelectorAll('label, button')).forEach((el) => {
          if (el.classList.contains('v31-hidden') || el.classList.contains('v37-hidden') || el.classList.contains('v48-hidden')) return;
          cap.appendChild(el);
        });
        if (cap.children.length > 0) {
          subviewBar.appendChild(cap);
          topBar.remove();
        }
      }
    }
  }

  /* ===================================================================
   * [3] 가로/세로 3D 물방울 엔진 (680ms ~ 920ms + 중첩 원천 차단)
   * =================================================================== */
  function animateHorizontalDroplet(container, thumb, targetBtn, animate, forcedPrev) {
    if (!container || !thumb || !targetBtn) return;
    if (targetBtn.offsetWidth === 0 || targetBtn.offsetHeight === 0) return;
    thumb.classList.remove('v48-drop-hidden');

    const nextX = targetBtn.offsetLeft;
    const nextY = targetBtn.offsetTop;
    const nextW = targetBtn.offsetWidth;
    const nextH = targetBtn.offsetHeight;
    const prevX = forcedPrev ? forcedPrev.x : parseFloat(thumb.dataset.lastX || 'NaN');
    const prevY = forcedPrev ? forcedPrev.y : parseFloat(thumb.dataset.lastY || 'NaN');
    const prevW = forcedPrev ? forcedPrev.w : parseFloat(thumb.dataset.lastW || 'NaN');
    const dist = isNaN(prevX) ? 0 : Math.hypot(nextX - prevX, (isNaN(prevY) ? 0 : nextY - prevY));

    if (thumb.__v48Anim) {
      try { thumb.__v48Anim.cancel(); } catch (_) {}
      thumb.__v48Anim = null;
    }

    thumb.style.transform = `translate3d(${nextX}px, ${nextY}px, 0) scale(1, 1)`;
    thumb.style.width = `${nextW}px`;
    thumb.style.height = `${nextH}px`;
    thumb.dataset.lastX = String(nextX);
    thumb.dataset.lastY = String(nextY);
    thumb.dataset.lastW = String(nextW);
    thumb.dataset.lastH = String(nextH);

    if (!animate || isNaN(prevX) || dist < 2 || typeof thumb.animate !== 'function') return;

    const startY = isNaN(prevY) ? nextY : prevY;
    const midX = prevX + (nextX - prevX) * 0.50;
    const midY = startY + (nextY - startY) * 0.50;
    const stretchX = Math.min(1.22, 1.09 + dist / 1400);
    const squashY = Math.max(0.82, 0.90 - dist / 2600);
    const midW = Math.max(prevW, nextW) * 1.05;
    const dur = Math.min(920, Math.max(680, 580 + dist * 0.55));

    container.__v48LockUntil = Date.now() + dur + 80;
    thumb.__v48Anim = thumb.animate(
      [
        { transform: `translate3d(${prevX}px, ${startY}px, 0) scale(1, 1)`, width: `${prevW}px`, offset: 0 },
        { transform: `translate3d(${prevX + (nextX - prevX) * 0.22}px, ${startY + (nextY - startY) * 0.22}px, 0) scale(${stretchX * 0.98}, ${squashY * 1.02})`, width: `${midW}px`, offset: 0.24 },
        { transform: `translate3d(${midX}px, ${midY}px, 0) scale(${stretchX}, ${squashY})`, width: `${midW}px`, offset: 0.50 },
        { transform: `translate3d(${nextX}px, ${nextY}px, 0) scale(0.96, 1.05)`, width: `${nextW}px`, offset: 0.84 },
        { transform: `translate3d(${nextX}px, ${nextY}px, 0) scale(1, 1)`, width: `${nextW}px`, offset: 1 }
      ],
      { duration: dur, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'none' }
    );
  }

















































  /* ===================================================================
   * [4] 중첩 캡슐 자동 방어 + 전 화면 세그먼트 물방울 관리
   * =================================================================== */
  function unwrapIfNested(pill) {
    if (!pill) return pill;
    let cur = pill;
    while (cur.parentElement && cur.parentElement.matches('.v41-seg-pill, .v47-droplet-pill, .v48-droplet-pill')) {
      const outer = cur.parentElement;
      outer.querySelectorAll(':scope > .v43-droplet-thumb, :scope > .v44-droplet-thumb, :scope > .v45-droplet-thumb, :scope > .v46-droplet-thumb, :scope > .v47-droplet-thumb, :scope > .v48-droplet-thumb').forEach((t) => t.remove());
      while (cur.firstChild) outer.appendChild(cur.firstChild);
      cur.remove();
      cur = outer;
    }
    return cur;
  }

  function ensureSinglePillForIds(ids, isSmall) {
    const btns = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (btns.length < 2) return null;
    const existing = btns[0].closest('.v41-seg-pill, .v47-droplet-pill, .v48-droplet-pill');
    if (existing) {
      const clean = unwrapIfNested(existing);
      clean.classList.add('v41-seg-pill', 'v48-droplet-pill');
      return clean;
    }
    const pill = document.createElement('div');
    pill.className = isSmall ? 'v41-seg-pill v48-droplet-pill v48-pill-sm' : 'v41-seg-pill v48-droplet-pill';
    btns[0].insertAdjacentElement('beforebegin', pill);
    btns.forEach((b) => pill.appendChild(b));
    return pill;
  }

  function findActiveSegButton(pill) {
    const btns = Array.from(pill.querySelectorAll(':scope > button:not(#subtab-btn-sales):not(.v48-hidden)'));
    if (!btns.length) return null;

    if (pill.id === 'v48-sales-basis-pill') {
      const sel = document.getElementById('sales-date-basis');
      const val = sel ? sel.value : '';
      return btns.find((b) => b.dataset.v48Basis === val) || btns[0];
    }
    // 통합 4탭 매출 서브뷰
    const sDaily = btns.find((b) => b.id === 'v48-sales-tab-daily');
    const sMonthly = btns.find((b) => b.id === 'v48-sales-tab-monthly');
    if (sDaily && sMonthly) {
      const pProd = document.getElementById('sales-view-product');
      const pRec = document.getElementById('sales-view-records');
      if (pProd && !pProd.classList.contains('hidden')) return document.getElementById('btn-sales-view-product');
      if (pRec && !pRec.classList.contains('hidden')) return document.getElementById('btn-sales-view-records');
      const origM = document.getElementById('btn-group-monthly');
      if (origM && ACTIVE_BG_RE.test(String(origM.className || ''))) return sMonthly;
      return sDaily;
    }
    const sumBtn = btns.find((b) => b.id === 'buy-view-btn-summary');
    const subBtn = btns.find((b) => b.id === 'buy-view-btn-subtotal');
    if (sumBtn && subBtn) {
      const subWrap = document.getElementById('buy-po-preview-subtotal-wrap');
      return (subWrap && !subWrap.classList.contains('hidden')) ? subBtn : sumBtn;
    }
    const ndStockBtn = btns.find((b) => b.id === 'subtab-btn-stock');
    const ndDelBtn = btns.find((b) => b.id === 'subtab-btn-delivery');
    if (ndStockBtn && ndDelBtn) {
      const stPanel = document.getElementById('ndelivery-sub-stock');
      return (stPanel && !stPanel.classList.contains('hidden')) ? ndStockBtn : ndDelBtn;
    }

    const byClass = btns.find((b) => ACTIVE_BG_RE.test(String(b.className || '')));
    if (byClass) return byClass;
    const bySubAttr = btns.find((b) => b.getAttribute('data-z-lg-sub-active') === '1');
    if (bySubAttr) return bySubAttr;
    return btns.find((b) => b.getAttribute('data-v37-role') === 'active') || btns[0];
  }

  function moveSegDropletTo(pill, targetBtn, animate) {
    if (!pill || !targetBtn) return;
    const thumb = pill.querySelector(':scope > .v48-droplet-thumb');
    if (!thumb) return;
    if (!animate && pill.__v48LockUntil && Date.now() < pill.__v48LockUntil) return;

    Array.from(pill.querySelectorAll(':scope > button')).forEach((b) => {
      b.setAttribute('data-v48-seg-on', b === targetBtn ? '1' : '0');
    });
    animateHorizontalDroplet(pill, thumb, targetBtn, animate, null);
  }

  function enhancePillWithDroplet(pill, animate, isSmall) {
    if (!pill) return;
    pill = unwrapIfNested(pill);
    pill.classList.remove('v45-droplet-pill', 'v45-pill-sm', 'v46-droplet-pill', 'v46-pill-sm', 'v47-droplet-pill', 'v47-pill-sm');
    pill.classList.add('v48-droplet-pill');
    if (isSmall) pill.classList.add('v48-pill-sm');

    pill.querySelectorAll(':scope > .v43-droplet-thumb, :scope > .v44-droplet-thumb, :scope > .v45-droplet-thumb, :scope > .v46-droplet-thumb, :scope > .v47-droplet-thumb').forEach((old) => old.remove());

    if (!pill.querySelector(':scope > .v48-droplet-thumb')) {
      const thumb = document.createElement('span');
      thumb.className = 'v48-droplet-thumb';
      thumb.setAttribute('aria-hidden', 'true');
      pill.prepend(thumb);
    }

    const activeBtn = findActiveSegButton(pill);
    if (activeBtn) moveSegDropletTo(pill, activeBtn, !!animate);
  }

  function buildSalesDateBasisDropletToggle() {
    const sel = document.getElementById('sales-date-basis');
    if (!sel) return;
    const hostLabel = sel.closest('label') || sel.parentElement;
    if (!hostLabel || !hostLabel.parentElement) return;

    const oldV47 = document.getElementById('v47-sales-basis-pill');
    if (oldV47) oldV47.remove();

    let pill = document.getElementById('v48-sales-basis-pill');
    const opts = Array.from(sel.options || []);
    if (opts.length < 2) return;

    const confirmOpt = opts.find((o) => (o.textContent || '').includes('구매확정')) || opts[0];
    const shipOpt = opts.find((o) => (o.textContent || '').includes('발송')) || opts[1];

    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'v48-sales-basis-pill';
      pill.className = 'v48-droplet-pill v48-pill-sm';

      const b1 = document.createElement('button');
      b1.type = 'button';
      b1.dataset.v48Basis = confirmOpt.value;
      b1.innerHTML = '<i class="fa-solid fa-calendar-check" style="font-size:11px"></i><span>구매확정일 기준</span>';

      const b2 = document.createElement('button');
      b2.type = 'button';
      b2.dataset.v48Basis = shipOpt.value;
      b2.innerHTML = '<i class="fa-solid fa-truck-fast" style="font-size:11px"></i><span>발송처리일 기준</span>';

      [b1, b2].forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          const nextVal = btn.dataset.v48Basis;
          moveSegDropletTo(pill, btn, true);
          if (sel.value !== nextVal) {
            sel.value = nextVal;
            if (typeof window.setSalesDateBasis === 'function') window.setSalesDateBasis(nextVal);
            else sel.dispatchEvent(new Event('change', { bubbles: true }));
          }
        });
      });

      pill.append(b1, b2);
      hostLabel.insertAdjacentElement('afterend', pill);
    }
    enhancePillWithDroplet(pill, false, true);
  }



  /* ===================================================================
   * [5] 매입 발주서 거래처 컴팩트 바 + 동일 행 인라인 펼침 선반
   * =================================================================== */
  let openVendorCatKey = null;
  let lastCatDropletRect = null;
  let vendorBuilding = false;
  let vendorObserverAttached = false;

  function hideBuyPoFilterRow() {
    const typeFilter = document.getElementById('buy-po-vendor-type-filter');
    if (typeFilter) {
      const row = typeFilter.closest('.v37-unified-row');
      if (row) row.classList.add('v43-buy-hide-row');
    }
    const quickChips = document.getElementById('buy-po-vendor-quick-chips');
    if (quickChips && quickChips.parentElement) quickChips.parentElement.classList.remove('hidden');
  }

  function parseCategoryMeta(groupBtn) {
    const rawText = (groupBtn.textContent || '').replace(/\s+/g, ' ').trim();
    const mCount = rawText.match(/\((\d+)\s*\/\s*(\d+)\)/);
    const selCnt = mCount ? parseInt(mCount[1], 10) : 0;
    const totCnt = mCount ? parseInt(mCount[2], 10) : 0;
    const countLabel = mCount ? `${selCnt}/${totCnt}` : '';
    const name = rawText.replace(/\(\d+\s*\/\s*\d+\)/, '').trim() || '기타';
    const icons = Array.from(groupBtn.querySelectorAll('i'));
    const catIcon = icons.find((ic) => !/square|check|circle/i.test(ic.className)) || icons[icons.length - 1];
    const iconClass = catIcon ? catIcon.className : 'fa-solid fa-building';
    return { key: name, name, selCnt, totCnt, countLabel, iconClass };
  }

  function buildCollapsibleVendorUI() {
    const host = document.getElementById('buy-po-vendor-quick-chips');
    if (!host || vendorBuilding) return;

    const origGroups = Array.from(host.children).filter((ch) => !ch.classList.contains('v43-vendor-ui'));
    if (origGroups.length === 0) return;
    if (host.dataset.v48Built === '1' && host.querySelector(':scope > .v43-vendor-ui')) return;

    vendorBuilding = true;
    try {
      const existingUi = host.querySelector(':scope > .v43-vendor-ui');
      if (existingUi) existingUi.remove();

      const groupsData = [];
      let totalSelectedVendors = 0;
      origGroups.forEach((grp) => {
        grp.classList.add('v43-orig-hidden');
        const allBtns = Array.from(grp.querySelectorAll('button'));
        if (allBtns.length === 0) return;
        const meta = parseCategoryMeta(allBtns[0]);
        totalSelectedVendors += meta.selCnt;
        groupsData.push({ meta, headerBtn: allBtns[0], vendorBtns: allBtns.slice(1) });
      });
      if (groupsData.length === 0) return;

      const uiRoot = document.createElement('div');
      uiRoot.className = 'v43-vendor-ui';

      const catRow = document.createElement('div');
      catRow.className = 'v43-vendor-cat-row';

      const catThumb = document.createElement('span');
      catThumb.className = 'v48-droplet-thumb v48-drop-hidden';
      catThumb.setAttribute('aria-hidden', 'true');
      catRow.prepend(catThumb);

      const drawer = document.createElement('div');
      drawer.className = 'v43-vendor-drawer v44-drawer-closed';

      const closedHint = document.createElement('span');
      closedHint.className = 'v48-vendor-closed-hint';
      closedHint.innerHTML = totalSelectedVendors > 0
        ? '<i class="fa-solid fa-circle-check" style="font-size:11px;opacity:0.75"></i>선택 거래처 ' + totalSelectedVendors + '곳 · 카테고리 클릭 시 편집'
        : '<i class="fa-solid fa-hand-pointer" style="font-size:11px;opacity:0.65"></i>카테고리를 클릭해 거래처를 선택하세요';

      function syncCatDroplet(animate) {
        const activePill = Array.from(catRow.querySelectorAll(':scope > button.v43-cat-pill'))
          .find((p) => p.dataset.catKey === openVendorCatKey);
        if (!activePill || activePill.offsetWidth === 0) {
          catThumb.classList.add('v48-drop-hidden');
          lastCatDropletRect = null;
          return;
        }
        const prev = animate ? lastCatDropletRect : null;
        animateHorizontalDroplet(catRow, catThumb, activePill, animate && !!prev, prev);
        lastCatDropletRect = { x: activePill.offsetLeft, y: activePill.offsetTop, w: activePill.offsetWidth };
      }

      function renderDrawer(animateDrop, isUserToggle) {
        const activeGroup = groupsData.find((g) => g.meta.key === openVendorCatKey);
        Array.from(catRow.querySelectorAll(':scope > button.v43-cat-pill')).forEach((pill) => {
          pill.setAttribute('data-open', pill.dataset.catKey === openVendorCatKey ? '1' : '0');
          pill.setAttribute('aria-expanded',String(pill.dataset.catKey===openVendorCatKey));
        });
        syncCatDroplet(animateDrop);

        if (!activeGroup) {
          drawer.classList.add('v44-drawer-closed');
          closedHint.classList.remove('v48-hidden');
          return;
        }
        closedHint.classList.add('v48-hidden');
        drawer.classList.remove('v44-drawer-closed');
        if (isUserToggle) drawer.setAttribute('data-v48-anim', '1');
        else drawer.removeAttribute('data-v48-anim');

        drawer.innerHTML = '';

        const toggleAllBtn = document.createElement('button');
        toggleAllBtn.type = 'button';
        toggleAllBtn.className = 'v43-drawer-mini-btn';
        toggleAllBtn.textContent = (activeGroup.meta.totCnt > 0 && activeGroup.meta.selCnt === activeGroup.meta.totCnt) ? '전체 해제' : '전체 선택';
        toggleAllBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); activeGroup.headerBtn.click(); });

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'v43-drawer-mini-btn';
        closeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i> 닫기';
        closeBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openVendorCatKey = null; renderDrawer(false, false); });

        const divider = document.createElement('span');
        divider.className = 'v48-shelf-divider';

        drawer.append(toggleAllBtn, closeBtn, divider);
        if (activeGroup.vendorBtns.length === 0) {
          const empty = document.createElement('span');
          empty.style.cssText = 'font-size:12px;color:var(--tg-ink-muted,#64748b);padding:0 6px;';
          empty.textContent = '등록된 거래처가 없습니다.';
          drawer.appendChild(empty);
        } else {
          activeGroup.vendorBtns.forEach((vb) => drawer.appendChild(vb));
        }
      }

      groupsData.forEach((g) => {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'v43-cat-pill';
        pill.dataset.catKey = g.meta.key;
        pill.setAttribute('data-has-sel', g.meta.selCnt > 0 ? '1' : '0');
        pill.setAttribute('data-open', g.meta.key === openVendorCatKey ? '1' : '0');
        pill.innerHTML =
          '<span class="v43-cat-pill-left"><i class="' + g.meta.iconClass + '"></i><span>' + g.meta.name + '</span></span>' +
          '<span class="v43-cat-pill-right"><span class="v43-cat-count">' + g.meta.countLabel + '</span><i class="fa-solid fa-chevron-down v43-cat-chev"></i></span>';
        pill.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          const wasOpen = openVendorCatKey !== null;
          openVendorCatKey = (openVendorCatKey === g.meta.key) ? null : g.meta.key;
          renderDrawer(wasOpen && openVendorCatKey !== null, true);
        });
        catRow.appendChild(pill);
      });

      uiRoot.append(catRow, drawer, closedHint);
      host.prepend(uiRoot);
      host.dataset.v48Built = '1';
      renderDrawer(false, false);
    } finally {
      vendorBuilding = false;
    }
  }

  function attachVendorChipsObserver() {
    const host = document.getElementById('buy-po-vendor-quick-chips');
    if (!host || vendorObserverAttached) return;
    vendorObserverAttached = true;
    host.addEventListener('buy-vendors-rendered',buildCollapsibleVendorUI);
    new MutationObserver(() => {
      if (vendorBuilding) return;
      if (!host.querySelector(':scope > .v43-vendor-ui')) {
        delete host.dataset.v48Built;
        buildCollapsibleVendorUI();
      }
    }).observe(host, { childList: true });
  }

  function simplifyBuyPoStep3Header() {
    const sumBtn = document.getElementById('buy-view-btn-summary');
    const subBtn = document.getElementById('buy-view-btn-subtotal');
    if (sumBtn && sumBtn.textContent.trim() !== '총계') sumBtn.textContent = '총계';
    if (subBtn && subBtn.textContent.trim() !== '거래처별 소계') subBtn.textContent = '거래처별 소계';

    const step2 = document.getElementById('buy-po-step2-panel');
    if (!step2 || !step2.parentElement) return;
    const step3 = Array.from(step2.parentElement.children).find((el) => el !== step2);
    if (!step3 || !step3.firstElementChild) return;
    const leftWrap = step3.firstElementChild.firstElementChild;
    if (!leftWrap) return;
    leftWrap.classList.add('v44-step3-title-wrap');
    const titleEl = leftWrap.querySelector('h3, h2');
    if (!titleEl) return;

    const dynSpan = titleEl.querySelector('span[id], span.underline') || titleEl.querySelector('span:last-child');
    Array.from(titleEl.childNodes).forEach((node) => {
      if (node.nodeType === 3 && ((node.nodeValue || '').includes('취합 결과') || (node.nodeValue || '').includes('—'))) {
        node.nodeValue = '매입 발주서';
      }
    });
    if (dynSpan) {
      const rawStatus = (dynSpan.textContent || '').replace(/\s+/g, ' ').trim();
      dynSpan.style.display = 'none';
      let tagsHost = leftWrap.querySelector('.v44-step3-meta-tags');
      if (!tagsHost) {
        tagsHost = document.createElement('span');
        tagsHost.className = 'v44-step3-meta-tags';
        titleEl.insertAdjacentElement('afterend', tagsHost);
      }
      if (tagsHost.dataset.lastRaw !== rawStatus) {
        tagsHost.dataset.lastRaw = rawStatus;
        const parts = rawStatus
          .split(/[·•|]/)
          .map((s) => s.replace(/공급가/g, '매입가').replace(/\s*기준$/g, '').replace(/\s*매칭\s*취합$/g, '').replace(/^선택\s*/g, '').replace(/^\[구분\]\s*/g, '').replace(/\s*등록\s*거래처만\s*취합$/g, '').replace(/\s*취합$/g, '').replace(/\(빈칸 거래처 포함\)/g, '').trim())
          .filter(Boolean);
        tagsHost.innerHTML = '';
        parts.forEach((p) => {
          const tag = document.createElement('span');
          tag.className = 'v44-step3-tag';
          tag.textContent = p;
          tagsHost.appendChild(tag);
        });
      }
    }
  }

  function setupAllDroplets(animate) {
    // 1) 공급/매입 STEP 1 세그먼트 (중첩 원천 방지)
    const supplyCostPill = ensureSinglePillForIds(['po-cost-btn-general', 'po-cost-btn-group', 'po-cost-btn-closed', 'po-cost-btn-ndelivery'], false);
    if (supplyCostPill) enhancePillWithDroplet(supplyCostPill, animate, false);

    const buyChPill = ensureSinglePillForIds(['buy-ch-btn-ndelivery', 'buy-ch-btn-group', 'buy-ch-btn-closed', 'buy-ch-btn-general'], false);
    if (buyChPill) enhancePillWithDroplet(buyChPill, animate, false);

    // 2) N배송 관리 서브탭
    document.querySelectorAll('.v41-nd-seg-capsule').forEach((pill) => enhancePillWithDroplet(pill, animate, false));

    // 3) 매입 STEP 3 시트 전환
    const sumBtn = document.getElementById('buy-view-btn-summary');
    if (sumBtn && sumBtn.parentElement) enhancePillWithDroplet(sumBtn.parentElement, animate, true);

    // 4) 매출 분석: 날짜 기준 2버튼 + 통합 4탭 서브뷰 + 제품별 정렬
    buildSalesDateBasisDropletToggle();
    const sDaily = document.getElementById('v48-sales-tab-daily');
    if (sDaily && sDaily.parentElement) enhancePillWithDroplet(sDaily.parentElement, animate, true);
    const sortPill = ensureSinglePillForIds(['sales-product-sort-sales-btn', 'sales-product-sort-qty-btn'], true);
    if (sortPill) enhancePillWithDroplet(sortPill, animate, true);

    // 5) 좌측 사이드바 세로 물방울

  }

  function hookAppRenders() {
    const wrapFn = (name, after) => {
      if (typeof window[name] === 'function' && !window[name].__v48Wrapped) {
        const orig = window[name];
        window[name] = function () { const res = orig.apply(this, arguments); after(); return res; };
        window[name].__v48Wrapped = true;
      }
    };
    wrapFn('renderBuyPoTab', () => { cleanCostLabelsAndNames(); simplifyBuyPoStep3Header(); setupAllDroplets(false); });
    wrapFn('setBuyPoChannelPriceType', () => { cleanCostLabelsAndNames(); simplifyBuyPoStep3Header(); });
    wrapFn('setPoGlobalCostBasis', () => { cleanCostLabelsAndNames(); setupAllDroplets(false); });
    let pendingLayout=0;
    function refreshControls(){
      if(pendingLayout)return;
      pendingLayout=requestAnimationFrame(()=>{
        pendingLayout=0;
        if(currentTab==='po')runV48(false);
        else if(currentTab==='ndelivery')setupAllDroplets(false);
      });
    }
    wrapFn('switchTab',refreshControls);
    wrapFn('switchPoSubTab',refreshControls);
    wrapFn('switchNDeliverySubTab',refreshControls);
    wrapFn('renderSalesTab', () => { unifySalesSubviewAndActions(); buildSalesDateBasisDropletToggle(); setTimeout(() => setupAllDroplets(false), 40); });
  }

  function runV48(animate) {
    hookAppRenders();
    hidePalletRoundingOption();
    cleanCostLabelsAndNames();
    hideBuyPoFilterRow();
    attachVendorChipsObserver();
    buildCollapsibleVendorUI();
    simplifyBuyPoStep3Header();
    unifySalesSubviewAndActions();
    setupAllDroplets(animate);
  }

  document.addEventListener('click', (e) => {
    const el = e.target && e.target.closest ? e.target : null;
    if (!el) return;

    const segBtn = el.closest('.v48-droplet-pill > button');
    if (segBtn && segBtn.parentElement && !segBtn.dataset.v48Basis && segBtn.id !== 'v48-sales-tab-daily' && segBtn.id !== 'v48-sales-tab-monthly') {
      moveSegDropletTo(segBtn.parentElement, segBtn, true);
      return;
    }


  }, true);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(() => runV48(false), 140));
  else setTimeout(() => runV48(false), 140);

  window.addEventListener('load', () => {
    setTimeout(() => runV48(false), 180);
    setTimeout(() => runV48(false), 520);
  });

  window.addEventListener('resize', () => {
    setupAllDroplets(false);
    const catRow = document.querySelector('#buy-po-vendor-quick-chips .v43-vendor-cat-row');
    if (catRow && openVendorCatKey) {
      const p = Array.from(catRow.querySelectorAll(':scope > button.v43-cat-pill')).find((b) => b.dataset.catKey === openVendorCatKey);
      const t = catRow.querySelector(':scope > .v48-droplet-thumb');
      if (p && t) animateHorizontalDroplet(catRow, t, p, false, null);
    }
  }, { passive: true });
})();
