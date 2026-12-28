
(function () {
  'use strict';

  /* [1] 잘못 묻은 v31 클래스 제거 + 공급/매입 발주서 STEP 2·3 그리드 및 세그먼트 캡슐 정리 */
  function fixUnifiedCardsAndPoGrids() {
    // 통합 카드 및 내부 행에서 v3.3이 잘못 붙인 이중 캡슐 클래스 제거
    document.querySelectorAll('.v37-unified-card').forEach((card) => {
      card.classList.remove('v31-top-action-bar', 'v31-top-action-inner', 'v31-uniform-bar');
      card.dataset.v33TopCleaned = '1';
      card.querySelectorAll('.v37-unified-row').forEach((row) => {
        row.classList.remove('v31-top-action-bar', 'v31-top-action-inner', 'v31-uniform-bar');
      });
    });

    // 공급/매입 발주서 STEP 2 + STEP 3 부모 그리드에 명시적 복구 클래스 부여
    ['po-step2-panel', 'buy-po-step2-panel'].forEach((id) => {
      const panel = document.getElementById(id);
      if (panel && panel.parentElement) {
        panel.parentElement.classList.add('v41-po-main-grid');
        panel.classList.remove('v31-top-action-bar', 'v31-uniform-bar');
      }
    });

    // 공급 발주서 매입가 기준 4버튼 & 매입 발주서 채널 단가 4버튼 -> 깔끔한 세그먼트 유리 캡슐로 묶기
    const wrapSegGroup = (btnIds) => {
      const btns = btnIds.map((id) => document.getElementById(id)).filter(Boolean);
      if (btns.length < 2) return;
      if (btns[0].closest('.v41-seg-pill, .v47-droplet-pill, .v48-droplet-pill')) return;
      const pill = document.createElement('div');
      pill.className = 'v41-seg-pill';
      btns[0].insertAdjacentElement('beforebegin', pill);
      btns.forEach((b) => pill.appendChild(b));
    };
    wrapSegGroup(['po-cost-btn-general', 'po-cost-btn-group', 'po-cost-btn-closed', 'po-cost-btn-ndelivery']);
    wrapSegGroup(['buy-ch-btn-ndelivery', 'buy-ch-btn-group', 'buy-ch-btn-closed', 'buy-ch-btn-general']);
  }

  /* [2] N배송 관리 상단 통합 카드: 좌측 [납품 관리 | 재고 관리] / 우측 [시뮬레이터 4슬라이더 또는 재고 액션] */
  function syncNDeliveryTopSlots() {
    const subDelivery = document.getElementById('ndelivery-sub-delivery');
    const subStock = document.getElementById('ndelivery-sub-stock');
    const delSlot = document.querySelector('#ndelivery-unified-top-card .v41-nd-delivery-slot');
    const stkSlot = document.querySelector('#ndelivery-unified-top-card .v41-nd-stock-slot');
    const btnDel = document.getElementById('subtab-btn-delivery');
    const btnStk = document.getElementById('subtab-btn-stock');

    const isDelOpen = subDelivery && !subDelivery.classList.contains('hidden');
    const isStkOpen = subStock && !subStock.classList.contains('hidden');

    if (delSlot) delSlot.classList.toggle('v41-slot-hidden', !isDelOpen);
    if (stkSlot) stkSlot.classList.toggle('v41-slot-hidden', !isStkOpen);

    if (btnDel) btnDel.setAttribute('data-z-lg-sub-active', isDelOpen ? '1' : '0');
    if (btnStk) btnStk.setAttribute('data-z-lg-sub-active', isStkOpen ? '1' : '0');
  }

  function unifyNDeliveryTopCard() {
    const viewNd = document.getElementById('view-ndelivery');
    if (!viewNd) return;

    const btnDel = document.getElementById('subtab-btn-delivery');
    const btnStk = document.getElementById('subtab-btn-stock');
    const btnSales = document.getElementById('subtab-btn-sales');
    if (!btnDel || !btnStk) return;

    let topCard = document.getElementById('ndelivery-unified-top-card');
    if (!topCard) {
      topCard = viewNd.firstElementChild;
      if (!topCard || topCard.id === 'ndelivery-sub-delivery') {
        topCard = document.createElement('div');
        viewNd.prepend(topCard);
      }
      topCard.id = 'ndelivery-unified-top-card';
      topCard.dataset.v33TopCleaned = '1';
      topCard.classList.remove('v31-top-action-bar', 'v31-top-action-inner', 'v31-uniform-bar');

      // 좌측 세그먼트 캡슐
      const segCapsule = document.createElement('div');
      segCapsule.className = 'v41-nd-seg-capsule';
      segCapsule.appendChild(btnDel);
      segCapsule.appendChild(btnStk);
      if (btnSales) segCapsule.appendChild(btnSales); // 숨김 유지(사이드바 매출 분석 연동용)

      // 우측 슬롯 (납품 슬라이더 + 재고 액션)
      const rightSlot = document.createElement('div');
      rightSlot.className = 'v41-nd-right-slot';

      const delSlot = document.createElement('div');
      delSlot.className = 'v41-nd-delivery-slot';

      const subDelivery = document.getElementById('ndelivery-sub-delivery');
      if (subDelivery && subDelivery.firstElementChild) {
        const simBox = subDelivery.firstElementChild;
        const sliderGrid = simBox.querySelector('.grid:has(input[type="range"])') ||
          Array.from(simBox.querySelectorAll('.grid')).find((g) => g.querySelector('input[type="range"]'));
        if (sliderGrid) {
          delSlot.appendChild(sliderGrid);
          if (!simBox.querySelector('button:not(.v37-hidden):not(.v31-hidden), input, select, table')) {
            simBox.remove();
          }
        }
      }

      const stkSlot = document.createElement('div');
      stkSlot.className = 'v41-nd-stock-slot v41-slot-hidden';

      const subStock = document.getElementById('ndelivery-sub-stock');
      if (subStock && subStock.firstElementChild && subStock.firstElementChild.querySelector('input[type="file"], button[onclick*="exportAllStockToExcel"]')) {
        const stockTop = subStock.firstElementChild;
        const stockCapsule = document.createElement('div');
        stockCapsule.className = 'v37-unified-actions';
        Array.from(stockTop.querySelectorAll('label, button')).forEach((el) => {
          if (el.classList.contains('v31-hidden') || el.classList.contains('v37-hidden')) return;
          stockCapsule.appendChild(el);
        });
        if (stockCapsule.children.length > 0) {
          stkSlot.appendChild(stockCapsule);
          if (!stockTop.querySelector('input:not([type="file"]), select, table')) {
            stockTop.remove();
          }
        }
      }

      rightSlot.append(delSlot, stkSlot);
      topCard.replaceChildren(segCapsule, rightSlot);
    }

    // N배송 관리 내 제목 물음표(?) 아이콘 정리
    viewNd.querySelectorAll('h1 .fa-circle-question, h2 .fa-circle-question, h3 .fa-circle-question, h4 .fa-circle-question').forEach((ic) => ic.remove());

    // switchNDeliverySubTab 동기 후킹
    if (typeof window.switchNDeliverySubTab === 'function' && !window.switchNDeliverySubTab.__v41Wrapped) {
      const orig = window.switchNDeliverySubTab;
      window.switchNDeliverySubTab = function () {
        const res = orig.apply(this, arguments);
        syncNDeliveryTopSlots();
        return res;
      };
      window.switchNDeliverySubTab.__v41Wrapped = true;
    }

    syncNDeliveryTopSlots();
  }

  function runV41() {
    fixUnifiedCardsAndPoGrids();
    unifyNDeliveryTopCard();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(runV41, 80));
  else setTimeout(runV41, 80);

  window.addEventListener('load', () => {
    setTimeout(runV41, 100);
    setTimeout(runV41, 380);
  });


})();
