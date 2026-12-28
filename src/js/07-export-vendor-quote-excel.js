async function exportVendorQuoteExcel(){
  const list=supplyCartItems();
  if(!list.length)return showToast("견적서에 담긴 품목이 없습니다.","warning");
  list.sort((a,b)=>String(a.name||"").localeCompare(String(b.name||""),"ko",{numeric:true}));
  let sq=0,se=0,sv=0,si=0;
  const rows=list.map((p,i)=>{const q=Number(poCart[p.id])||0,rp=Number(p.ecommercePrices?.regular)||Number(p.ecommercePrices?.consumer)||0,ui=Number(getPoProductSupplyInfo(p,selectedPoVendor).price)||0,ue=Math.round(ui/1.1),li=ui*q,le=Math.round(li/1.1),lv=li-le;sq+=q;se+=le;sv+=lv;si+=li;return{"순번":i+1,"품목코드":p.itemCode||"","품목명":p.name||"","상시가(VAT포함)":rp,"견적단가(VAT별도)":ue,"견적단가(VAT포함)":ui,"수량":q,"공급가액(VAT별도)":le,"부가세(10%)":lv,"합계금액(VAT포함)":li};});
  rows.push({"순번":"합계","품목코드":"","품목명":`총 ${list.length}종`,"상시가(VAT포함)":"","견적단가(VAT별도)":"","견적단가(VAT포함)":"","수량":sq,"공급가액(VAT별도)":se,"부가세(10%)":sv,"합계금액(VAT포함)":si});
  const safeV=(selectedPoVendor||"신규거래처").replace(/[\/\\?%*:|"<>]/g,"_");
  await downloadExcelFile(rows,"견적서",`보이러_견적서_${safeV}_${todayStr()}.xlsx`,[7,16,30,15,16,16,9,17,14,17],`"${selectedPoVendor||"신규거래처"}" 견적서 엑셀(매입가·마진 제외)이 저장되었습니다!`);
}
function ensurePoQuoteWorkbench(tbody){
  const tbl=tbody.closest("table");if(!tbl)return;
  const th=tbl.querySelector("thead");
  if(th&&th.getAttribute("data-po-ux-v2")!=="1"){
    th.setAttribute("data-po-ux-v2","1");
    th.innerHTML="<tr><th class=\"text-center w-10\">#</th><th class=\"text-left min-w-[200px]\">품목명 · 코드 · 상시가</th><th class=\"text-right w-[124px]\">기준 매입가</th><th class=\"text-left min-w-[196px]\">적용 매입가 (VAT별도)</th><th class=\"text-left min-w-[270px]\">공급가 · 견적단가 (VAT포함) / 마진 역산</th><th class=\"text-right w-[156px]\">단품 마진 · 마진합</th><th class=\"text-right w-[150px]\">수량 · 공급합계</th><th class=\"text-center w-10\">제외</th></tr>";
  }
  const wrap=tbl.parentElement;
  let wb=document.getElementById("po-quote-workbench");
  if(!wb&&wrap&&wrap.parentElement){
    wb=document.createElement("div");wb.id="po-quote-workbench";
    wb.innerHTML=`<div class="po-wb-kpis"><div class="po-wb-kpi"><span class="po-wb-kpi-lbl">선택 품목 · 총 수량</span><div class="po-wb-kpi-val" id="po-kpi-items">0종 · 0개</div><span class="po-wb-kpi-sub" id="po-kpi-vendor-sub">거래처 미지정</span></div><div class="po-wb-kpi"><span class="po-wb-kpi-lbl">총 매입원가 (VAT포함)</span><div class="po-wb-kpi-val" id="po-kpi-cost">₩0</div><span class="po-wb-kpi-sub" id="po-kpi-cost-ex">VAT별도 ₩0</span></div><div class="po-wb-kpi"><span class="po-wb-kpi-lbl">총 공급·견적 합계 (VAT포함)</span><div class="po-wb-kpi-val text-indigo-700" id="po-kpi-supply">₩0</div><span class="po-wb-kpi-sub" id="po-kpi-supply-ex">VAT별도 ₩0</span></div><div class="po-wb-kpi"><span class="po-wb-kpi-lbl">예상 총 마진 (평균 마진율)</span><div class="po-wb-kpi-val" id="po-kpi-margin">₩0</div><span class="po-wb-kpi-sub" id="po-kpi-margin-sub">단가 입력 시 자동 계산</span></div></div><div class="po-wb-bar"><div class="po-wb-group"><span class="text-[11px] font-extrabold text-slate-600"><i class="fa-solid fa-building text-orange-500 mr-1"></i>거래처/견적명</span><input type="text" id="po-quote-vendor-input" oninput="onPoQuoteVendorInput(this.value)" placeholder="미등록 거래처명 직접 입력..." class="w-44 font-bold"><span id="po-quote-vendor-badge" class="po-wb-vbadge bg-slate-100 text-slate-600">미지정</span><span class="po-wb-div"></span><span class="text-[11px] font-extrabold text-slate-600">목표 마진</span><input type="number" id="po-bulk-margin-input" value="25" step="1" min="-20" max="90" class="w-14 text-right font-bold"><span class="text-[11px] font-bold text-slate-500">%</span><button type="button" onclick="applyBulkTargetMarginToPo()" class="po-wb-btn bg-indigo-600 hover:bg-indigo-700 text-white">일괄적용</button><button type="button" onclick="applyBulkTargetMarginToPo(15)" class="po-wb-chip">15%</button><button type="button" onclick="applyBulkTargetMarginToPo(20)" class="po-wb-chip">20%</button><button type="button" onclick="applyBulkTargetMarginToPo(25)" class="po-wb-chip">25%</button><button type="button" onclick="applyBulkTargetMarginToPo(30)" class="po-wb-chip">30%</button><span class="po-wb-div"></span><span class="text-[11px] font-extrabold text-slate-600">상시가 할인</span><input type="number" id="po-bulk-discount-input" value="35" step="1" min="0" max="90" class="w-14 text-right font-bold"><span class="text-[11px] font-bold text-slate-500">%</span><button type="button" onclick="applyBulkDiscountRateToPo()" class="po-wb-btn bg-slate-700 hover:bg-slate-800 text-white">적용</button><select id="po-quote-round-unit" onchange="poQuoteRoundUnit=Number(this.value)||100"><option value="100" selected>100원 반올림</option><option value="1000">1,000원 반올림</option><option value="10">10원 반올림</option><option value="1">원 단위</option></select></div></div>`;
    wrap.parentElement.insertBefore(wb,wrap);
  }
  const vi=document.getElementById("po-quote-vendor-input");if(vi&&document.activeElement!==vi&&vi.value!==(selectedPoVendor||""))vi.value=selectedPoVendor||"";
  const vb=document.getElementById("po-quote-vendor-badge");
  if(vb){const vt=String(selectedPoVendor||"").trim();if(!vt){vb.textContent="미지정 · 견적 가능";vb.className="po-wb-vbadge bg-slate-100 text-slate-600 border border-slate-200";}else{const rv=typeof findRegisteredVendor==="function"?findRegisteredVendor(vt):null;if(rv){vb.textContent=`등록 · ${rv.vendorType||"일반거래처"}`;vb.className="po-wb-vbadge bg-indigo-50 text-indigo-700 border border-indigo-200";}else{vb.textContent="미등록 견적 거래처";vb.className="po-wb-vbadge bg-amber-50 text-amber-800 border border-amber-300";}}}
}
function renderPoCartTable(){
  const tbody=document.getElementById("po-cart-table-body"),vendorLabel=document.getElementById("po-active-vendor-label"),summaryEl=document.getElementById("po-summary-stats"),fnEl=document.getElementById("po-filename-preview");
  if(!tbody)return;
  updatePoBadge();
  ensurePoQuoteWorkbench(tbody);
  if(vendorLabel)vendorLabel.textContent=selectedPoVendor||"미지정 (신규 견적)";
  const list=supplyCartItems();
  if(fnEl)fnEl.textContent=priceRequestName(supplyRequestLabel(list));
  const g=id=>document.getElementById(id);
  if(!list.length){
    tbody.innerHTML="<tr><td colspan=\"8\" class=\"py-12 text-center text-slate-400 text-xs\">왼쪽에서 상품을 선택하면 여기에 단가와 수량이 표시됩니다.</td></tr>";
    if(summaryEl)summaryEl.textContent="선택 품목: 0종 | 총 발주 수량: 0개";
    if(g("po-kpi-items"))g("po-kpi-items").textContent="0종 · 0개";
    if(g("po-kpi-vendor-sub"))g("po-kpi-vendor-sub").textContent=selectedPoVendor||"거래처 미지정";
    if(g("po-kpi-cost"))g("po-kpi-cost").textContent="₩0";
    if(g("po-kpi-cost-ex"))g("po-kpi-cost-ex").textContent="VAT별도 ₩0";
    if(g("po-kpi-supply"))g("po-kpi-supply").textContent="₩0";
    if(g("po-kpi-supply-ex"))g("po-kpi-supply-ex").textContent="VAT별도 ₩0";
    if(g("po-kpi-margin"))g("po-kpi-margin").textContent="₩0";
    if(g("po-kpi-margin-sub"))g("po-kpi-margin-sub").textContent="상품을 담으면 실시간 집계됩니다";
    return;
  }
  let tq=0,tci=0,tce=0,ts=0,tm=0,neg=0;
  tbody.innerHTML=list.map((p,idx)=>{
    const qty=Number(poCart[p.id])||0,ge=Number(p.purchasePrice)||0,gi=Math.round(ge*1.1),rp=Number(p.ecommercePrices?.regular)||Number(p.ecommercePrices?.consumer)||0;
    const ci=getPoProductPurchaseInfo(p),si=getPoProductSupplyInfo(p,selectedPoVendor),sp=Number(si.price)||0,se=Math.round(sp/1.1),um=sp-ci.incVat;
    const mrNum=sp>0?(um/sp)*100:0,mr=mrNum.toFixed(1),dc=(rp>0&&sp>0)?(((rp-sp)/rp)*100).toFixed(1):null,ls=sp*qty,lm=um*qty;
    tq+=qty;tci+=ci.incVat*qty;tce+=ci.exVat*qty;ts+=ls;tm+=lm;if(um<0)neg++;
    const mpCls=um<0?"bg-rose-100 text-rose-700":(mrNum<15?"bg-amber-100 text-amber-800":"bg-emerald-100 text-emerald-800");
    const mtCls=um<0?"text-rose-600":(mrNum<15?"text-amber-700":"text-emerald-700");
    const sNote=si.selectedIdx===-1?"직접입력":(si.matchedVendors.length>0?(si.note||"등록단가"):"상시가 기본");
    const nCls=si.selectedIdx===-1?"bg-amber-100 text-amber-800":(si.matchedVendors.length>0?"bg-indigo-100 text-indigo-800":"bg-slate-100 text-slate-600");
    return`<tr class="po-ux-row text-xs"><td class="text-center font-mono font-bold text-slate-400">${idx+1}</td><td><div class="font-extrabold text-slate-900 text-[13px] leading-snug">${esc(p.name)}</div><div class="po-sub-meta"><span class="font-mono text-indigo-700 font-semibold">${esc(p.itemCode||"-")}</span>${rp>0?`<span>· 상시가 ₩${rp.toLocaleString()}</span>`: ""}</div></td><td class="text-right tabular-nums"><div class="font-bold text-slate-800">₩${gi.toLocaleString()}</div><div class="text-[10.5px] text-slate-400">별도 ₩${ge.toLocaleString()}</div></td><td><div class="po-inline-group"><select aria-label="매입가 기준" onchange="setPoItemCostBasis('${p.id}',this.value)" class="po-mini-sel bg-white border border-sky-200 text-sky-900"><option value="GENERAL" ${ci.basis==="GENERAL"?"selected":""}>①일반</option><option value="GROUP" ${ci.basis==="GROUP"?"selected":""}>②공구</option><option value="CLOSED" ${ci.basis==="CLOSED"?"selected":""}>③폐쇄몰</option><option value="NDELIVERY" ${ci.basis==="NDELIVERY"?"selected":""}>④N배송</option><option value="CUSTOM" ${ci.basis==="CUSTOM"?"selected":""}>✏️직접</option></select><input aria-label="적용 매입가 (VAT 별도)" type="number" value="${ci.exVat}" onchange="onPoItemCustomPurchaseInput('${p.id}',this.value)" class="po-num-inp w-[92px] bg-white border ${ci.basis==="CUSTOM"?"border-amber-500":"border-sky-300"} text-sky-950"><span class="text-[10.5px] text-slate-500 font-bold">원</span></div><div class="po-sub-meta"><span>VAT포함 <strong class="text-sky-700">₩${ci.incVat.toLocaleString()}</strong></span></div></td><td>${si.matchedVendors.length>0?`<div class="mb-1"><select aria-label="등록 거래처 공급가" onchange="selectPoVendorPriceOption('${p.id}',this.value)" class="po-mini-sel w-full max-w-[260px] bg-white border border-indigo-200 text-indigo-900"><optgroup label="📌 등록 거래처 공급가">${si.matchedVendors.map((mv,mi)=>{const nl=String(mv.note||"").trim()||"기본 공급가",vp=(!selectedPoVendor||selectedPoVendor==="미지정거래처")?`[${mv.name}] `:"";return`<option value="${mi}" ${si.selectedIdx===mi?"selected":""}>${esc(vp+"["+nl+"]")} ₩${(Number(mv.supplyPrice)||0).toLocaleString()}</option>`;}).join("")}</optgroup>${si.selectedIdx===-1?`<option value="CUSTOM" selected>✏️ 직접입력 (₩${sp.toLocaleString()})</option>`: ""}</select></div>`: ""}<div class="po-inline-group"><input aria-label="공급가 (VAT 포함)" type="number" value="${sp}" onchange="onPoItemSupplyPriceSelect('${p.id}',this.value)" class="po-num-inp w-[98px] bg-white border ${si.selectedIdx===-1?"border-amber-500":"border-indigo-300"} text-indigo-950"><span class="text-[10.5px] font-bold text-slate-500">원</span><input aria-label="목표 마진율" type="number" step="0.5" value="${sp>0?mr:""}" placeholder="마진%" onchange="onPoRowTargetMarginInput('${p.id}',this.value)" title="목표 마진율(%) 입력 시 견적가 자동 계산" class="po-num-inp w-[62px] bg-slate-50 border border-slate-300 text-emerald-700"><span class="text-[10.5px] font-bold text-emerald-700">%</span>${si.selectedIdx===-1&&si.matchedVendors.length>0?`<button type="button" onclick="onPoItemSupplyPriceSelect('${p.id}','AUTO')" title="등록 공급가로 복원" class="ui-micro-btn bg-amber-50 text-amber-700 border border-amber-200"><i class="fa-solid fa-rotate-left"></i></button>`: ""}</div><div class="po-sub-meta"><span>별도 ₩${se.toLocaleString()}</span>${dc!==null?`<span class="text-violet-600 font-semibold">· 상시가 ${Number(dc)>=0?"-"+dc:"+"+Math.abs(Number(dc))}%</span>`: ""}<span class="px-1.5 py-0.2 rounded-full text-[10px] font-bold ${nCls}" title="${esc(si.note||"")}">${esc(sNote)}</span></div></td><td class="text-right tabular-nums"><div class="flex items-center justify-end gap-1.5"><strong class="${mtCls} text-[13px] font-extrabold">₩${um.toLocaleString()}</strong><span class="po-margin-pill ${mpCls}">${mr}%</span></div><div class="text-[10.5px] text-slate-500 mt-0.5">마진합 ₩${lm.toLocaleString()}</div></td><td class="text-right tabular-nums"><div class="po-inline-group justify-end"><button type="button" onclick="updatePoItemQty('${p.id}',${Math.max(1,qty-1)})" aria-label="수량 줄이기" class="po-qty-step">−</button><input aria-label="발주 수량" type="number" min="1" value="${qty}" onchange="updatePoItemQty('${p.id}',this.value)" class="po-num-inp w-[60px] bg-white border border-violet-300 text-violet-950"><button type="button" onclick="updatePoItemQty('${p.id}',${qty+1})" aria-label="수량 늘리기" class="po-qty-step">+</button></div><div class="text-[10.5px] font-bold text-indigo-700 mt-1">합계 ₩${ls.toLocaleString()}</div></td><td class="text-center"><button type="button" onclick="togglePoProduct('${p.id}')" class="ui-close-btn remove-supply-item" aria-label="품목 제외" title="품목 제외"><i class="fa-solid fa-xmark"></i></button></td></tr>`;
  }).join("");
  const tmr=ts>0?((tm/ts)*100).toFixed(1):"0.0",tse=Math.round(ts/1.1);
  if(summaryEl)summaryEl.innerHTML=`선택 품목: <strong class="text-violet-700">${list.length}종</strong> | 총 발주 수량: <strong class="text-slate-900">${tq.toLocaleString()}개</strong> | 총 공급합계(VAT포함): <strong class="text-indigo-800">₩${ts.toLocaleString()}</strong> | 예상 총마진: <strong class="${tm>=0?"text-emerald-700":"text-rose-600"}">₩${tm.toLocaleString()} (${tmr}%)</strong>`;
  if(g("po-kpi-items"))g("po-kpi-items").textContent=`${list.length}종 · ${tq.toLocaleString()}개`;
  if(g("po-kpi-vendor-sub"))g("po-kpi-vendor-sub").textContent=selectedPoVendor?`대상: ${selectedPoVendor}`:"미지정 (신규 견적 작성중)";
  if(g("po-kpi-cost"))g("po-kpi-cost").textContent=`₩${tci.toLocaleString()}`;
  if(g("po-kpi-cost-ex"))g("po-kpi-cost-ex").textContent=`VAT별도 ₩${tce.toLocaleString()}`;
  if(g("po-kpi-supply"))g("po-kpi-supply").textContent=`₩${ts.toLocaleString()}`;
  if(g("po-kpi-supply-ex"))g("po-kpi-supply-ex").textContent=`VAT별도 ₩${tse.toLocaleString()} (부가세 ₩${(ts-tse).toLocaleString()})`;
  if(g("po-kpi-margin"))g("po-kpi-margin").innerHTML=`<span class="${tm<0?"text-rose-600":"text-emerald-700"}">₩${tm.toLocaleString()}</span><span class="text-[11px] font-extrabold px-2 py-0.5 rounded-full ${tm<0?"bg-rose-100 text-rose-700":"bg-emerald-100 text-emerald-800"}">${tmr}%</span>`;
  if(g("po-kpi-margin-sub"))g("po-kpi-margin-sub").textContent=neg>0?`⚠️ 역마진 품목 ${neg}종 확인 필요`:`평균 단품 마진 ₩${Math.round(tm/Math.max(1,tq)).toLocaleString()}/개`;
}
let _recent7CacheKey='';
let _recent7QtyMap=new Map();
let _recent7HasMatchSet=new Set();
