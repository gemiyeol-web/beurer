function renderBuyPoProductPicker(){
const listEl=document.getElementById('buy-po-product-picker-list');
if(!listEl)return;
const catFilter=document.getElementById('buy-po-picker-cat')?.value||'ALL';
const q=(document.getElementById('buy-po-picker-search')?.value||'').trim().toLowerCase();
const cfg=getBuyPoChannelConfig(buyPoChannelType);
const filtered=products.filter(p=>{
if(!isProductEligibleForBuyPo(p))return false;
if(catFilter!=='ALL'&&p.category!==catFilter)return false;
if(q){
const bom=getProductBomCode(p);
return[p.name,p.subtitle,p.itemCode,bom,p.barcode,p.category].some(f=>String(f||'').toLowerCase().includes(q));
}
return true;
});
if(filtered.length===0){
listEl.innerHTML=`<div class="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">현재 선택된 <strong>[${esc(cfg.colHeader)}]</strong> 단가가 등록(> 0원)된 상품이 없습니다. 상품 정보 관리에서 해당 채널 매입가를 등록해 주세요.</div>`;
return;
}
const activeFilteredEntries=getFilteredBuyPoEntries();
listEl.innerHTML=filtered.map(p=>{
const inCartQty=activeFilteredEntries.filter(e=>e.prodId===p.id).reduce((s,e)=>s+(Number(e.qty)||0),0);
const basePrice=Number(p.purchasePrice)||0;
const chPrice=cfg.getPrice(p);
const diff=chPrice-basePrice;
const recent7=getRecent7DaysShippedQtyForProduct(p);
const catStyle=getCategoryStyle(p.category);
return`
<div onclick="addManualProductToBuyPo('${p.id}')" data-selected-card="${inCartQty>0?'1':'0'}" class="v3-product-card p-2.5 rounded-xl border transition cursor-pointer space-y-2"> <div class="flex items-start justify-between gap-2"> <div class="flex items-center gap-2 min-w-0"> <img ${productSaleAttrs(p)} data-beurer-thumb decoding="async" src="${esc(p.thumbImg)||'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2280%22%20height%3D%2280%22%20viewBox%3D%220%200%2080%2080%22%3E%3Cpath%20fill%3D%22%238594a0%22%20d%3D%22M22%2032l18-10%2018%2010v19L40%2061%2022%2051z%22%2F%3E%3Cpath%20fill%3D%22%23b2c0cb%22%20d%3D%22M22%2032l18-10%2018%2010-18%2010z%22%2F%3E%3Cpath%20fill%3D%22%236b7b8a%22%20d%3D%22M40%2042l18-10v19L40%2061z%22%2F%3E%3Cpath%20fill%3D%22%23e7eef4%22%20d%3D%22M30%2027l4-2%2018%2010v8l-4%202v-8z%22%2F%3E%3C%2Fsvg%3E' }" class="v3-img-self-white w-9 h-9 rounded-lg border border-slate-200 object-contain bg-white flex-shrink-0"> <div class="min-w-0"> <div class="flex items-center gap-1 flex-wrap"> ${getSoldOutBadgeHtml(p)}${window.renderSigCatBadge(p.category)} <span class="text-[10px] font-bold text-slate-500">최근7일출고: ${recent7}개</span> </div> <h4 class="text-xs font-bold text-slate-900 truncate mt-0.5">${esc(p.name)}</h4> <p class="text-[10px] text-slate-500 truncate">${esc(p.subtitle||'-')}</p> </div> </div> <div class="text-right flex-shrink-0">
${inCartQty>0?`<span class="ui-status-pill bg-teal-600 text-white font-extrabold">담김 ${inCartQty}개</span>` :`<span class="text-[11px] font-bold text-teal-600">+ 담기</span>`}
</div> </div> <div class="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-slate-100 text-[11px]"> <div class="bg-slate-100 px-2 py-1 rounded-lg border border-slate-200"> <span class="text-[10px] text-slate-500 block font-semibold">① 원공급가(일반매입가)</span> <strong class="text-slate-900">₩${basePrice.toLocaleString()}</strong> </div> <div class="bg-teal-50/70 border-teal-200 px-2 py-1 rounded-lg border"> <span class="text-[10px] text-teal-800 block font-bold">② ${esc(cfg.colHeader)}</span> <strong class="text-teal-950">₩${chPrice.toLocaleString()}</strong><span class="text-[9px] ${diff<=0?'text-emerald-700':'text-rose-600'} ml-1">(${diff>0?'+':''}${diff.toLocaleString()})</span> </div> </div> </div>
`;
}).join('');
}
// The launcher reserves space for its overlay in the document padding.
function fitBuyPoFooter(){
 const panel=document.getElementById('buy-po-step3-panel');
 if(!panel||currentTab!=='po'||activePoSubTab!=='purchase')return;
 const inset=getComputedStyle(document.documentElement).paddingBottom;
 if(panel.style.getPropertyValue('--buy-inset')!==inset)panel.style.setProperty('--buy-inset',inset);
}
window.addEventListener('resize',fitBuyPoFooter);
function summarizeBuyOrders(filteredEntries){
const byId=new Map(products.map(p=>[p.id,p]));
const summaryMap=new Map();
filteredEntries.forEach(e=>{
const p=byId.get(e.prodId);
if(!p)return;
if(!summaryMap.has(p.id)){
summaryMap.set(p.id,{
product:p,
qty:0,
rowCount:0,
vendors:new Set()
});
}
const item=summaryMap.get(p.id);
item.qty+=(Number(e.qty)||0);
item.rowCount+=1;
if(e.vendorName&&e.vendorName.trim())item.vendors.add(e.vendorName.trim());
});
return Array.from(summaryMap.values());
}
function renderBuyPoTables(){
fitBuyPoFooter();
const sumTbody=document.getElementById('buy-po-summary-tbody');
const subTbody=document.getElementById('buy-po-subtotal-tbody');
const statsEl=document.getElementById('buy-po-summary-stats');
if(!sumTbody||!subTbody)return;
const cfg=getBuyPoChannelConfig(buyPoChannelType);
const filteredEntries=getFilteredBuyPoEntries();
if(filteredEntries.length===0){
const emptyHtml=`<tr><td colspan="7" class="py-12 text-center text-slate-400 text-xs">선택된 거래처 구분/수동 선택 조건 및 <strong>[${esc(cfg.colHeader)}]</strong> 등록 조건에 부합하는 취합 내역이 없습니다.<br>우측 상단 <strong>[주문서 엑셀 업로드]</strong>로 자동 취합하거나 좌측 <strong>STEP 2 목록</strong>에서 상품을 클릭해 담아주세요.</td></tr>`;
sumTbody.innerHTML=emptyHtml;
subTbody.innerHTML=emptyHtml;
if(statsEl)statsEl.textContent='총계 품목: 0종 | 총 발주 수량: 0개';
return;
}
const summaryList=summarizeBuyOrders(filteredEntries);
let totalQty=0;
let totalBaseAmt=0;
let totalChannelAmt=0;
sumTbody.innerHTML=summaryList.map(item=>{
const p=item.product;
const basePrice=Number(p.purchasePrice)||0;
const channelPrice=cfg.getPrice(p);
const isCustomPrice=buyPoCustomPrices[p.id]!== undefined;
const diff=channelPrice-basePrice;
const diffRate=basePrice>0?((diff/basePrice)*100).toFixed(1):'0.0';
const recent7=getRecent7DaysShippedQtyForProduct(p);
totalQty+=item.qty;
totalBaseAmt+=basePrice*item.qty;
totalChannelAmt+=channelPrice*item.qty;
const vendorListStr=item.vendors.size>0?Array.from(item.vendors).join(', '):'거래처 미입력(빈칸)';
return`
<tr class="hover:bg-slate-50 transition"> <td data-flow-label="품목 코드" class="py-2.5 px-3 font-mono text-xs font-bold text-indigo-950">${esc(p.itemCode||'-')}</td> <td data-flow-label="상품명" class="py-2.5 px-3"> <div class="font-bold text-slate-900 text-xs sm:text-sm">${esc(p.name)}</div> <div class="text-[10px] text-slate-500 mt-0.5">소계 행수: <strong>${item.rowCount}행</strong> · 거래처: ${esc(vendorListStr)}</div> </td> <td data-flow-label="원공급가 (일반 매입가)" class="py-2.5 px-3 text-right bg-slate-100/80 border-l border-slate-200 font-extrabold text-slate-900">
₩${basePrice.toLocaleString()}
<span class="block text-[10px] font-normal text-slate-500">합계: ₩${(basePrice*item.qty).toLocaleString()}</span> </td> <td data-flow-label="${esc(cfg.colHeader)}" class="py-2.5 px-3 text-right bg-teal-50/50 border-l border-teal-100"> <div class="inline-flex items-center justify-end gap-1"> <span class="text-[10px] text-teal-800 font-bold">₩</span> <input type="number" min="0" value="${channelPrice}" onchange="updateBuyPoCustomPrice('${p.id}', this.value)"
title="적용 매입가(VAT별도)를 임의로 직접 수정할 수 있습니다"
class="w-24 px-2 py-0.5 text-right font-black text-teal-950 bg-white border-2 ${isCustomPrice?'border-amber-500 ring-1 ring-amber-300':'border-teal-300'} rounded-lg !min-h-0 !h-7">
${isCustomPrice?`<button type="button" onclick="resetBuyPoCustomPrice('${p.id}')" title="기본 단가로 복원" class="ui-micro-btn text-amber-700 hover:text-rose-600"><i class="fa-solid fa-rotate-left"></i></button>` :''}
</div> <div class="text-[10px] mt-1"> <span class="buy-delta px-1.5 py-0.2 rounded-full font-bold ${diff<=0?'bg-emerald-100 text-emerald-800':'bg-rose-100 text-rose-700'}">
일반대비 ${diff>0?'+':''}${diff.toLocaleString()}원 (${diffRate}%)
</span> </div> </td> <td data-flow-label="발주 수량" class="py-2.5 px-3 text-right bg-amber-50/40 border-l border-amber-100"> <div class="inline-flex items-center justify-end gap-1"> <input type="number" min="1" value="${item.qty}" onchange="updateBuyPoSummaryQty('${p.id}', this.value)"
class="w-20 px-2 py-0.5 text-right font-extrabold text-amber-950 bg-white border-2 border-amber-300 rounded-lg !min-h-0 !h-7"> <span class="text-xs font-bold text-amber-900">개</span> </div> <div class="text-[10px] text-slate-500 mt-0.5">최근7일 실출고: <strong>${recent7}개</strong></div> </td> <td class="py-2.5 px-2.5 text-center"> <div class="flex items-center justify-center gap-1"> <button type="button" onclick="addVendorRowForBuyPoProduct('${p.id}', true)" title="이 품목의 거래처 행 추가하기 (2번 시트 소계로 이동)" class="ui-micro-btn bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 font-extrabold transition whitespace-nowrap">
+ 거래처추가
</button> <button type="button" onclick="removeBuyPoProductAll('${p.id}')" title="이 품목 전체 삭제" class="ui-close-btn text-slate-400 hover:text-rose-600"><i class="fa-solid fa-trash-can"></i></button> </div> </td> </tr>
`;
}).join('');
const allVendorOptions=getAllUniqueVendorNames();
const dlId='buy-po-sub-vendor-datalist';
let dlEl=document.getElementById(dlId);
if(!dlEl){dlEl=document.createElement('datalist');dlEl.id=dlId;document.body.appendChild(dlEl);}
dlEl.innerHTML=allVendorOptions.map(vn=>`<option value="${esc(vn)}"></option>`).join('');
subTbody.innerHTML=filteredEntries.map(e=>{
const p=products.find(prod=>prod.id===e.prodId);
if(!p)return'';
const basePrice=Number(p.purchasePrice)||0;
const channelPrice=cfg.getPrice(p);
const isCustomPrice=buyPoCustomPrices[p.id]!== undefined;
const vType=getVendorTypeByName(e.vendorName);
return`
<tr class="hover:bg-slate-50 transition"> <td data-flow-label="거래처" class="py-2.5 px-3 bg-indigo-50/30"> <div class="flex items-center gap-1.5"> <input type="text" list="${dlId}" value="${esc(e.vendorName||'')}" placeholder="거래처 직접 입력 또는 선택 (빈칸 가능)" onchange="updateBuyPoSubtotalRow('${e.id}', 'vendorName', this.value)"
class="w-44 px-2.5 py-0.5 bg-white border-2 ${e.vendorName?'border-indigo-300':'border-amber-300'} rounded-lg text-xs font-bold text-indigo-950 focus:outline-none focus:border-indigo-600 !min-h-0 !h-7">
${e.vendorName?`<span class="ui-status-pill bg-indigo-100 text-indigo-800 font-extrabold whitespace-nowrap">${esc(vType)}</span>` :`<span class="ui-status-pill bg-amber-100 text-amber-800 font-bold whitespace-nowrap">빈칸</span>`}
</div> </td> <td data-flow-label="품목 코드" class="py-2.5 px-3 font-mono text-xs font-bold text-slate-800">${esc(p.itemCode||'-')}</td> <td data-flow-label="상품명" class="py-2.5 px-3 font-bold text-slate-900 text-xs">${esc(p.name)}</td> <td data-flow-label="원공급가 (일반 매입가)" class="py-2.5 px-3 text-right bg-slate-100/70 border-l border-slate-200 font-bold text-slate-800">₩${basePrice.toLocaleString()}</td> <td data-flow-label="${esc(cfg.colHeader)}" class="py-2.5 px-3 text-right bg-teal-50/40 border-l border-teal-100"> <div class="inline-flex items-center justify-end gap-1"> <input type="number" min="0" value="${channelPrice}" onchange="updateBuyPoCustomPrice('${p.id}', this.value)"
title="적용 매입가(VAT별도) 임의 수정"
class="w-24 px-2 py-0.5 text-right font-extrabold text-teal-950 bg-white border ${isCustomPrice?'border-amber-500':'border-teal-300'} rounded-lg !min-h-0 !h-7"> </div> </td> <td data-flow-label="발주 수량" class="py-2.5 px-3 text-right bg-amber-50/40 border-l border-amber-100"> <input type="number" min="1" value="${e.qty}" onchange="updateBuyPoSubtotalRow('${e.id}', 'qty', this.value)"
class="w-20 px-2 py-0.5 text-right font-extrabold text-amber-950 bg-white border border-amber-300 rounded-lg !min-h-0 !h-7"> </td> <td class="py-2.5 px-2.5 text-center"> <div class="flex items-center justify-center gap-1"> <button type="button" onclick="addVendorRowForBuyPoProduct('${p.id}', false)" title="이 품목에 다른 거래처 행 추가하기" class="ui-micro-btn bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 font-extrabold transition whitespace-nowrap">
+거래처추가
</button> <button type="button" onclick="removeBuyPoSubtotalEntry('${e.id}')" title="이 행 삭제" class="ui-close-btn text-slate-400 hover:text-rose-600"><i class="fa-solid fa-xmark"></i></button> </div> </td> </tr>
`;
}).join('');
if(statsEl){
const diffTotal=totalChannelAmt-totalBaseAmt;
statsEl.innerHTML=`
<span>총계 품목: <strong class="text-slate-900">${summaryList.length}종</strong></span> <span class="mx-1.5 text-slate-300">|</span> <span>총 수량: <strong class="text-teal-800">${totalQty.toLocaleString()}개</strong></span> <span class="mx-1.5 text-slate-300">|</span> <span>원공급가(일반) 합계: <strong>₩${totalBaseAmt.toLocaleString()}</strong></span> <span class="mx-1.5 text-slate-300">|</span> <span>${esc(cfg.colHeader)} 합계: <strong class="text-teal-700">₩${totalChannelAmt.toLocaleString()}</strong> (${diffTotal>0?'+':''}₩${diffTotal.toLocaleString()})</span>
`;
}
}
