
(function(){
  const RAIL_KEY    = "beurerdesk_lg_rail_collapsed_v1";
  const SUM_KEY     = "beurerdesk_lg_summary_hidden_v1";
  const COMPACT_KEY = "beurerdesk_lg_compact_v1";

  const VIEW_META = [
    { view: "view-viewer",    btn: "tab-btn-viewer",    title: "상품 정보 뷰어",         short: "상품 뷰어" },
    { view: "view-manager",   btn: "tab-btn-manager",   title: "상품 정보 관리",         short: "상품 관리" },
    { view: "view-compare",   btn: "tab-btn-compare",   title: "제품 비교",         short: "제품 비교" },
    { view: "view-ndelivery", btn: "tab-btn-ndelivery", title: "N배송 관리",    short: "N배송 관리" },
    { view: "view-po",        btn: "tab-btn-po",        title: "매입 · 공급 발주서 작성", short: "발주서 작성" }
  ];

  const SUBVIEW_PAIRS = [
    ["subtab-btn-delivery",     "ndelivery-sub-delivery"],
    ["subtab-btn-stock",        "ndelivery-sub-stock"],
    ["subtab-btn-sales",        "ndelivery-sub-sales"],
    ["po-subtab-btn-supply",    "po-sub-supply"],
    ["po-subtab-btn-purchase",  "po-sub-purchase"],
    ["btn-sales-view-trend",    "sales-view-trend"],
    ["btn-sales-view-product",  "sales-view-product"],
    ["btn-sales-view-records",  "sales-view-records"],
    ["buy-view-btn-summary",    "buy-po-preview-summary-wrap"],
    ["buy-view-btn-subtotal",   "buy-po-preview-subtotal-wrap"]
  ];

  const CAT_SIGNATURE = [
    [/전기요\s*싱글|싱글/i,       "#f97316"],
    [/전기요\s*더블|더블/i,       "#ea580c"],
    [/전기담요|담요/i,            "#e11d48"],
    [/히팅|찜질/i,                "#f59e0b"],
    [/전동칫솔|칫솔|구강/i,       "#0ea5e9"],
    [/메디컬|혈압|체온|의료/i,    "#10b981"],
    [/풋워머|발/i,                "#8b5cf6"],
    [/가습|공기/i,                "#06b6d4"],
    [/마사지|안마|헬스케어/i,     "#ec4899"],
    [/뷰티|미용/i,                "#a855f7"]
  ];
  const KNOWN_CAT_RE = /^(?:전기요\s*싱글|전기요\s*더블|전기담요|히팅패드|찜질기|전동칫솔|구강케어|메디컬|풋워머|가습기|마사지기|혈압계|체온계|전기요\/워머|찜질기\/방석|혈압계\/체온계|전동칫솔\/구강케어|마사지기\/헬스케어)$/;
  const FALLBACK_DOTS = ["#f97316", "#0ea5e9", "#10b981", "#8b5cf6", "#e11d48", "#f59e0b", "#06b6d4", "#6366f1"];

  let normDeb = 0;
  const origHeaderActionMap = {};
  const excelSelIds = new Set();

  function ensureSvgLens() {
    if (document.getElementById("z-beurer-optics-svg")) return;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.id = "z-beurer-optics-svg";
    svg.setAttribute("aria-hidden", "true");
    svg.style.cssText = "position:fixed;width:0;height:0;pointer-events:none;opacity:0;";
    svg.innerHTML =
      '<defs>' +
        '<filter id="z-beurer-liquid-lens" x="-4%" y="-4%" width="108%" height="108%" color-interpolation-filters="sRGB">' +
          '<feTurbulence type="fractalNoise" baseFrequency="0.0045 0.0045" numOctaves="2" seed="11" result="noise"/>' +
          '<feGaussianBlur in="noise" stdDeviation="5" result="softNoise"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="softNoise" scale="4" xChannelSelector="R" yChannelSelector="G"/>' +
        '</filter>' +
      '</defs>';
    document.body.appendChild(svg);
  }

  function addPointerGlow(root) {
    if (!root || root.dataset.zLgGlow === "1") return;
    root.dataset.zLgGlow = "1";
    root.addEventListener("pointermove", e => {
      const t = e.target && e.target.closest ? e.target.closest("button") : null;
      if (!t) return;
      const r = t.getBoundingClientRect();
      t.style.setProperty("--z-hx", (e.clientX - r.left).toFixed(1) + "px");
      t.style.setProperty("--z-hy", (e.clientY - r.top).toFixed(1) + "px");
    });
  }

  function pickCategoryColor(label, idx, existingColor) {
    if (existingColor && !/rgba?\(\s*(?:0|15|17|24|30|39|51|71|82|100|113|148|203|226|241|248|255),\s*(?:0|23|24|27|41|59|63|85|91|116|163|213|232|245|250|255)/.test(existingColor)) {
      return existingColor;
    }
    try {
      if (typeof getCategoryStyle === "function") {
        const clean = label.replace(/\s*\(\d+\)\s*$/, "").replace(/^[•●]\s*/, "").trim();
        const st = getCategoryStyle(clean);
        if (st) {
          const hex = st.dot || st.color || st.hex || st.accent || st.border;
          if (hex && /^#[0-9a-f]{3,8}$/i.test(hex)) return hex;
        }
      }
    } catch (_) {}
    for (const [re, col] of CAT_SIGNATURE) { if (re.test(label)) return col; }
    return FALLBACK_DOTS[(idx || 0) % FALLBACK_DOTS.length];
  }

  function getLiveProducts() {
    try { if (typeof products !== "undefined" && Array.isArray(products) && products.length >= 0) return products; } catch (_) {}
    if (Array.isArray(window.products)) return window.products;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !/beurer|product/i.test(k)) continue;
        const parsed = JSON.parse(localStorage.getItem(k) || "null");
        if (Array.isArray(parsed) && parsed.length && parsed[0] && (parsed[0].name || parsed[0].itemCode)) return parsed;
        if (parsed && Array.isArray(parsed.products) && parsed.products.length) return parsed.products;
      }
    } catch (_) {}
    return [];
  }







































































































  function whitenProductImageFrames(mainEl) { /* LG_V33_WHITEN_HOOK */ if (window.__LG_V33_SAFE_WHITEN__) { return window.__LG_V33_SAFE_WHITEN__(); } 
    if (!mainEl) return;
    mainEl.querySelectorAll("img").forEach(img => {
      if (img.id === "brand-logo-img") return;
      const box = img.parentElement;
      if (!box || box === mainEl || box.tagName === "BODY") return;
      if (box.children.length <= 2) {
        box.setAttribute("data-z-lg-img-frame", "1");
        box.style.removeProperty("background");
        box.style.removeProperty("background-color");
      }
    });
  }

  function cleanNavButton(btn, shortLabel) {
    if (!btn || btn.dataset.zLgNavV14 === "1") return;
    btn.dataset.zLgNavV14 = "1";
    btn.title = (btn.textContent || shortLabel).replace(/\s+/g, " ").trim();
    const icon = btn.querySelector("i");
    const countBadge = btn.querySelector("#compare-count-badge, #po-count-badge");
    Array.from(btn.children).forEach(ch => { if (ch !== icon && ch !== countBadge) ch.setAttribute("data-z-lg-sub-pill", "1"); });
    Array.from(btn.childNodes).forEach(n => { if (n.nodeType === 3) n.textContent = ""; });
    let txtSpan = btn.querySelector(".z-lg-nav-txt");
    if (!txtSpan) {
      txtSpan = document.createElement("span");
      txtSpan.className = "z-lg-nav-txt";
      if (countBadge) btn.insertBefore(txtSpan, countBadge);
      else btn.appendChild(txtSpan);
    }
    txtSpan.textContent = shortLabel;
  }

  function syncActiveState() { /* LG_V33_SYNC_ACTIVE_HOOK */ if (window.__LG_V33_SYNC_ACTIVE__) { return window.__LG_V33_SYNC_ACTIVE__(); } 
    VIEW_META.forEach(m => {
      const v = document.getElementById(m.view);
      const b = document.getElementById(m.btn);
      const isVisible = !!(v && !v.classList.contains("hidden") && getComputedStyle(v).display !== "none");
      if (b) b.setAttribute("data-z-lg-active", isVisible ? "1" : "0");
    });

    const alertVal = document.getElementById('z-rw-alert-val');
    const alertCount = (document.getElementById('kpi-alert-count')?.textContent||'0').replace(/[^0-9]/g,'')||'0';
    if (alertVal && alertVal.textContent!==alertCount+'건'){
      alertVal.textContent=alertCount+'건';
      alertVal.closest('.z-rw-stat')?.setAttribute('data-alert',Number(alertCount)>0?'1':'0');
    }
    SUBVIEW_PAIRS.forEach(([btnId, panelId]) => {
      const b = document.getElementById(btnId);
      const p = document.getElementById(panelId);
      if (!b || !p) return;
      const vis = !p.classList.contains("hidden") && getComputedStyle(p).display !== "none";
      b.setAttribute("data-z-lg-sub-active", vis ? "1" : "0");
    });

    const alertEl = document.getElementById("kpi-alert-count");
    let alertNum = 0;
    if (alertEl) {
      const card = alertEl.closest('[data-z-lg-kpi-card="1"]');
      alertNum = parseInt((alertEl.textContent || "0").replace(/[^\d]/g, ""), 10) || 0;
      if (card) card.setAttribute("data-z-lg-alert", alertNum > 0 ? "1" : "0");
    }
    const rwAlert = document.getElementById("z-rw-alert-val");
    const rwAlertRow = document.getElementById("z-rw-alert-row");
    if (rwAlert) rwAlert.textContent = alertNum + "건";
    if (rwAlertRow) rwAlertRow.setAttribute("data-alert", alertNum > 0 ? "1" : "0");

    const poCnt = parseInt(((document.getElementById("po-count-badge") || {}).textContent || "0").replace(/[^\d]/g, ""), 10) || 0;
    const buyCnt = parseInt(((document.getElementById("buy-po-count-badge") || {}).textContent || "0").replace(/[^\d]/g, ""), 10) || 0;
    const rwPo = document.getElementById("z-rw-po-val");
    if (rwPo) rwPo.textContent = (poCnt + buyCnt) + "건";

    const dt = document.getElementById("header-last-updated-input");
    const rwDt = document.getElementById("z-rw-date");
    if (dt && rwDt && dt.value) rwDt.textContent = "UPDATED " + dt.value;
  }

  function groupSegmentedTabs() {
    [
      ["subtab-btn-delivery", "subtab-btn-stock", "subtab-btn-sales"],
      ["po-subtab-btn-supply", "po-subtab-btn-purchase"],
      ["btn-sales-view-trend", "btn-sales-view-product", "btn-sales-view-records"],
      ["btn-group-daily", "btn-group-monthly"],
      ["buy-view-btn-summary", "buy-view-btn-subtotal"],
      ["po-cost-btn-general", "po-cost-btn-group", "po-cost-btn-closed", "po-cost-btn-ndelivery"],
      ["buy-ch-btn-ndelivery", "buy-ch-btn-group", "buy-ch-btn-closed", "buy-ch-btn-general"]
    ].forEach(group => {
      const first = document.getElementById(group[0]);
      if (!first || !first.parentElement) return;
      const par = first.parentElement;
      if (group.every(id => document.getElementById(id) && document.getElementById(id).parentElement === par)) par.setAttribute("data-z-lg-seg", "1");
    });
  }

  function findKpiGrid() {
    const k1 = document.getElementById("kpi-total-products");
    const k2 = document.getElementById("kpi-sales-total-amt");
    if (!k1 || !k2) return null;
    let cur = k1.parentElement;
    while (cur && cur !== document.body) {
      if (cur.contains(k2) && !cur.querySelector("#view-viewer")) {
        const kids = Array.from(cur.children).filter(c => c.tagName === "DIV" || c.tagName === "SECTION" || c.tagName === "BUTTON");
        if (kids.length >= 4) return cur;
      }
      cur = cur.parentElement;
    }
    return null;
  }

  function syncThemeFromParent() {
    try {
      if (document.documentElement.dataset.zalnetPref==="sync" && !window.__ZALNET_INITIAL_THEME__ && window.parent && window.parent !== window && window.parent.document) {
        const pd = window.parent.document.documentElement;
        const dark = pd.classList.contains("theme-dark") || pd.classList.contains("dark");
        document.documentElement.classList.toggle("theme-dark", dark);
        document.documentElement.classList.toggle("dark", dark);
      }
    } catch (_) {}
    updateThemeLabel();
  }

  function updateThemeLabel() {
    const isDark = document.documentElement.classList.contains("theme-dark") || document.documentElement.classList.contains("dark");
    const lbl = document.getElementById("z-lg-theme-lbl");
    if (lbl) lbl.textContent = isDark ? "라이트 모드" : "다크 모드";
  }

  function toggleLocalTheme(forceDark) {
    const cur = document.documentElement.classList.contains("theme-dark") || document.documentElement.classList.contains("dark");
    const next = typeof forceDark === "boolean" ? forceDark : !cur;
    document.documentElement.classList.toggle("zalnet-dark",next); document.documentElement.classList.toggle("zalnet-light",!next); document.documentElement.setAttribute("data-zalnet-theme",next?"dark":"light"); if(typeof window.setZalnetAppThemePref==="function"){window.setZalnetAppThemePref(next?"dark":"light");return}
    document.documentElement.classList.toggle("theme-dark", next);
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("zalnet_theme", next ? "dark" : "light"); } catch (_) {}
    updateThemeLabel();
  }

  function findActionBtnByText(re) {
    const all = Array.from(document.querySelectorAll("#view-manager button, #main-content button, [data-z-lg-orig-hdr='1'] button, [data-z-lg-orig-hdr='1'] label"));
    return all.find(b => re.test((b.textContent || "").replace(/\s+/g, " ").trim())) || null;
  }

  function extractSpecsMap(p) {
    const out = {};
    if (!p) return out;
    const sp = p.specs || p.specList || p.specifications;
    if (Array.isArray(sp)) {
      sp.forEach(item => {
        if (!item) return;
        const k = String(item.label || item.name || item.key || item.title || "").trim();
        const v = String(item.value !== undefined ? item.value : (item.val !== undefined ? item.val : "")).trim();
        if (k) out[k] = v;
      });
    } else if (sp && typeof sp === "object") {
      Object.keys(sp).forEach(k => { const key = String(k).trim(); if (key) out[key] = String(sp[k] ?? "").trim(); });
    }
    return out;
  }

  function exportSelectedProductsToExcel(list, opts) {
    if (!list.length) { alert("다운로드할 상품을 1개 이상 선택해 주세요."); return; }
    const allSpecKeys = [], specKeySet = new Set();
    if (opts.specs) {
      list.forEach(p => { Object.keys(extractSpecsMap(p)).forEach(k => { if (!specKeySet.has(k)) { specKeySet.add(k); allSpecKeys.push(k); } }); });
    }
    const rows = list.map(p => {
      const r = {};
      r["카테고리"] = p.category || "";
      r["제품명"] = p.name || "";
      r["서브타이틀"] = p.subtitle || "";
      r["품목코드"] = p.itemCode || "";
      r["BOM코드"] = (typeof getProductBomCode === "function" ? getProductBomCode(p) : (p.bomCode || "")) || "";
      r["바코드"] = p.barcode || "";
      r["즐겨찾기"] = p.isFavorite ? "Y" : "";
      r["품절여부"] = p.isSoldOut ? "품절" : "정상";
      r["판매페이지 URL"] = p.salesUrl || "";

      if (opts.prices) {
        const pur = Number(p.purchasePrice || 0) || 0;
        const vatPur = typeof getPurchaseVatIncluded === "function" ? getPurchaseVatIncluded(pur) : Math.round(pur * 1.1);
        r["소비자가(VAT포함)"] = p.priceConsumer ?? p.consumerPrice ?? "";
        r["상시가(VAT포함)"] = p.priceRegular ?? p.regularPrice ?? "";
        r["행사가(VAT포함)"] = p.priceEvent ?? p.eventPrice ?? "";
        r["특별행사가(VAT포함)"] = p.priceSpecial ?? p.specialPrice ?? "";
        r["일반매입가(VAT별도)"] = pur || "";
        r["일반매입가(VAT포함)"] = pur ? vatPur : "";
        r["공구매입가(VAT별도)"] = p.groupPurchasePrice || "";
        r["폐쇄몰매입가(VAT별도)"] = p.closedMallPurchasePrice || "";
        r["N배송매입가(VAT별도)"] = p.ndeliveryPurchasePrice || "";
      }
      if (opts.logistics) {
        r["N배송 운영"] = p.isNdelivery ? "Y" : "N";
        r["현재고"] = p.stock ?? p.currentStock ?? "";
        r["주간판매량"] = p.weeklySales ?? "";
        r["리드타임(일)"] = p.leadTime ?? "";
        r["파렛트당 수량(PLT)"] = p.unitsPerPallet ?? "";
        r["박스당 입수"] = p.unitsPerBox ?? "";
        r["박스 가로(mm)"] = p.boxWidth ?? "";
        r["박스 세로(mm)"] = p.boxLength ?? "";
        r["박스 높이(mm)"] = p.boxHeight ?? "";
        r["박스 CBM"] = p.boxCbm ?? "";
        r["박스 중량(g)"] = p.boxWeightG ?? "";
      }
      if (opts.specs) {
        const sm = extractSpecsMap(p);
        allSpecKeys.forEach(k => { r["[제원] " + k] = sm[k] || ""; });
      }
      r["비고"] = p.memo || "";
      return r;
    });

    if (typeof XLSX === "undefined") { alert("엑셀 라이브러리(XLSX)가 로드되지 않았습니다."); return; }
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    const headers = Object.keys(rows[0] || {});
    if (headers.length) {
      const lastCol = XLSX.utils.encode_col(headers.length - 1);
      ws["!autofilter"] = { ref: "A1:" + lastCol + (rows.length + 1) };
      ws["!cols"] = headers.map(h => {
        let maxLen = h.length * 1.6;
        rows.slice(0, 60).forEach(row => { maxLen = Math.max(maxLen, String(row[h] || "").length * 1.25); });
        return { wch: Math.max(10, Math.min(36, Math.ceil(maxLen + 2))) };
      });
    }
    XLSX.utils.book_append_sheet(wb, ws, "보이러_상품제원");
    const dt = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const fname = "보이러_상품제원_" + list.length + "종_" + dt + ".xlsx";
    if (typeof saveWorkbookFile === "function") saveWorkbookFile(wb, fname);
    else if (typeof downloadExcelFile === "function") downloadExcelFile(wb, fname);
    else XLSX.writeFile(wb, fname);
  }

  function buildExcelExportModal() {
    if (document.getElementById("z-lg-excel-backdrop")) return;
    const bd = document.createElement("div");
    bd.id = "z-lg-excel-backdrop";
    bd.innerHTML =
      '<div id="z-lg-excel-modal" role="dialog" aria-modal="true" aria-label="상품 제원 엑셀 다운로드">' +
        '<div class="z-set-hdr">' +
          '<h2><i class="fa-solid fa-file-excel" style="margin-right:7px;"></i>보이러 상품 · 제원 엑셀 다운로드</h2>' +
          '<button type="button" id="z-ex-close"><i class="fa-solid fa-xmark"></i> 닫기</button>' +
        '</div>' +
        '<div class="z-ex-body">' +
          '<div class="z-ex-filters">' +
            '<input type="text" id="z-ex-search" placeholder="제품명, 서브타이틀, 품목코드, BOM, 바코드, 제원 검색..." autocomplete="off" />' +
            '<select id="z-ex-cat" style="min-width:130px;"><option value="">전체 카테고리</option></select>' +
            '<label style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:700;cursor:pointer;"><input type="checkbox" id="z-ex-only-nd" /> N배송만</label>' +
            '<button type="button" id="z-ex-sel-all">검색 결과 전체선택</button>' +
            '<button type="button" id="z-ex-sel-none">선택 해제</button>' +
          '</div>' +
          '<div class="z-ex-opts">' +
            '<span style="color:var(--z-ink-muted);">포함 항목:</span>' +
            '<label><input type="checkbox" id="z-ex-opt-specs" checked /> 상세 제원(스펙 전체 자동 확장)</label>' +
            '<label><input type="checkbox" id="z-ex-opt-prices" checked /> 단가 · 매입가(VAT)</label>' +
            '<label><input type="checkbox" id="z-ex-opt-logi" checked /> N배송 재고 · 박스규격(CBM/PLT)</label>' +
          '</div>' +
          '<div class="z-ex-list" id="z-ex-list"></div>' +
        '</div>' +
        '<div class="z-ex-foot">' +
          '<span id="z-ex-status" style="font-size:12px;font-weight:700;color:var(--z-ink-2);">선택됨: 0종</span>' +
          '<div style="display:flex;gap:7px;flex-wrap:wrap;">' +
            '<button type="button" id="z-ex-dl-filtered">현재 검색 결과만 다운로드</button>' +
            '<button type="button" data-sheet-action="out" id="z-ex-dl-selected" data-z-lg-primary="1"><i class="fa-solid fa-download"></i> 선택 상품 엑셀 다운로드</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(bd);

    const close = () => bd.classList.remove("open");
    bd.addEventListener("click", e => { if (e.target === bd) close(); });
    document.getElementById("z-ex-close").addEventListener("click", close);

    const getFiltered = () => {
      const all = getLiveProducts();
      const q = (document.getElementById("z-ex-search").value || "").trim().toLowerCase();
      const cat = document.getElementById("z-ex-cat").value || "";
      const onlyNd = document.getElementById("z-ex-only-nd").checked;
      return all.filter(p => {
        if (cat && String(p.category || "") !== cat) return false;
        if (onlyNd && !p.isNdelivery) return false;
        if (!q) return true;
        const sm = extractSpecsMap(p);
        const specStr = Object.entries(sm).map(([k, v]) => k + " " + v).join(" ");
        const hay = [p.name, p.subtitle, p.itemCode, p.bomCode, p.barcode, p.category, p.memo, specStr].join(" ").toLowerCase();
        return hay.includes(q);
      });
    };

    const renderList = () => {
      const filtered = getFiltered();
      const all = getLiveProducts();
      const box = document.getElementById("z-ex-list");
      box.innerHTML = "";
      if (!filtered.length) {
        box.innerHTML = '<div style="padding:28px;text-align:center;font-size:12px;color:var(--z-ink-muted);">검색 조건에 맞는 상품이 없습니다.</div>';
      } else {
        filtered.forEach((p, idx) => {
          const pid = String(p.id || p.itemCode || p.name || idx);
          const col = pickCategoryColor(p.category || "", idx, "");
          const specCnt = Object.keys(extractSpecsMap(p)).length;
          const row = document.createElement("label");
          row.className = "z-ex-item";
          row.innerHTML =
            '<input type="checkbox" ' + (excelSelIds.has(pid) ? "checked" : "") + ' />' +
            '<div class="z-ex-item-main">' +
              '<div class="z-ex-item-title">' +
                '<span class="z-lg-cat-dot" style="--z-cat-dot:' + col + ';"></span>' +
                '<span>' + (p.name || "(이름 없음)") + '</span>' +
                '<span style="font-size:10px;padding:1px 6px;border-radius:99px;border:1px solid var(--z-bd);color:var(--z-ink-muted);">' + (p.category || "미분류") + '</span>' +
                '<span style="font-family:var(--z-mono);font-size:10px;color:var(--z-ink-muted);">제원 ' + specCnt + '개</span>' +
              '</div>' +
              '<div class="z-ex-item-sub">' + [p.subtitle, p.itemCode, p.barcode].filter(Boolean).join(" · ") + '</div>' +
            '</div>';
          row.querySelector("input").addEventListener("change", e => {
            if (e.target.checked) excelSelIds.add(pid);
            else excelSelIds.delete(pid);
            updateStatus();
          });
          box.appendChild(row);
        });
      }
      const updateStatus = () => {
        document.getElementById("z-ex-status").textContent = "선택됨: " + excelSelIds.size + "종 / 검색 결과: " + filtered.length + "종 (전체 " + all.length + "종)";
      };
      updateStatus();
    };

    const getOpts = () => ({
      specs: document.getElementById("z-ex-opt-specs").checked,
      prices: document.getElementById("z-ex-opt-prices").checked,
      logistics: document.getElementById("z-ex-opt-logi").checked
    });

    document.getElementById("z-ex-search").addEventListener("input", renderList);
    document.getElementById("z-ex-cat").addEventListener("change", renderList);
    document.getElementById("z-ex-only-nd").addEventListener("change", renderList);
    document.getElementById("z-ex-sel-all").addEventListener("click", () => {
      getFiltered().forEach((p, idx) => excelSelIds.add(String(p.id || p.itemCode || p.name || idx)));
      renderList();
    });
    document.getElementById("z-ex-sel-none").addEventListener("click", () => { excelSelIds.clear(); renderList(); });
    document.getElementById("z-ex-dl-filtered").addEventListener("click", () => { exportSelectedProductsToExcel(getFiltered(), getOpts()); close(); });
    document.getElementById("z-ex-dl-selected").addEventListener("click", () => {
      const all = getLiveProducts();
      const picked = all.filter((p, idx) => excelSelIds.has(String(p.id || p.itemCode || p.name || idx)));
      exportSelectedProductsToExcel(picked.length ? picked : getFiltered(), getOpts());
      close();
    });

    window.__openBeurerSpecExcelModal = () => {
      const all = getLiveProducts();
      excelSelIds.clear();
      all.forEach((p, idx) => excelSelIds.add(String(p.id || p.itemCode || p.name || idx)));
      const catSel = document.getElementById("z-ex-cat");
      const cats = [...new Set(all.map(p => String(p.category || "").trim()).filter(Boolean))];
      catSel.innerHTML = '<option value="">전체 카테고리 (' + cats.length + ')</option>' + cats.map(c => '<option value="' + c.replace(/"/g, "&quot;") + '">' + c + '</option>').join("");
      document.getElementById("z-ex-search").value = "";
      document.getElementById("z-ex-only-nd").checked = false;
      bd.classList.add("open");
      renderList();
      setTimeout(() => document.getElementById("z-ex-search").focus(), 40);
    };
  }

  function buildSettingsModal(origExtraBtns, dateInput) {
    if (document.getElementById("z-lg-settings-backdrop")) return;
    const bd = document.createElement("div");
    bd.id = "z-lg-settings-backdrop";
    bd.innerHTML =
      '<div id="z-lg-settings-modal" role="dialog" aria-modal="true" aria-label="BeurerDesk 설정">' +
        '<div class="z-set-hdr">' +
          '<h2><i class="fa-solid fa-sliders" style="margin-right:7px;"></i>BeurerDesk 설정 · 데이터 관리</h2>' +
          '<button type="button" id="z-set-close"><i class="fa-solid fa-xmark"></i> 닫기</button>' +
        '</div>' +
        '<div class="z-set-body">' +
          '<div class="z-set-card">' +
            '<div class="z-set-sec-title"><i class="fa-solid fa-file-excel"></i> 상품 · 제원 엑셀 &amp; 발주 이력</div>' +
            '<div class="z-set-desc">검색·필터로 원하는 보이러 상품의 전체 제원(스펙)과 단가를 엑셀(.xlsx)로 추출하거나 발주 이력을 조회합니다.</div>' +
            '<div class="z-set-btn-grid">' +
              '<button type="button" id="z-set-spec-excel" data-z-lg-primary="1"><i class="fa-solid fa-magnifying-glass"></i> 상품 · 제원 검색 엑셀 다운로드</button>' +
              '<button type="button" id="z-set-po-history"><i class="fa-solid fa-clock-rotate-left"></i> 발주이력</button>' +
              '<button type="button" data-sheet-action="in" id="z-set-import-excel"><i class="fa-solid fa-upload"></i> 마스터 엑셀 업로드</button>' +
            '</div>' +
          '</div>' +
          '<div class="z-set-card">' +
            '<div class="z-set-sec-title"><i class="fa-solid fa-shield-halved"></i> 백업 저장 &amp; 백업 불러오기</div>' +
            '<div class="z-set-desc">현재 보이러 상품, N배송 재고, 판매실적 및 발주서 상태를 파일로 백업하거나 복원합니다.</div>' +
            '<div class="z-set-btn-grid" id="z-set-backup-slot">' +
              '<button type="button" id="z-set-backup-save"><i class="fa-solid fa-floppy-disk"></i> 백업 저장</button>' +
              '<button type="button" id="z-set-backup-load"><i class="fa-solid fa-folder-open"></i> 백업 불러오기</button>' +
            '</div>' +
          '</div>' +
          '<div class="z-set-card">' +
            '<div class="z-set-sec-title"><i class="fa-solid fa-gears"></i> 운영 기준 &amp; 동기화</div>' +
            '<div class="z-set-row" id="z-set-date-slot"><span>최종 작성일</span></div>' +
            '<div class="z-set-row"><span>안전재고 경고 일수</span><div style="display:inline-flex;align-items:center;gap:6px;"><input type="number" id="z-set-alert-days" min="3" max="90" style="width:68px;text-align:center;" /><span style="font-size:11px;">일 미만</span></div></div>' +
            '<div class="z-set-btn-grid">' +
              '<button type="button" id="z-set-vendors"><i class="fa-solid fa-building"></i> 거래처 관리</button>' +
              '<button type="button" id="z-set-cats"><i class="fa-solid fa-palette"></i> 카테고리 관리</button>' +
            '</div>' +
          '</div>' +
          '<div class="z-set-card">' +
            '<div class="z-set-sec-title"><i class="fa-solid fa-display"></i> 화면 &amp; 워크스페이스</div>' +
            '<div class="z-set-row"><span>테마</span><div style="display:inline-flex;gap:5px;"><button type="button" id="z-set-th-light">라이트</button><button type="button" id="z-set-th-dark">다크</button></div></div>' +
            '<div class="z-set-row"><span>테이블 밀도</span><div style="display:inline-flex;gap:5px;"><button type="button" id="z-set-den-norm">표준</button><button type="button" id="z-set-den-comp">컴팩트</button></div></div>' +
            '<div class="z-set-row"><span>상단 요약 카드</span><button type="button" id="z-set-sum-btn">표시 / 숨김 전환</button></div>' +
          '</div>' +
          '<div class="z-set-card full" id="z-set-extra-card" style="display:none;">' +
            '<div class="z-set-sec-title"><i class="fa-solid fa-toolbox"></i> 기타 도구 &amp; 초기화</div>' +
            '<div class="z-set-btn-grid" id="z-set-extra-slot"></div>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(bd);

    const close = () => bd.classList.remove("open");
    bd.addEventListener("click", e => { if (e.target === bd) close(); });
    document.getElementById("z-set-close").addEventListener("click", close);
    document.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        const ex = document.getElementById("z-lg-excel-backdrop");
        if (ex && ex.classList.contains("open")) ex.classList.remove("open");
        else if (bd.classList.contains("open")) close();
      }
    });

    document.getElementById("z-set-backup-save").addEventListener("click", () => {
      close();
      if (origHeaderActionMap.backup) origHeaderActionMap.backup.click();
      else { const b = findActionBtnByText(/백업/); if (b) b.click(); }
    });
    document.getElementById("z-set-backup-load").addEventListener("click", () => {
      close();
      if (origHeaderActionMap.restore) { origHeaderActionMap.restore.click(); return; }
      const jsonInp = document.querySelector('[data-z-lg-orig-hdr="1"] input[type="file"], input[type="file"][accept*="json"]');
      if (jsonInp) { jsonInp.click(); return; }
      const b = findActionBtnByText(/복구|복원|불러오기/);
      if (b) b.click();
    });
    document.getElementById("z-set-po-history").addEventListener("click", () => {
      close();
      if (origHeaderActionMap.history) origHeaderActionMap.history.click();
      else { const b = findActionBtnByText(/발주\s*이력/); if (b) b.click(); }
    });
    document.getElementById("z-set-spec-excel").addEventListener("click", () => {
      close();
      if (typeof window.__openBeurerSpecExcelModal === "function") window.__openBeurerSpecExcelModal();
    });
    document.getElementById("z-set-import-excel").addEventListener("click", () => {
      close();
      const inp = document.getElementById("master-excel-input");
      if (inp) inp.click();
    });

    if (dateInput) document.getElementById("z-set-date-slot").appendChild(dateInput);
    const extraSlot = document.getElementById("z-set-extra-slot");
    const extraCard = document.getElementById("z-set-extra-card");
    if (origExtraBtns && origExtraBtns.length) {
      extraCard.style.display = "flex";
      origExtraBtns.forEach(b => extraSlot.appendChild(b));
    }

    const alertInp = document.getElementById("z-set-alert-days");
    const stockAlertSlider = document.getElementById("stock-alert-days");
    if (alertInp) {
      if (stockAlertSlider) alertInp.value = stockAlertSlider.value || "14";
      alertInp.addEventListener("change", () => {
        const v = Math.max(3, Math.min(90, parseInt(alertInp.value, 10) || 14));
        alertInp.value = v;
        if (typeof updateAlertThresholdDays === "function") updateAlertThresholdDays(v);
        else if (stockAlertSlider) { stockAlertSlider.value = v; stockAlertSlider.dispatchEvent(new Event("input")); }
      });
    }

    document.getElementById("z-set-vendors").addEventListener("click", () => { close(); const b = findActionBtnByText(/거래처\s*마스터\s*관리/); if (b) b.click(); });
    document.getElementById("z-set-cats").addEventListener("click", () => { close(); const b = findActionBtnByText(/카테고리\s*관리/); if (b) b.click(); });

    document.getElementById("z-set-th-light").addEventListener("click", () => toggleLocalTheme(false));
    document.getElementById("z-set-th-dark").addEventListener("click", () => toggleLocalTheme(true));
    const applyCompact = on => { document.documentElement.classList.toggle("z-lg-compact", on); try { localStorage.setItem(COMPACT_KEY, on ? "1" : "0"); } catch (_) {} };
    document.getElementById("z-set-den-norm").addEventListener("click", () => applyCompact(false));
    document.getElementById("z-set-den-comp").addEventListener("click", () => applyCompact(true));
    document.getElementById("z-set-sum-btn").addEventListener("click", () => { const t = document.getElementById("z-lg-summary-toggle"); if (t) t.click(); });

    let savedCompact = false;
    try { savedCompact = localStorage.getItem(COMPACT_KEY) === "1"; } catch (_) {}
    document.documentElement.classList.toggle("z-lg-compact", savedCompact);
  }

  function buildSpatialShell() {
    if (document.getElementById("z-lg-shell")) return;
    ensureSvgLens();

    const origHdr = document.querySelector("body > header") || document.querySelector("header");
    const mainEl = document.getElementById("main-content");
    if (!origHdr || !mainEl) return;

    const shell = document.createElement("div");
    shell.id = "z-lg-shell";

    const rail = document.createElement("aside");
    rail.id = "z-lg-rail";
    rail.innerHTML =
      '<div id="z-lg-rail-head">' +
        '<div id="z-lg-brand-cluster">' +
          '<div id="z-lg-brand-meta">' +
            '<span id="z-lg-brand-name">Beurer<b>Desk</b></span>' +
            '<span id="z-lg-brand-ver">V4.32 · LIQUID GLASS</span>' +
          '</div>' +
        '</div>' +
        '<button type="button" id="z-lg-rail-toggle" title="사이드바 접기/펼치기" aria-controls="z-lg-rail-nav"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>' +
      '</div>' +
      '<div id="z-lg-rail-top-slot">' +
        '<button type="button" id="z-lg-summary-toggle" title="상단 요약 카드 표시/숨김">' +
          '<i class="fa-solid fa-chart-simple"></i>' +
          '<span>요약 카드</span>' +
          '<span class="z-lg-sum-state" id="z-lg-sum-state">ON</span>' +
        '</button>' +
      '</div>' +
      '<nav id="z-lg-rail-nav" aria-label="주요 워크스페이스"></nav>' +
      '<div id="z-lg-rail-widget">' +
        '<div class="z-rw-hdr"><span>Live Status</span><i class="fa-solid fa-bolt"></i></div>' +
        '<div class="z-rw-stat" id="z-rw-alert-row" title="안전재고 미달 품목 바로가기"><span>안전재고 부족</span><b id="z-rw-alert-val">0건</b></div>' +
        '<div class="z-rw-stat" id="z-rw-po-row" title="발주서 장바구니 바로가기"><span>발주 대기 품목</span><b id="z-rw-po-val">0건</b></div>' +
        '<div class="z-rw-actions">' +
          '<button type="button" id="z-rw-excel-btn" title="검색하여 제원 포함 엑셀 다운로드"><i class="fa-solid fa-file-excel"></i> 제원엑셀</button>' +
          '<button type="button" id="z-rw-new-btn" title="신규 상품 등록"><i class="fa-solid fa-plus"></i> 신규상품</button>' +
        '</div>' +
        '<div class="z-rw-date" id="z-rw-date"></div>' +
      '</div>' +
      '<div id="z-lg-rail-foot">' +
        '<button type="button" id="z-lg-theme-btn" class="z-lg-rail-util" title="라이트/다크 전환"><i class="fa-solid fa-circle-half-stroke"></i><span id="z-lg-theme-lbl">다크 모드</span></button>' +
        '<button type="button" id="z-lg-tools-btn" class="z-lg-rail-util" title="설정 · 백업 · 발주이력"><svg class="desk-settings-icon" aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.51a2 2 0 0 1 1-1.73l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg><span>설정</span></button>' +
      '</div>';

    const stage = document.createElement("div");
    stage.id = "z-lg-stage";

    const sumDrawer = document.createElement("div");
    sumDrawer.id = "z-lg-summary-drawer";

    stage.appendChild(sumDrawer);
    shell.appendChild(rail);
    shell.appendChild(stage);
    document.body.insertBefore(shell, origHdr);





    const railNav = document.getElementById("z-lg-rail-nav");
    VIEW_META.forEach(m => {
      const btn = document.getElementById(m.btn);
      if (btn) { cleanNavButton(btn, m.short); railNav.appendChild(btn); }
    });

    const qnBtn = document.getElementById("quick-nav-open");
    const railFoot = document.getElementById("z-lg-rail-foot");
    const themeBtn = document.getElementById("z-lg-theme-btn");
    if (qnBtn && railFoot && themeBtn) {
      qnBtn.title = "빠른 이동 (Ctrl+K)";
      railFoot.insertBefore(qnBtn, themeBtn);
    }

    const dateInput = document.getElementById("header-last-updated-input");
    const origExtraBtns = [];
    const handled = new Set([qnBtn, ...VIEW_META.map(m => document.getElementById(m.btn))].filter(Boolean));

    Array.from(origHdr.querySelectorAll("button, label")).forEach(el => {
      if (handled.has(el) || el.closest("#z-lg-shell")) return;
      if (el.tagName === "LABEL" && el.querySelector("input[type='date']")) return;
      const tx = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (!tx) return;
      if (/발주\s*이력/.test(tx)) origHeaderActionMap.history = el;
      else if (/복구|복원|불러오기/.test(tx)) origHeaderActionMap.restore = el;
      else if (/백업/.test(tx)) origHeaderActionMap.backup = el;
      else if (el.tagName === "BUTTON") origExtraBtns.push(el);
    });
    origHdr.setAttribute("data-z-lg-orig-hdr", "1");

    const kpiGrid = findKpiGrid();
    if (kpiGrid) {
      kpiGrid.setAttribute("data-z-lg-kpi-grid", "1");
      Array.from(kpiGrid.children).forEach(ch => ch.setAttribute("data-z-lg-kpi-card", "1"));
      sumDrawer.appendChild(kpiGrid);
    }
    stage.appendChild(mainEl);
    groupSegmentedTabs();
    buildExcelExportModal();
    buildSettingsModal(origExtraBtns, dateInput);

    document.getElementById("z-rw-alert-row").addEventListener("click", () => {
      window.openNDeliveryWithSubTab('stock');
    });
    document.getElementById("z-rw-po-row").addEventListener("click", () => {
      const supplyCount = Number(document.getElementById("po-count-badge")?.textContent);
      const buyCount = Number(document.getElementById("buy-po-count-badge")?.textContent);
      document.getElementById(!supplyCount && buyCount ? "z-lg-nav-buy-po" : "tab-btn-po")?.click();
    });
    document.getElementById("z-rw-excel-btn").addEventListener("click", () => {
      if (typeof window.__openBeurerSpecExcelModal === "function") window.__openBeurerSpecExcelModal();
    });
    document.getElementById("z-rw-new-btn").addEventListener("click", () => {
      const mgrBtn = document.getElementById("tab-btn-manager");
      if (mgrBtn) mgrBtn.click();
      setTimeout(() => {
        const addBtn = findActionBtnByText(/신규\s*상품\s*등록|^\+\s*신규$/);
        if (addBtn) addBtn.click();
      }, 60);
    });

    document.addEventListener("click", e => {
      const b = e.target && e.target.closest ? e.target.closest("button") : null;
      if (!b || b.closest("#z-lg-excel-modal") || b.closest("#z-lg-settings-modal")) return;
      const tx = (b.textContent || "").replace(/\s+/g, " ").trim();
      if (/^마스터\s*엑셀\s*다운로드$/.test(tx) && typeof window.__openBeurerSpecExcelModal === "function") {
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        window.__openBeurerSpecExcelModal();
      }
    }, true);

    document.addEventListener("click", e => {
      if (e.target?.closest?.("button") && !e.target.closest("#z-lg-rail-toggle")) {
        setTimeout(() => { syncActiveState();  }, 30);
      }
    });

    // Keep rail state local so the product table and root theme observers stay idle.
    let railTimer;
    const applyRailState = collapsed => {
      rail.classList.toggle("z-lg-rail-collapsed", collapsed);
      const toggle = document.getElementById("z-lg-rail-toggle");
      toggle.title = collapsed ? "사이드바 펼치기" : "사이드바 접기";
      toggle.setAttribute("aria-label", toggle.title);
      toggle.setAttribute("aria-expanded", String(!collapsed));
    };
    let savedCollapse = null;
    try { savedCollapse = localStorage.getItem(RAIL_KEY); } catch (_) {}
    applyRailState(savedCollapse===null ? window.innerWidth < 1130 : savedCollapse==='1');

    document.getElementById("z-lg-rail-toggle").addEventListener("click", () => {
      const next = !rail.classList.contains("z-lg-rail-collapsed");
      clearTimeout(railTimer);
      // Limit paint containment to the two measured layouts. The viewer and comparison
      // screens benefit from keeping their normal compositing layers during the resize.
      const isolate = (currentTab === 'po' && activePoSubTab === 'purchase') ||
        (currentTab === 'ndelivery' && activeNDeliverySubTab === 'stock');
      rail.classList.toggle('bd-isolate-stage', isolate);
      rail.classList.add('bd-rail-moving');
      applyRailState(next);
      railTimer=setTimeout(()=>rail.classList.remove('bd-rail-moving','bd-isolate-stage'),340);
      try { localStorage.setItem(RAIL_KEY, next ? "1" : "0"); } catch (_) {}
    });

    const applySummaryState = hidden => {
      document.documentElement.classList.toggle("z-lg-summary-hidden", hidden);
      const badge = document.getElementById("z-lg-sum-state");
      if (badge) badge.textContent = hidden ? "OFF" : "ON";
    };
    let savedSumHide = false;
    try { savedSumHide = localStorage.getItem(SUM_KEY) === "1"; } catch (_) {}
    applySummaryState(savedSumHide);

    document.getElementById("z-lg-summary-toggle").addEventListener("click", () => {
      const next = !document.documentElement.classList.contains("z-lg-summary-hidden");
      applySummaryState(next);
      try { localStorage.setItem(SUM_KEY, next ? "1" : "0"); } catch (_) {}
    });

    themeBtn.addEventListener("click", () => toggleLocalTheme());

    document.getElementById("z-lg-tools-btn").addEventListener("click", () => {
      const bd = document.getElementById("z-lg-settings-backdrop");
      const stockAlert = document.getElementById("stock-alert-days");
      const setAlert = document.getElementById("z-set-alert-days");
      if (stockAlert && setAlert) setAlert.value = stockAlert.value || "14";
      if (bd) { bd.classList.add("open");  }
    });

    addPointerGlow(rail);
    addPointerGlow(mainEl);

    syncThemeFromParent();
    syncActiveState();
    
    setTimeout(() => { syncActiveState();  }, 200);
    setTimeout(() => { syncActiveState();  }, 850);

    if (typeof MutationObserver !== "undefined") {
      new MutationObserver(() => {
        
        clearTimeout(normDeb);
        normDeb = setTimeout(() => { syncActiveState(); groupSegmentedTabs();  }, 40);
      }).observe(mainEl, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });

      ["kpi-alert-count", "po-count-badge", "buy-po-count-badge"].forEach(id => {
        const node = document.getElementById(id);
        if (node) new MutationObserver(syncActiveState).observe(node, { childList: true, characterData: true, subtree: true });
      });
    }
    
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", buildSpatialShell);
  else buildSpatialShell();
})();
