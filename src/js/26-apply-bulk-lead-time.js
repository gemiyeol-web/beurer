function applyBulkLeadTime(val){
const parsed=Number(val);
const days=isNaN(parsed)?0:Math.max(0,Math.min(60,Math.round(parsed)));
const sliderEl=document.getElementById('sim-leadtime-bulk');
const labelEl=document.getElementById('sim-leadtime-bulk-label');
if(sliderEl)sliderEl.value=Math.min(15,days);
if(labelEl)labelEl.textContent=`${days}일 (일괄)`;
products.forEach(p=>{
if(!p.nDelivery)p.nDelivery={};
p.nDelivery.leadTimeDays=days;
});
const editorLeadEl=document.getElementById('edit-lead-time');
if(editorLeadEl)editorLeadEl.value=days;
saveToStorage();
renderNDeliveryCalculator();
renderAllStockTable();
updateKpiBar();
}
function toggleNDeliveryStep1(){
isNDeliveryStep1Hidden=!isNDeliveryStep1Hidden;
const step1El=document.getElementById('ndelivery-step1-panel');
const step2El=document.getElementById('ndelivery-step2-panel');
const labelEl=document.getElementById('label-toggle-ndelivery-step1');
const expandBtn=document.getElementById('btn-expand-ndelivery-step1');
if(isNDeliveryStep1Hidden){
if(step1El)step1El.classList.add('hidden');
if(step2El){
step2El.classList.remove('lg:col-span-8','lg:col-span-9');
step2El.classList.add('lg:col-span-12');
}
if(labelEl)labelEl.textContent='상품 선택';
if(expandBtn){
expandBtn.classList.remove('hidden');
expandBtn.classList.add('inline-flex');
}
showToast('상품 선택창을 닫았습니다.','info');
}else{
if(step1El)step1El.classList.remove('hidden');
if(step2El){
step2El.classList.remove('lg:col-span-12','lg:col-span-9');
step2El.classList.add('lg:col-span-8');
}
if(labelEl)labelEl.textContent='선택창 닫기';
if(expandBtn){
expandBtn.classList.add('hidden');
expandBtn.classList.remove('inline-flex');
}
}
}
function toggleNDeliveryItemSelection(prodId){
if(selectedNDeliveryIds.has(prodId))selectedNDeliveryIds.delete(prodId);
else selectedNDeliveryIds.add(prodId);
saveCartStatesToStorage();
renderNDeliveryCalculator();
renderAllStockTable();
}
function removeProductFromNDeliveryStep2(prodId){
const p=products.find(item=>item.id===prodId);
selectedNDeliveryIds.delete(prodId);
saveCartStatesToStorage();
renderNDeliveryCalculator();
renderAllStockTable();
if(p)showToast(`'${p.name}' 제품이 STEP 2 발주 목록에서 제외되었습니다.`,'info');
}
function addProductFromStockToStep2Only(prodId){
const p=products.find(item=>item.id===prodId);
if(!p)return;
if(selectedNDeliveryIds.has(prodId)){
selectedNDeliveryIds.delete(prodId);
saveCartStatesToStorage();
renderAllStockTable();
renderNDeliveryCalculator();
showToast(`'${p.name}' 제품이 STEP 2 발주 목록에서 제외되었습니다. (현재 ${selectedNDeliveryIds.size}종)`,'info');
}else{
selectedNDeliveryIds.add(prodId);
saveCartStatesToStorage();
renderAllStockTable();
renderNDeliveryCalculator();
showToast(`'${p.name}' 제품이 N배송 납품관리 STEP 2에 추가되었습니다! (현재 ${selectedNDeliveryIds.size}종)`);
}
}
function selectAllNDeliveryItems(selectAll){
selectedNDeliveryIds.clear();
if(selectAll){
products.filter(p=>p.nDelivery&&p.nDelivery.enabled).forEach(p=>selectedNDeliveryIds.add(p.id));
}
saveCartStatesToStorage();
renderNDeliveryCalculator();
showToast(selectAll?'모든 N배송 상품이 선택되었습니다.':'N배송 상품 선택이 모두 해제되었습니다.','info');
}
function isProductCriticalForNDelivery(p){
if(!p||!p.nDelivery||!p.nDelivery.enabled)return false;
const st=getRecommendedOrderStats(p);
return(st.daysLeft<=alertThresholdDays||st.daysLeft<=st.leadTime||st.stock===0);
}
function addCriticalProductFromStockToStep2(prodId,jumpImmediately=false){
const p=products.find(item=>item.id===prodId);
if(!p)return;
if(selectedNDeliveryIds.has(prodId)){
selectedNDeliveryIds.delete(prodId);
saveCartStatesToStorage();
renderAllStockTable();
renderNDeliveryCalculator();
showToast(`'${p.name}' 품목이 N배송 납품관리 STEP 2 발주 목록에서 제외되었습니다. (현재 ${selectedNDeliveryIds.size}종)`,'info');
return;
}
selectedNDeliveryIds.add(prodId);
saveCartStatesToStorage();
renderAllStockTable();
renderNDeliveryCalculator();
if(jumpImmediately){
switchNDeliverySubTab('delivery');
showToast(`🚨 품절위험 '${p.name}' 품목이 N배송 납품관리 STEP 2에 추가되었습니다! (총 ${selectedNDeliveryIds.size}종)`);
}else{
showToast(`🚨 '${p.name}' 품목이 납품관리 STEP 2에 추가되었습니다! (현재 ${selectedNDeliveryIds.size}종 · [납품 관리]에서 발주 확정)`);
}
}
function collectAllCriticalProductsToNDelivery(){
selectedNDeliveryIds.clear();
products.filter(p=>isProductCriticalForNDelivery(p)).forEach(p=>{
selectedNDeliveryIds.add(p.id);
});
saveCartStatesToStorage();
renderAllStockTable();
renderNDeliveryCalculator();
if(selectedNDeliveryIds.size===0){
showToast(`현재 재고 경고(${alertThresholdDays}일 이하)에 해당하는 품절위험 품목이 없습니다.`,'warning');
return;
}
switchNDeliverySubTab('delivery');
showToast(`🚨 품절위험 품목 ${selectedNDeliveryIds.size}종만 모아서 N배송 납품관리 STEP 2에 세팅했습니다!`);
}
function selectCriticalOnlyNDeliveryItems(){
selectedNDeliveryIds.clear();
products.filter(p=>isProductCriticalForNDelivery(p)).forEach(p=>{
selectedNDeliveryIds.add(p.id);
});
saveCartStatesToStorage();
renderNDeliveryCalculator();
renderAllStockTable();
showToast(`품절위험 품목(${selectedNDeliveryIds.size}종)만 STEP 2 발주 목록에 선택되었습니다.`);
}
function selectNeedOrderNDeliveryItems(){
selectedNDeliveryIds.clear();
products.filter(p=>p.nDelivery&&p.nDelivery.enabled).forEach(p=>{
const st=getRecommendedOrderStats(p);
if(st.recPalletQty>0||st.stock<=st.safetyStock){
selectedNDeliveryIds.add(p.id);
}
});
saveCartStatesToStorage();
renderNDeliveryCalculator();
showToast(`발주 필요 품목(${selectedNDeliveryIds.size}종)만 선택되었습니다.`);
}
function updateInventorySimulation(){
const targetDays=document.getElementById('sim-target-days').value;
const safetyDays=document.getElementById('sim-safety-days').value;
const demandFactor=document.getElementById('sim-demand-factor').value;
document.getElementById('sim-target-days-label').textContent=`${targetDays}일분`;
document.getElementById('sim-safety-days-label').textContent=`+${safetyDays}일분`;
document.getElementById('sim-demand-factor-label').textContent=`${demandFactor}% ${demandFactor==100?'(평시)':demandFactor>100?'(성수기)':'(비수기)'}`;
renderNDeliveryCalculator();
updateKpiBar();
}
function renderNDeliveryCalculator(){
const step1ListEl=document.getElementById('ndelivery-step1-list');
const tbody=document.getElementById('ndelivery-table-body');
const tfoot=document.getElementById('ndelivery-table-foot');
const footerSummaryEl=document.getElementById('ndelivery-step2-footer-summary');
if(!tbody)return;
const nDeliveryProducts=products.filter(p=>p.nDelivery&&p.nDelivery.enabled);
const catFilter=document.getElementById('ndelivery-picker-cat')?.value||'ALL';
const q=(document.getElementById('ndelivery-step1-search')?.value||'').trim().toLowerCase();
if(step1ListEl){
const filteredStep1=nDeliveryProducts.filter(p=>{
if(catFilter!=='ALL'&&p.category!==catFilter)return false;
if(!q)return true;
const bom=getProductBomCode(p);
return[p.name,p.subtitle,p.itemCode,bom,p.barcode,p.category].some(f=>String(f||'').toLowerCase().includes(q));
});
if(filteredStep1.length===0){
step1ListEl.innerHTML=`<div class="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">표시할 N배송 상품이 없습니다.</div>`;
}else{
step1ListEl.innerHTML=filteredStep1.map(p=>{
const isSelected=selectedNDeliveryIds.has(p.id);
const catStyle=getCategoryStyle(p.category);
const stats=getRecommendedOrderStats(p);
const nd=p.nDelivery||{};
const perPallet=Math.max(1,Number(nd.unitsPerPallet)||1);
const perBox=Math.max(1,Number(nd.unitsPerBox)||1);
const isCritical=stats.daysLeft<=alertThresholdDays||stats.daysLeft<=stats.leadTime||stats.stock===0;
let statusBadge='';
if(isCritical)statusBadge=`<span class="ui-status-pill font-extrabold bg-rose-100 text-rose-700 border border-rose-300">품절위험</span>`;
else if(stats.stock<=stats.safetyStock)statusBadge=`<span class="ui-status-pill font-extrabold bg-amber-100 text-amber-900 border border-amber-300">발주필요</span>`;
else statusBadge=`<span class="ui-status-pill font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">안전</span>`;
return`
<div onclick="toggleNDeliveryItemSelection('${p.id}')" class="p-2.5 rounded-xl border transition cursor-pointer space-y-2 ${isSelected?'bg-emerald-50/90 border-emerald-500 ring-1 ring-emerald-500/20 shadow-sm':'bg-white border-slate-200 hover:border-emerald-300'}"> <div class="flex items-start justify-between gap-2"> <div class="flex items-center gap-2 min-w-0"> <div class="w-4 h-4 rounded flex items-center justify-center flex-shrink-0 border ${isSelected?'bg-emerald-600 border-emerald-600 text-white':'border-slate-300 bg-white'}">
${isSelected?'<i class="fa-solid fa-check text-[10px]"></i>':''}
</div> <img ${productSaleAttrs(p)} data-beurer-thumb decoding="async" src="${esc(p.thumbImg)||'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2280%22%20height%3D%2280%22%20viewBox%3D%220%200%2080%2080%22%3E%3Cpath%20fill%3D%22%238594a0%22%20d%3D%22M22%2032l18-10%2018%2010v19L40%2061%2022%2051z%22%2F%3E%3Cpath%20fill%3D%22%23b2c0cb%22%20d%3D%22M22%2032l18-10%2018%2010-18%2010z%22%2F%3E%3Cpath%20fill%3D%22%236b7b8a%22%20d%3D%22M40%2042l18-10v19L40%2061z%22%2F%3E%3Cpath%20fill%3D%22%23e7eef4%22%20d%3D%22M30%2027l4-2%2018%2010v8l-4%202v-8z%22%2F%3E%3C%2Fsvg%3E' }" class="v3-img-self-white w-9 h-9 rounded-lg border border-slate-200 object-contain bg-white flex-shrink-0"> <div class="min-w-0"> <div class="flex items-center gap-1 flex-wrap"> ${getSoldOutBadgeHtml(p)}${window.renderSigCatBadge(p.category)}
${statusBadge}
</div> <h4 class="text-xs font-bold text-slate-900 truncate mt-0.5">${esc(p.name)}</h4> <p class="text-[10px] text-slate-500 truncate">${esc(p.subtitle||'-')}</p> </div> </div> <div class="text-right flex-shrink-0"> <span class="text-[10px] text-slate-500 block">현재고 ${stats.stock.toLocaleString()}개</span> <span class="text-[10px] font-bold ${isSelected?'text-emerald-700':'text-slate-400'}">${isSelected?'선택됨':'+ 선택'}</span> </div> </div> <div class="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-slate-200/70 text-[11px]"> <div class="bg-white/90 px-2 py-1 rounded-lg border border-slate-200/80"> <span class="text-[10px] text-slate-500 block">현재고 / 소진일</span> <strong class="text-slate-800">${stats.stock.toLocaleString()}개</strong> <span class="text-[9px] ${isCritical?'text-rose-600 font-bold':'text-slate-400'} block">(${stats.daysLeft===999?'무제한':stats.daysLeft.toFixed(1)+'일분'})</span> </div> <div class="bg-white/90 px-2 py-1 rounded-lg border border-emerald-100"> <span class="text-[10px] text-emerald-700 block">주간 / 일간판매</span> <strong class="text-emerald-900">주 ${stats.baseWeeklySales.toLocaleString()}개</strong> <span class="text-[9px] text-emerald-600 block">(일 약 ${stats.roundedDailySales}개)</span> </div> <div onclick="event.stopPropagation(); openPalletCalcExplainerModal('${p.id}')" title="클릭하여 추천수량 및 순수부족분 산출 공식 팝업 확인" class="bg-white/90 px-2 py-1 rounded-lg border ${stats.recPalletQty>0?'border-amber-200 hover:border-amber-400 hover:bg-amber-50/50':'border-slate-200 hover:border-slate-300'} cursor-pointer group transition"> <span class="text-[10px] text-slate-500 flex items-center justify-between"> <span>추천수량(PLT)</span> <i class="fa-solid fa-circle-question text-amber-500 text-[10px] opacity-80 group-hover:opacity-100"></i> </span> <strong class="${stats.recPalletQty>0?'text-amber-800':'text-slate-400'}">${stats.recPalletQty.toLocaleString()}개 (${stats.recPallets}PLT)</strong> <span class="text-[9px] ${stats.recPalletQty>0?'text-amber-600':'text-slate-400'} block">부족 ${stats.rawShortageQty.toLocaleString()}개 <span class="underline text-[8px] text-amber-700">공식보기</span></span> </div> </div> <div class="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[11px]"> <span class="text-slate-500 font-semibold"><i class="fa-solid fa-pallet text-emerald-600 mr-1"></i>파렛트·박스 규격:</span> <span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
1PLT=${perPallet}개 · 1Box=${perBox}개 (리드타임 ${stats.leadTime}일)
</span> </div> </div>
`;
}).join('');
}
}
const list=nDeliveryProducts.filter(p=>selectedNDeliveryIds.has(p.id));
const countLabel=document.getElementById('ndelivery-selected-count-label');
if(countLabel)countLabel.textContent=`선택 ${list.length}종`;
if(list.length===0){
tbody.innerHTML=`<tr><td colspan="10" class="py-12 text-center text-slate-400 text-xs">위의 ‘상품 선택’에서 납품할 상품을 추가하세요.</td></tr>`;
if(tfoot)tfoot.innerHTML='';
if(footerSummaryEl)footerSummaryEl.innerHTML=`<span class="text-emerald-200">선택한 상품이 없습니다.</span>`;
document.getElementById('ndelivery-order-summary').innerHTML=`<span>선택 품목 없음</span>`;
return;
}
let totalCurrentStock=0;
let totalWeeklySales=0;
let totalDailySales=0;
let totalRecQty=0;
let totalRecPallets=0;
let totalOrderPallets=0;
let totalOrderBoxes=0;
let totalOrderCbm=0;
let totalOrderWeightKg=0;
let totalConfirmedQty=0;
let totalAfterStock=0;
let totalBasePurchaseAmt=0;
let totalNdPurchaseAmt=0;
tbody.innerHTML=list.map((p,idx)=>{
const stats=getRecommendedOrderStats(p);
const nd=p.nDelivery||{};
const perBox=Math.max(1,Number(nd.unitsPerBox)||1);
const perPallet=Math.max(1,Number(nd.unitsPerPallet)||1);
const boxCbm=calcBoxCbm(nd.boxWidthCm,nd.boxLengthCm,nd.boxHeightCm)||(Number(nd.boxCbm)>10?Number((Number(nd.boxCbm)/1000000).toFixed(4)):Number(nd.boxCbm)||0);
const boxWeightG=Number(nd.boxWeightG)||0;
const catStyle=getCategoryStyle(p.category);
const confirmedQty=(nd.confirmedOrderQty!==null&&nd.confirmedOrderQty!== undefined)?Number(nd.confirmedOrderQty):stats.recPalletQty;
const palletInputVal=(nd.orderPallets!==null&&nd.orderPallets!== undefined)?nd.orderPallets:Number((confirmedQty/perPallet).toFixed(2));
const convertedBoxes=Math.ceil(confirmedQty/perBox);
const itemTotalCbm=Number((convertedBoxes*boxCbm).toFixed(4));
const itemTotalWeightKg=(convertedBoxes*boxWeightG)/1000;
const afterInflowStock=stats.stock+confirmedQty;
const afterInflowDaysLeft=stats.dailySales>0?(afterInflowStock/stats.dailySales):999;
totalCurrentStock+=stats.stock;
totalWeeklySales+=stats.baseWeeklySales;
totalDailySales+=stats.roundedDailySales;
totalRecQty+=stats.recPalletQty;
totalRecPallets+=stats.recPallets;
totalOrderPallets+=Number(palletInputVal)||0;
totalOrderBoxes+=convertedBoxes;
totalOrderCbm+=itemTotalCbm;
totalOrderWeightKg+=itemTotalWeightKg;
totalConfirmedQty+=confirmedQty;
totalAfterStock+=afterInflowStock;
totalBasePurchaseAmt+=(Number(p.purchasePrice)||0)*confirmedQty;
totalNdPurchaseAmt+=(Number(nd.purchasePrice??p.nDeliveryPurchasePrice)||0)*confirmedQty;
let statusBadge='';
if(stats.daysLeft<=alertThresholdDays||(stats.leadTime>0&&stats.daysLeft<=stats.leadTime)||stats.stock===0)statusBadge=`<span class="ui-status-pill font-extrabold bg-rose-100 text-rose-700 whitespace-nowrap">품절위험</span>`;
else if((stats.safetyStock>0&&stats.stock<=stats.safetyStock)||stats.rawShortageQty>0)statusBadge=`<span class="ui-status-pill font-extrabold bg-amber-100 text-amber-800 whitespace-nowrap">발주필요</span>`;
else statusBadge=`<span class="ui-status-pill font-extrabold bg-emerald-100 text-emerald-800 whitespace-nowrap">안전</span>`;
return`
<tr class="hover:bg-slate-50 transition whitespace-nowrap"> <td class="py-3 px-2.5 text-center font-mono text-sm font-bold text-slate-500 whitespace-nowrap">${idx+1}</td> <td class="py-3 px-3.5 whitespace-nowrap"> <div onclick="openNDeliveryProductSpecPopup('${p.id}')" title="클릭하여 품목코드·BOM·매입가·바코드·카톤규격 상세 팝업 보기" class="flex items-center gap-3 cursor-pointer group"> <img ${productSaleAttrs(p)} data-beurer-thumb decoding="async" src="${esc(p.thumbImg)||'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2280%22%20height%3D%2280%22%20viewBox%3D%220%200%2080%2080%22%3E%3Cpath%20fill%3D%22%238594a0%22%20d%3D%22M22%2032l18-10%2018%2010v19L40%2061%2022%2051z%22%2F%3E%3Cpath%20fill%3D%22%23b2c0cb%22%20d%3D%22M22%2032l18-10%2018%2010-18%2010z%22%2F%3E%3Cpath%20fill%3D%22%236b7b8a%22%20d%3D%22M40%2042l18-10v19L40%2061z%22%2F%3E%3Cpath%20fill%3D%22%23e7eef4%22%20d%3D%22M30%2027l4-2%2018%2010v8l-4%202v-8z%22%2F%3E%3C%2Fsvg%3E' }" class="v3-img-self-white w-12 h-12 rounded-xl border border-slate-200 group-hover:border-emerald-400 object-contain bg-white flex-shrink-0 shadow-2xs transition"> <div class="min-w-0"> <div class="flex items-center gap-1.5 whitespace-nowrap"> ${window.renderSigCatBadge(p.category)} <span class="ui-micro-btn text-emerald-700 bg-emerald-50 border border-emerald-200 font-bold opacity-85 group-hover:bg-emerald-600 group-hover:text-white transition"><i class="fa-solid fa-circle-info"></i> 상세규격</span> </div> <div class="font-extrabold text-slate-900 group-hover:text-emerald-700 group-hover:underline text-sm mt-1 transition whitespace-nowrap">${esc(p.name)}</div>
${p.subtitle?`<div class="text-xs text-slate-500 mt-0.5 whitespace-nowrap">${esc(p.subtitle)}</div>` :''}
</div> </div> </td> <td class="py-3 px-2.5 text-center whitespace-nowrap"> <div class="inline-flex flex-col items-center gap-1 whitespace-nowrap">
${statusBadge}
<span class="text-[11px] text-teal-700 font-bold">리드타임 ${stats.leadTime}일</span> </div> </td> <td class="py-3 px-3.5 text-right whitespace-nowrap"> <div class="whitespace-nowrap"> <strong class="text-slate-900 text-sm font-extrabold">${stats.stock.toLocaleString()}개</strong> <span class="text-xs ${stats.daysLeft<=alertThresholdDays?'text-rose-600 font-extrabold':'text-slate-500 font-semibold'} ml-1">(${stats.daysLeft===999?'무제한':stats.daysLeft.toFixed(1)+'일분'})</span> </div> <div class="text-xs text-slate-500 whitespace-nowrap mt-1">주간 <strong class="text-slate-700">${stats.baseWeeklySales.toLocaleString()}개</strong> · <strong class="text-emerald-700">일평균 ${stats.roundedDailySales.toLocaleString()}개</strong></div> </td> <td class="py-3 px-3.5 text-right bg-amber-50/40 border-l border-amber-100 cursor-pointer hover:bg-amber-100/70 transition group whitespace-nowrap"
onclick="openPalletCalcExplainerModal('${p.id}')"
title="클릭하여 파렛트(PLT) 단위 추천수량 및 순수부족분 산출 공식 팝업 확인">
${stats.recPalletQty>0
?`<div class="flex items-center justify-end gap-1.5 whitespace-nowrap"><span class="text-sm font-black text-amber-900">${stats.recPalletQty.toLocaleString()}개 (${stats.recPallets} PLT)</span><i class="fa-solid fa-circle-question text-amber-500 text-xs opacity-80 group-hover:opacity-100"></i></div><div class="text-xs text-amber-800 whitespace-nowrap mt-1">부족 ${stats.rawShortageQty.toLocaleString()}개 · 1PLT=${perPallet}개 <span class="underline font-bold ml-0.5">공식보기</span></div>`
:`<div class="flex items-center justify-end gap-1.5 whitespace-nowrap"><span class="text-sm font-bold text-slate-400">0개 (0 PLT)</span><i class="fa-solid fa-circle-question text-slate-400 text-xs opacity-75 group-hover:opacity-100"></i></div><div class="text-xs text-slate-400 whitespace-nowrap mt-1">발주 불필요 · 1PLT=${perPallet}개</div>`}
</td> <td class="py-3 px-3.5 text-center bg-emerald-50/40 border-l border-emerald-100 whitespace-nowrap"> <div class="inline-flex items-center gap-1.5 whitespace-nowrap"> <input type="number" step="0.5" min="0" value="${palletInputVal}" onchange="onPalletInputChanged('${p.id}', this.value)"
class="w-20 px-2 py-1 text-right font-extrabold text-emerald-900 bg-white border-2 border-emerald-400 rounded-lg focus:outline-none focus:border-emerald-600 text-sm shadow-2xs !min-h-0 !h-7"> <span class="text-xs font-extrabold text-emerald-800">PLT</span> </div> <div class="text-xs text-emerald-700 font-semibold mt-1 whitespace-nowrap">1PLT = ${perPallet}개</div> </td> <td class="py-3 px-3.5 text-center bg-emerald-50/40 whitespace-nowrap"> <div class="ui-status-pill bg-white border border-emerald-200 text-xs font-extrabold text-emerald-900 whitespace-nowrap shadow-2xs"> <i class="fa-solid fa-box-open text-emerald-600 text-xs"></i><span>${convertedBoxes.toLocaleString()}박스</span> </div> <div class="text-xs text-slate-500 font-medium mt-1 whitespace-nowrap">${formatCbmValue(itemTotalCbm)} CBM · ${itemTotalWeightKg.toFixed(1)}kg</div> </td> <td class="py-3 px-3.5 text-right bg-indigo-50/40 border-l border-indigo-100 whitespace-nowrap"> <div class="inline-flex items-center justify-end gap-1.5 whitespace-nowrap"> <input type="number" min="0" value="${confirmedQty}" onchange="onConfirmedQtyChanged('${p.id}', this.value)"
class="w-24 px-2 py-1 text-right font-extrabold text-indigo-900 bg-white border-2 border-indigo-400 rounded-lg focus:outline-none focus:border-indigo-600 text-sm shadow-2xs !min-h-0 !h-7"> <span class="text-xs font-extrabold text-indigo-800">개</span> </div> <div class="text-xs text-indigo-600 font-semibold mt-1 whitespace-nowrap">1Box = ${perBox}개</div> </td> <td class="py-3 px-3.5 text-right bg-teal-50/50 border-l border-teal-100 whitespace-nowrap"> <div class="inline-flex items-center justify-end gap-1.5 whitespace-nowrap"> <strong class="text-sm font-black text-teal-900">${afterInflowStock.toLocaleString()}개</strong> <span class="ui-status-pill bg-white border border-teal-200 font-extrabold ${afterInflowDaysLeft<=alertThresholdDays?'text-rose-600':'text-teal-700'}">
${afterInflowDaysLeft===999?'무제한':afterInflowDaysLeft.toFixed(1)+'일분'}
</span> </div> <div class="text-xs text-slate-500 mt-1 whitespace-nowrap">현재 ${stats.stock.toLocaleString()} + 입고 ${confirmedQty.toLocaleString()}</div> </td> <td class="py-3 px-2.5 text-center border-l border-slate-100 whitespace-nowrap"> <button type="button" onclick="removeProductFromNDeliveryStep2('${p.id}')" class="ui-close-btn text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition" title="STEP 2 발주 목록에서 이 제품 빼기"> <i class="fa-solid fa-xmark text-sm"></i> </button> </td> </tr>
`;
}).join('');
if(tfoot){
tfoot.innerHTML=`
<tr class="bg-slate-100 border-t-2 border-slate-300 text-xs sm:text-sm font-extrabold whitespace-nowrap"> <td colspan="3" class="py-3 px-3.5 text-slate-900"> <i class="fa-solid fa-calculator text-emerald-600 mr-1"></i>STEP 2 담긴 제품 총계 (${list.length}종 합산)
</td> <td class="py-3 px-3.5 text-right text-slate-900"> <div>현재고 총합: <span class="text-emerald-800">${totalCurrentStock.toLocaleString()}개</span></div> <div class="text-[11px] text-slate-500 font-semibold">주간 ${totalWeeklySales.toLocaleString()}개 · 일간 ${totalDailySales.toLocaleString()}개</div> </td> <td class="py-3 px-3.5 text-right bg-amber-100/60 text-amber-950 border-l border-amber-200"> <div>추천 총합: ${totalRecQty.toLocaleString()}개</div> <div class="text-[11px] text-amber-800">(${totalRecPallets.toFixed(1)} PLT)</div> </td> <td class="py-3 px-3.5 text-center bg-emerald-100/70 text-emerald-950 border-l border-emerald-200"> <span class="text-base font-black">${totalOrderPallets.toFixed(2)} PLT</span> </td> <td class="py-3 px-3.5 text-center bg-emerald-100/70 text-emerald-950"> <div>${totalOrderBoxes.toLocaleString()} 박스</div> <div class="text-[11px] text-slate-600">${formatCbmValue(totalOrderCbm)} CBM · ${totalOrderWeightKg.toFixed(1)}kg</div> </td> <td class="py-3 px-3.5 text-right bg-indigo-100/70 text-indigo-950 border-l border-indigo-200"> <span class="text-base font-black">${totalConfirmedQty.toLocaleString()}개</span> </td> <td class="py-3 px-3.5 text-right bg-teal-100/70 text-teal-950 border-l border-teal-200"> <div>입고후 총재고: ${totalAfterStock.toLocaleString()}개</div> </td> <td class="py-3 px-2.5 text-center"></td> </tr>
`;
}
if(footerSummaryEl){
footerSummaryEl.innerHTML=`
<div class="flex flex-wrap items-center gap-2.5"> <span class="ui-status-pill bg-naver-500 text-white font-extrabold"><i class="fa-solid fa-calculator"></i> STEP 2 총계 요약</span> <span>담긴 품목: <strong class="text-amber-300">${list.length}종</strong></span> <span class="text-emerald-700">|</span> <span>확정 입고 총수량: <strong class="text-amber-300 text-sm">${totalConfirmedQty.toLocaleString()}개</strong></span> <span class="text-emerald-700">|</span> <span>총 파렛트 / 박스: <strong class="text-emerald-300">${totalOrderPallets.toFixed(2)} PLT (${totalOrderBoxes.toLocaleString()} Box)</strong></span> <span class="text-emerald-700">|</span> <span>총 부피 / 중량: <strong class="text-sky-300">${formatCbmValue(totalOrderCbm)} CBM / ${totalOrderWeightKg.toFixed(1)} kg</strong></span> </div> <div class="flex flex-wrap items-center gap-2.5 text-[11px] bg-white/10 px-3 py-1 rounded-xl"> <span>일반매입가 총액(VAT별도): <strong>₩${totalBasePurchaseAmt.toLocaleString()}</strong></span> <span class="text-emerald-600">|</span> <span>N배송매입가 총액(VAT별도): <strong class="text-amber-300">₩${totalNdPurchaseAmt.toLocaleString()}</strong></span> </div>
`;
}
const summaryEl=document.getElementById('ndelivery-order-summary');
if(summaryEl){
summaryEl.innerHTML=`
<span>총 확정수량: <strong class="text-indigo-700">${totalConfirmedQty.toLocaleString()}개</strong></span> <span class="text-slate-300">|</span> <span>총 발주 파렛트: <strong class="text-emerald-700">${totalOrderPallets.toFixed(2)} PLT</strong></span> <span class="text-slate-300">|</span> <span>총 박스: <strong class="text-indigo-700">${totalOrderBoxes.toLocaleString()} Box</strong></span> <span class="text-slate-300">|</span> <span>총 부피/중량: <strong class="text-slate-900">${formatCbmValue(totalOrderCbm)} CBM (${totalOrderWeightKg.toFixed(1)} kg)</strong></span>
`;
}
}
