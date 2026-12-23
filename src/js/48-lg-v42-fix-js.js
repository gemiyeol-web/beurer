
(function () {
  'use strict';

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* [1] N배송 관리 순서 변경: 재고 관리 (1번) -> 납품 관리 (2번) */
  let brandDefaultApplied = false;

  function reorderBrandstoreSubtabs() {
    const btnStock = document.getElementById('subtab-btn-stock');
    const btnDelivery = document.getElementById('subtab-btn-delivery');
    if (!btnStock || !btnDelivery) return;

    // 라벨을 1번 재고관리, 2번 납품관리로 변경
    if (!btnStock.textContent.includes('재고 관리')) {
      btnStock.innerHTML = '<i class="fa-solid fa-boxes-stacked"></i> 재고 관리';
    }
    if (!btnDelivery.textContent.includes('납품 관리')) {
      btnDelivery.innerHTML = '<i class="fa-solid fa-pallet"></i> 납품 관리';
    }

    // DOM 순서를 재고관리 -> 납품관리로 배치
    const parent = btnDelivery.parentElement;
    if (parent && parent === btnStock.parentElement && parent.firstElementChild !== btnStock) {
      parent.insertBefore(btnStock, btnDelivery);
    }

    // 사이드바 'N배송 관리' 클릭 시 매출 분석에 있었거나 최초 진입이면 1번(재고 관리) 열기
    const brandSideBtn = document.getElementById('tab-btn-ndelivery');
    if (brandSideBtn && !brandSideBtn.dataset.v42DefaultBound) {
      brandSideBtn.dataset.v42DefaultBound = '1';
      brandSideBtn.onclick = function () {
        const sub = !brandDefaultApplied || activeNDeliverySubTab==='sales' ? 'stock' : activeNDeliverySubTab;
        brandDefaultApplied = true;
        window.openNDeliveryWithSubTab(sub);
      };
    }
  }

  /* [2] 매입 제품 선택 검색창 드롭다운 실제 상품 목록 로딩 복구 */
  function readProductsCatalog() {
    if (typeof window.__getLiveProducts === 'function') {
      const arr = window.__getLiveProducts();
      if (Array.isArray(arr) && arr.length > 0) return arr;
    }
    try {
      const raw = localStorage.getItem('beurer_pms_products_v3_2');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return [];
  }

  function boostParents(el, on) {
    let anc = el ? el.parentElement : null;
    while (anc && anc !== document.body && anc !== document.documentElement) {
      if (on) {
        const cs = window.getComputedStyle(anc);
        anc.classList.add('v3-dropdown-ancestor-boost');
        if (cs.position === 'static') anc.classList.add('v3-dropdown-ancestor-rel');
      } else {
        anc.classList.remove('v3-dropdown-ancestor-boost', 'v3-dropdown-ancestor-rel');
      }
      anc = anc.parentElement;
    }
  }

  function renderBuyPoAcV42() {
    const inputEl = document.getElementById('buy-po-picker-search');
    const dropEl = document.getElementById('buy-po-ac-list');
    if (!inputEl || !dropEl) return;

    const q = (inputEl.value || '').trim().toLowerCase();
    const catFilter = (document.getElementById('buy-po-picker-cat')?.value) || 'ALL';
    const allProds = readProductsCatalog();

    const list = allProds.filter((p) => {
      if (typeof window.isProductEligibleForBuyPo === 'function' && !window.isProductEligibleForBuyPo(p)) return false;
      if (catFilter !== 'ALL' && p.category !== catFilter) return false;
      if (!q) return true;
      const bom = typeof window.getProductBomCode === 'function' ? window.getProductBomCode(p) : '';
      return [p.name, p.subtitle, p.itemCode, bom, p.barcode, p.category].some((f) => String(f || '').toLowerCase().includes(q));
    }).sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ko', { numeric: true }));

    const headerHtml =
      '<div>' +
        '<span><i class="fa-solid fa-wand-magic-sparkles" style="margin-right:5px"></i>전체 연관 제품 (' + list.length + '건) — 클릭하여 바로 선택</span>' +
        '<button type="button" id="buy-po-ac-close-v42" class="ui-close-btn" style="position:static;transform:none;width:24px;height:24px"><i class="fa-solid fa-xmark"></i></button>' +
      '</div>';

    if (list.length === 0) {
      dropEl.innerHTML = headerHtml + '<div style="justify-content:center;color:var(--tg-ink-muted,#64748b);font-size:12px">일치하는 등록 상품이 없습니다.</div>';
    } else {
      dropEl.innerHTML = headerHtml + list.slice(0, 50).map((p) => {
        const badge = typeof window.renderSigCatBadge === 'function' ? window.renderSigCatBadge(p.category) : '';
        return (
          '<div data-buy-ac-v42="' + escHtml(p.name) + '">' +
            '<div style="min-width:0">' +
              '<div style="font-size:12px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(p.name) + '</div>' +
              (p.subtitle ? '<div style="font-size:11px;color:var(--tg-ink-muted,#64748b);margin-top:2px">' + escHtml(p.subtitle) + '</div>' : '') +
            '</div>' +
            badge +
          '</div>'
        );
      }).join('');
    }

    const closeBtn = dropEl.querySelector('#buy-po-ac-close-v42');
    if (closeBtn) {
      closeBtn.addEventListener('mousedown', (e) => {
        e.preventDefault(); e.stopPropagation();
        dropEl.classList.add('hidden');
        boostParents(dropEl, false);
      });
    }
    dropEl.querySelectorAll('[data-buy-ac-v42]').forEach((row) => {
      row.addEventListener('mousedown', (e) => {
        e.preventDefault();
        inputEl.value = row.getAttribute('data-buy-ac-v42') || '';
        dropEl.classList.add('hidden');
        boostParents(dropEl, false);
        if (typeof window.renderBuyPoProductPicker === 'function') window.renderBuyPoProductPicker();
      });
    });

    dropEl.classList.remove('hidden');
    boostParents(dropEl, true);
  }

  function bindBuyPoSearchV42() {
    const inputEl = document.getElementById('buy-po-picker-search');
    if (!inputEl || !inputEl.parentElement) return;
    inputEl.parentElement.style.position = 'relative';

    if (!document.getElementById('buy-po-ac-list')) {
      const dd = document.createElement('div');
      dd.id = 'buy-po-ac-list';
      dd.className = 'autocomplete-dropdown hidden';
      inputEl.parentElement.appendChild(dd);
    }

    if (!inputEl.dataset.v42AcBound) {
      inputEl.dataset.v42AcBound = '1';
      // 기존 v3.7 핸들러 이후에 실행되어 실제 상품 목록으로 덮어씀
      inputEl.addEventListener('focus', () => setTimeout(renderBuyPoAcV42, 0));
      inputEl.addEventListener('click', () => setTimeout(renderBuyPoAcV42, 0));
      inputEl.addEventListener('input', () => setTimeout(renderBuyPoAcV42, 0));
    }

    const catSel = document.getElementById('buy-po-picker-cat');
    if (catSel && !catSel.dataset.v42CatBound) {
      catSel.dataset.v42CatBound = '1';
      catSel.addEventListener('change', () => {
        const dd = document.getElementById('buy-po-ac-list');
        if (dd && !dd.classList.contains('hidden')) renderBuyPoAcV42();
      });
    }
  }

  function runV42() {
    reorderBrandstoreSubtabs();
    bindBuyPoSearchV42();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(runV42, 120));
  else setTimeout(runV42, 120);
  window.addEventListener('load', () => {
    setTimeout(runV42, 150);
    setTimeout(runV42, 450);
  });
})();
