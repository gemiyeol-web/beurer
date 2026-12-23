function openProductInManager(prodId){
const targetId=prodId||activeViewerProductId;
switchTab('manager');
window.scrollTo({top:0,behavior:'smooth'});
if(targetId){
if(targetId===activeManagerProductId){
const p=products.find(item=>item.id===targetId);
if(p)showToast(`'${p.name}' 편집 화면(상품 정보 관리 탭)으로 이동했습니다.`,'info');
return;
}
const wasDirty=isManagerDirty;
requestSwitchManagerProduct(targetId);
if(!wasDirty){
const p=products.find(item=>item.id===targetId);
if(p)showToast(`'${p.name}' 편집 화면(상품 정보 관리 탭)으로 이동했습니다.`,'info');
}
}
}
function getRecommendedOrderStats(p){
const targetEl=document.getElementById('sim-target-days');
const safetyEl=document.getElementById('sim-safety-days');
const demandEl=document.getElementById('sim-demand-factor');
const roundEl=document.getElementById('plt-round-unit');
const targetDays=targetEl&&targetEl.value!==''?Number(targetEl.value):21;
const safetyBufferDays=safetyEl&&safetyEl.value!==''?Number(safetyEl.value):0;
const demandMultiplier=(demandEl&&demandEl.value!==''?Number(demandEl.value):100)/100;
const pltRoundStep=roundEl&&roundEl.value!==''?Number(roundEl.value):1;
const isNDeliveryEnabled=Boolean(p.nDelivery&&p.nDelivery.enabled);
const stock=Number(p.currentStock)||0;
const baseWeeklySales=Number(p.weeklySales)||0;
const dailySales=(baseWeeklySales*demandMultiplier)/7;
const roundedDailySales=Math.round(baseWeeklySales/7);
const rawLt=p.nDelivery?.leadTimeDays;
const leadTime=(rawLt!== undefined &&rawLt!==null&&rawLt!=='')?Math.max(0,Number(rawLt)):0;
const daysLeft=dailySales>0?(stock/dailySales):999;
const safetyStock=Math.ceil(dailySales*(leadTime+safetyBufferDays));
const targetTotalStock=Math.ceil((dailySales*targetDays)+safetyStock);
const rawShortageQty=!isNDeliveryEnabled?0:Math.max(0,targetTotalStock-stock);
const perPallet=Math.max(1,Number(p.nDelivery?.unitsPerPallet)||1);
let recPallets=0;
let recPalletQty=0;
if(rawShortageQty>0){
recPallets=Math.ceil((rawShortageQty/perPallet)/pltRoundStep)*pltRoundStep;
recPalletQty=Math.round(recPallets*perPallet);
}
return{stock,baseWeeklySales,dailySales,roundedDailySales,leadTime,daysLeft,safetyStock,targetTotalStock,targetDays,safetyBufferDays,demandMultiplier,pltRoundStep,rawShortageQty,recPallets,recPalletQty};
}
function updateKpiBar(){
const totalProds=products.length;
const nDeliveryProds=products.filter(p=>p.nDelivery&&p.nDelivery.enabled);
const nDeliveryCount=nDeliveryProds.length;
const totalStockQty=nDeliveryProds.reduce((acc,p)=>acc+(Number(p.currentStock)||0),0);
const totalWeeklySales=nDeliveryProds.reduce((acc,p)=>acc+(Number(p.weeklySales)||0),0);
let alertCount=0;
nDeliveryProds.forEach(p=>{
const st=getRecommendedOrderStats(p);
if((st.safetyStock>0&&st.stock<=st.safetyStock)||st.daysLeft<=alertThresholdDays||st.rawShortageQty>0)alertCount++;
});
document.getElementById('kpi-total-products').textContent=`${totalProds}종`;
document.getElementById('kpi-ndelivery-count').textContent=`${nDeliveryCount}종`;
document.getElementById('kpi-total-stock-qty').textContent=`${totalStockQty.toLocaleString()}개 (주간 ${totalWeeklySales.toLocaleString()}개)`;
const railAlert=document.getElementById('z-rw-alert-val');if(railAlert)railAlert.textContent=alertCount+'건';
document.getElementById('kpi-alert-count').textContent=`${alertCount}건`;
const salesTotalEl=document.getElementById('kpi-sales-total-amt');
const salesExVatEl=document.getElementById('kpi-sales-ex-vat-amt');
if(salesTotalEl&&typeof salesRecords!=='undefined'){
const totalSalesVatInc=(salesRecords||[]).filter(r=>!isCancelledSalesRecord(r)).reduce((acc,r)=>acc+getSalesAmount(r),0);
const totalSalesExVat=Math.round(totalSalesVatInc/1.1);
salesTotalEl.textContent=`₩${Math.round(totalSalesVatInc).toLocaleString()}`;
if(salesExVatEl){
salesExVatEl.textContent=`VAT미포함: ₩${totalSalesExVat.toLocaleString()}`;
}
}
}
function openResetCenterModal(){
const bodyHtml=`
<div class="space-y-4">
<p class="text-xs text-slate-600">초기화할 자료 항목을 선택하면 <strong>안전 확인 창(2중 확인)</strong>을 거쳐 개별 초기화하거나, 시스템 전체를 초기 상태로 되돌릴 수 있습니다.</p>
<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
<div class="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between gap-2">
<div>
<h4 class="font-extrabold text-slate-900 flex items-center gap-1.5"><i class="fa-solid fa-cube text-indigo-600"></i> 1. 상품 정보 및 단가 초기화</h4>
<p class="text-[11px] text-slate-500 mt-1">등록된 상품 목록(${products.length}종), 매입가, 이커머스 Price, 거래처 공급가 데이터를 모두 비우고 초기화합니다.</p>
</div>
<button onclick="confirmResetAction('productsOnly')" class="w-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 font-bold transition"><i class="fa-solid fa-rotate-left"></i> 상품/단가 자료 초기화</button>
</div>
<div class="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between gap-2">
<div>
<h4 class="font-extrabold text-slate-900 flex items-center gap-1.5"><i class="fa-solid fa-pallet text-naver-600"></i> 2. N배송 납품 수량·시뮬레이션 초기화</h4>
<p class="text-[11px] text-slate-500 mt-1">목표 재고 유지일수(21일), 리드타임(0일), 안전재고(0일), 확정 입고 수량 및 선택 품목(${selectedNDeliveryIds.size}종)을 초기화합니다.</p>
</div>
<button onclick="confirmResetAction('ndeliverySim')" class="w-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 font-bold transition"><i class="fa-solid fa-rotate-left"></i> N배송 납품 설정 초기화</button>
</div>
<div class="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between gap-2">
<div>
<h4 class="font-extrabold text-slate-900 flex items-center gap-1.5"><i class="fa-solid fa-boxes-stacked text-teal-600"></i> 3. N배송 현재고·주간판매량 초기화</h4>
<p class="text-[11px] text-slate-500 mt-1">전 품목의 N배송 현재고 수량 및 주간 평균 판매량 수치를 0으로 초기화하고 재고 비교 이력을 지웁니다.</p>
</div>
<button onclick="confirmResetAction('stockValues')" class="w-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 font-bold transition"><i class="fa-solid fa-rotate-left"></i> N배송 재고 수치 초기화</button>
</div>
<div class="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between gap-2">
<div>
<h4 class="font-extrabold text-slate-900 flex items-center gap-1.5"><i class="fa-solid fa-chart-line text-violet-600"></i> 4. 보이러 매출 분석 주문자료 초기화</h4>
<p class="text-[11px] text-slate-500 mt-1">누적 업로드된 매출 주문 데이터(현재 ${(salesRecords||[]).length.toLocaleString()}건)를 모두 삭제하고 비웁니다.</p>
</div>
<button onclick="confirmResetAction('salesData')" class="w-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 font-bold transition"><i class="fa-solid fa-trash-can"></i> 매출 주문자료 전체 비우기</button>
</div>
<div class="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between gap-2">
<div>
<h4 class="font-extrabold text-slate-900 flex items-center gap-1.5"><i class="fa-solid fa-file-invoice text-purple-600"></i> 5. 거래처 발주서 작성 내역 초기화</h4>
<p class="text-[11px] text-slate-500 mt-1">공급/매입 발주서 탭에서 선택된 납품 제품, 수량, 임의 매입가 설정을 모두 비웁니다.</p>
</div>
<button onclick="confirmResetAction('allPoBoth')" class="w-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 font-bold transition"><i class="fa-solid fa-rotate-left"></i> 공급/매입 발주 내역 초기화</button>
</div>
<div class="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between gap-2">
<div>
<h4 class="font-extrabold text-slate-900 flex items-center gap-1.5"><i class="fa-solid fa-clock-rotate-left text-amber-600"></i> 6. 발주 히스토리 및 스펙 양식 초기화</h4>
<p class="text-[11px] text-slate-500 mt-1">최근 발주 이력 기록(${orderHistory.length}건) 및 제품군별 스펙 양식(템플릿)을 초기 기본 상태로 복원합니다.</p>
</div>
<button onclick="confirmResetAction('historyAndTemplates')" class="w-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 font-bold transition"><i class="fa-solid fa-rotate-left"></i> 이력·양식 초기화</button>
</div>
</div>
<div class="pt-3 border-t border-slate-200 flex items-center justify-between bg-rose-50/70 p-3.5 rounded-xl border border-rose-200 gap-2">
<div>
<strong class="text-xs font-extrabold text-rose-900 block"><i class="fa-solid fa-triangle-exclamation mr-1"></i>전체 시스템 통합 초기화 (Factory Reset)</strong>
<span class="text-[11px] text-rose-700">모든 탭의 자료를 완전히 비우고 V4.30 초기 빈 상태로 한 번에 초기화합니다.</span>
</div>
<button onclick="confirmResetAction('factoryReset')" class="bg-rose-600 hover:bg-rose-700 text-white font-extrabold shadow-2xs whitespace-nowrap"><i class="fa-solid fa-triangle-exclamation"></i> 전체 통합 초기화 실행</button>
</div>
</div>
`;
openModal('<i class="fa-solid fa-rotate-left text-rose-600 mr-1.5"></i> 각 자료별 선택 초기화 & 전체 초기화 센터',bodyHtml);
}
function confirmResetAction(actionType,extraParam=''){
if(actionType==='compare'){
clearCompareSelection();
showToast('비교함 선택 목록이 즉시 초기화되었습니다.','info');
return;
}
if(actionType==='ndeliverySim'){
resetNDeliverySimulation();
return;
}
if(actionType==='ndeliveryStep1Selection'){
selectAllNDeliveryItems(false);
return;
}
if(actionType==='supplyPoAll'){
resetVendorPoAll();
return;
}
if(actionType==='supplyPoSelectedOnly'){
clearSelectedPoProductsOnly();
return;
}
if(actionType==='buyPoAll'){
resetBuyPoAll();
return;
}
if(actionType==='allPoBoth'){
resetVendorPoAll();
resetBuyPoAll();
closeModal();
return;
}
const configMap={
stockValues:{
title:'N배송 현재고 및 주간판매량 수치 초기화 확인',
desc:`등록된 모든 상품(<strong>${products.length}종</strong>)의 <strong>N배송 현재고 수량과 주간 평균 판매량 수치를 모두 0으로 초기화</strong>하시겠습니까?`,
keepNote:'재고 업로드 비교 이력도 삭제됩니다. 상품 기본 정보와 단가, 거래처 정보는 유지됩니다.',
btnText:'네, 재고·판매량 수치를 0으로 초기화합니다',
onConfirm:`resetStockValuesToDefault(); closeModal();`
},
salesData:{
title:'N배송 누적 매출 주문자료 전체 초기화 확인',
desc:`누적 업로드된 모든 N배송 주문 상세 데이터(총 <strong>${(salesRecords||[]).length.toLocaleString()}건</strong>)를 완전히 삭제하시겠습니까?`,
keepNote:'이 작업은 되돌릴 수 없으며, 초기화 후에는 주문 엑셀 파일을 다시 업로드해야 합니다.',
btnText:'네, 매출 분석 자료를 모두 삭제합니다',
onConfirm:`clearSalesData(); closeModal();`
},
productsOnly:{
title:'상품 정보 및 단가 마스터 전체 초기화 확인',
desc:`현재 시스템에 등록된 모든 상품(<strong>${products.length}종</strong>), 3대 매입가, 이커머스 Price, 거래처별 공급가 데이터를 모두 삭제하고 초기 빈 상태로 되돌리시겠습니까?`,
keepNote:'초기화 전 상단 [백업] 버튼을 눌러 JSON 파일을 다운로드해 두시는 것을 권장합니다.',
btnText:'네, 상품/단가 자료를 초기화합니다',
onConfirm:`resetProductsOnly(); closeModal();`
},
historyAndTemplates:{
title:'발주 히스토리 및 스펙 양식 초기화 확인',
desc:`최근 발주 이력 기록(<strong>${orderHistory.length}건</strong>)을 모두 삭제하고, 제품군별 스펙 양식(템플릿)을 초기 기본 상태로 복원하시겠습니까?`,
keepNote:'등록된 상품 정보 및 현재 작성 중인 발주서 품목은 유지됩니다.',
btnText:'네, 이력 및 양식을 초기화합니다',
onConfirm:`resetHistoryAndTemplates(); closeModal();`
},
orderHistoryOnly:{
title:'최근 발주 히스토리 전체 삭제 확인',
desc:`저장된 최근 발주 이력(총 <strong>${orderHistory.length}건</strong>)을 모두 삭제하시겠습니까?`,
keepNote:'삭제된 발주 이력은 다시 불러올 수 없습니다.',
btnText:'네, 발주 히스토리를 모두 삭제합니다',
onConfirm:`clearAllOrderHistory();`
},
unmatchedStash:{
title:'미매칭 품목코드 보관함 비우기 확인',
desc:`임시 보관함에 저장된 미매칭 품목코드(총 <strong>${unmatchedSkuStash.length}건</strong>)를 모두 삭제하시겠습니까?`,
keepNote:'이미 마스터에 등록된 상품에는 영향을 주지 않습니다.',
btnText:'네, 보관함을 모두 비웁니다',
onConfirm:`unmatchedSkuStash=[]; saveToStorage(); openUnmatchedStashModal(); updatePoBadge(); showToast('미매칭 보관함이 모두 비워졌습니다.', 'info');`
},
priceHistoryProduct:{
title:'해당 상품의 공급가 변동 내역 전체 삭제 확인',
desc:`선택한 상품의 거래처 공급가 변동 기록을 모두 삭제하시겠습니까?`,
keepNote:'현재 설정된 거래처별 공급가 단가 자체는 삭제되지 않고 유지됩니다.',
btnText:'네, 변동 내역을 모두 비웁니다',
onConfirm:`clearAllPriceHistoryForProduct('${escJs(extraParam)}');`
},
factoryReset:{
title:'⚠️ 전체 시스템 통합 초기화 (Factory Reset) 최종 확인',
desc:`등록된 모든 상품(<strong>${products.length}종</strong>), N배송 재고/납품 설정, 누적 매출 데이터(<strong>${(salesRecords||[]).length.toLocaleString()}건</strong>), 거래처 및 발주 내역을 <strong>모두 완전히 삭제하고 V4.30 초기 상태로 되돌리시겠습니까?</strong>`,
keepNote:'이 작업은 되돌릴 수 없습니다! 반드시 필요 시 상단 [백업] 버튼으로 JSON 백업 파일을 먼저 저장해 주세요.',
btnText:'네, 시스템 전체를 완전히 초기화합니다',
onConfirm:`executeResetData();`
}
};
const cfg=configMap[actionType];
if(!cfg)return;
const bodyHtml=`
<div class="space-y-4 text-xs sm:text-sm">
<div class="p-4 rounded-2xl bg-rose-50 border-2 border-rose-200 flex items-start gap-3.5">
<div class="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center text-lg flex-shrink-0 shadow-sm">
<i class="fa-solid fa-triangle-exclamation"></i>
</div>
<div class="space-y-1.5 text-slate-800">
<p class="font-bold text-sm text-rose-950 leading-relaxed">${cfg.desc}</p>
<p class="text-xs text-rose-700 bg-white/80 px-3 py-2 rounded-xl border border-rose-200/80"><i class="fa-solid fa-circle-info mr-1"></i>${cfg.keepNote}</p>
</div>
</div>
</div>
`;
const footerHtml=`
<button type="button" onclick="closeModal()" class="bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold transition">
취소 (데이터 유지)
</button>
<button type="button" onclick="${cfg.onConfirm}" class="bg-rose-600 hover:bg-rose-700 text-white font-extrabold shadow-2xs transition">
<i class="fa-solid fa-rotate-left"></i> ${cfg.btnText}
</button>
`;
openModal(`<i class="fa-solid fa-shield-halved text-rose-600 mr-1.5"></i> ${cfg.title}`,bodyHtml,footerHtml);
}
