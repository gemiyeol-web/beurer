function openPalletCalcExplainerModal(prodId){
const p=products.find(item=>item.id===prodId);
if(!p)return;
const stats=getRecommendedOrderStats(p);
const nd=p.nDelivery||{};
const perPallet=Math.max(1,Number(nd.unitsPerPallet)||1);
const perBox=Math.max(1,Number(nd.unitsPerBox)||1);
const demandPercent=Math.round((stats.demandMultiplier||1)*100);
const bom=getProductBomCode(p);
const bodyHtml=`
<div class="space-y-4 text-xs">
<div class="bg-gradient-to-r from-amber-50 to-orange-50 p-4 rounded-xl border border-amber-200">
<div class="flex items-center justify-between flex-wrap gap-2">
<div>
<div class="flex items-center gap-1.5 flex-wrap">
<span class="ui-status-pill bg-amber-500 text-white font-extrabold">계산 검증 리포트</span>
<span class="font-bold text-slate-900 text-sm">${esc(p.name)}</span>
${bom?`<span class="ui-status-pill font-mono text-teal-800 font-bold bg-teal-50 border border-teal-200">BOM: ${esc(bom)}</span>` :''}
</div>
<p class="text-[11px] text-amber-900 mt-1">
현재고 <strong>${stats.stock.toLocaleString()}개</strong>와 주간 판매량 <strong>${stats.baseWeeklySales}개</strong>를 바탕으로 파렛트 단위 올림 추천수량(<strong>${stats.recPallets} PLT / ${stats.recPalletQty.toLocaleString()}개</strong>)이 도출된 상세 계산 과정입니다.
</p>
</div>
<div class="text-right bg-white px-3 py-2 rounded-xl border border-amber-300 shadow-sm">
<span class="text-[10px] text-slate-500 block">최종 산출 결과</span>
<strong class="text-base font-black text-amber-900">${stats.recPallets} PLT (${stats.recPalletQty.toLocaleString()}개)</strong>
<span class="text-[10px] text-amber-700 block mt-0.5">환산 ${Math.ceil(stats.recPalletQty/perBox)} 박스</span>
</div>
</div>
</div>
<div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
<h4 class="text-xs font-extrabold text-slate-800 mb-2 flex items-center gap-1.5">
<i class="fa-solid fa-sliders text-indigo-600"></i> 적용된 시뮬레이션 및 규격 파라미터
</h4>
<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
<div class="bg-white p-2 rounded-lg border border-slate-200"><span class="text-slate-500 block">목표 재고 유지 일수</span><strong class="text-slate-900 font-bold">${stats.targetDays}일분</strong></div>
<div class="bg-white p-2 rounded-lg border border-slate-200"><span class="text-slate-500 block">입고 리드타임</span><strong class="text-slate-900 font-bold">${stats.leadTime}일</strong></div>
<div class="bg-white p-2 rounded-lg border border-slate-200"><span class="text-slate-500 block">안전재고 버퍼 일수</span><strong class="text-slate-900 font-bold">+${stats.safetyBufferDays}일분</strong></div>
<div class="bg-white p-2 rounded-lg border border-slate-200"><span class="text-slate-500 block">성수기 판매 변동 계수</span><strong class="text-slate-900 font-bold">${demandPercent}%</strong></div>
<div class="bg-white p-2 rounded-lg border border-slate-200"><span class="text-slate-500 block">파렛트(PLT)당 입수량</span><strong class="text-emerald-800 font-bold">${perPallet}개 / PLT</strong></div>
<div class="bg-white p-2 rounded-lg border border-slate-200"><span class="text-slate-500 block">카톤박스당 입수량</span><strong class="text-slate-900 font-bold">${perBox}개 / Box</strong></div>
<div class="bg-white p-2 rounded-lg border border-slate-200"><span class="text-slate-500 block">현재 보유 재고</span><strong class="text-slate-900 font-bold">${stats.stock.toLocaleString()}개</strong></div>
<div class="bg-white p-2 rounded-lg border border-slate-200"><span class="text-slate-500 block">파렛트 올림 단위</span><strong class="text-slate-900 font-bold">${stats.pltRoundStep} PLT 단위</strong></div>
</div>
</div>
<div class="space-y-3">
<div class="p-3 bg-white rounded-xl border border-slate-200 flex items-start gap-3">
<span class="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-xs flex-shrink-0 mt-0.5">1</span>
<div class="flex-1">
<div class="flex items-center justify-between">
<strong class="text-slate-900 text-xs">일일 소진 판매량 산출</strong>
<span class="text-indigo-700 font-mono font-bold text-xs">${stats.dailySales.toFixed(2)}개 / 일</span>
</div>
<div class="bg-slate-50 p-2 rounded-lg border border-slate-100 font-mono text-[11px] text-slate-700 mt-1">
공식: (주간 판매량 × 성수기 계수) ÷ 7일<br>
계산: (${stats.baseWeeklySales}개 × ${demandPercent}%) ÷ 7 = <strong>${stats.dailySales.toFixed(2)}개</strong> (화면 표시는 정수 반올림 ${stats.roundedDailySales}개)
</div>
</div>
</div>
<div class="p-3 bg-white rounded-xl border border-slate-200 flex items-start gap-3">
<span class="w-6 h-6 rounded-full bg-amber-500 text-white font-bold flex items-center justify-center text-xs flex-shrink-0 mt-0.5">2</span>
<div class="flex-1">
<div class="flex items-center justify-between">
<strong class="text-slate-900 text-xs">안전재고(Safety Stock, 최소 비축 기준) 산출</strong>
<span class="text-amber-800 font-mono font-bold text-xs">${stats.safetyStock}개</span>
</div>
<div class="bg-slate-50 p-2 rounded-lg border border-slate-100 font-mono text-[11px] text-slate-700 mt-1">
공식: 일일 소진량 × (입고 리드타임 + 안전재고 버퍼 일수)<br>
계산: ${stats.dailySales.toFixed(2)}개 × (${stats.leadTime}일 + ${stats.safetyBufferDays}일) = ${stats.dailySales.toFixed(2)} × ${stats.leadTime+stats.safetyBufferDays} = <strong>${stats.safetyStock}개</strong>
</div>
</div>
</div>
<div class="p-3 bg-white rounded-xl border border-slate-200 flex items-start gap-3">
<span class="w-6 h-6 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs flex-shrink-0 mt-0.5">3</span>
<div class="flex-1">
<div class="flex items-center justify-between">
<strong class="text-slate-900 text-xs">목표 총 보유 재고 & 순수 부족분(Net Shortage) 산출</strong>
<span class="text-emerald-800 font-mono font-bold text-xs">부족분: ${stats.rawShortageQty.toLocaleString()}개</span>
</div>
<div class="bg-slate-50 p-2 rounded-lg border border-slate-100 font-mono text-[11px] text-slate-700 mt-1">
목표 총재고: (일일 소진량 × 목표 유지 일수) + 안전재고 = (${stats.dailySales.toFixed(2)} × ${stats.targetDays}일) + ${stats.safetyStock}개 = <strong>${stats.targetTotalStock.toLocaleString()}개</strong><br>
순수 부족분: Max(0, 목표 총재고 - 현재고) = Max(0, ${stats.targetTotalStock} - ${stats.stock}) = <strong class="text-emerald-700">${stats.rawShortageQty.toLocaleString()}개</strong>
${stats.rawShortageQty===0?'<span class="text-slate-500 font-normal ml-1">(현재고가 목표재고 이상이므로 추가 입고 불필요)</span>':''}
</div>
</div>
</div>
<div class="p-3 bg-white rounded-xl border border-amber-300 ring-2 ring-amber-400/20 flex items-start gap-3">
<span class="w-6 h-6 rounded-full bg-amber-600 text-white font-bold flex items-center justify-center text-xs flex-shrink-0 mt-0.5">4</span>
<div class="flex-1">
<div class="flex items-center justify-between">
<strong class="text-amber-950 text-xs">파렛트(PLT) 올림 단위 맞춤 & 최종 추천수량</strong>
<span class="text-amber-900 font-mono font-extrabold text-xs">${stats.recPallets} PLT (${stats.recPalletQty.toLocaleString()}개)</span>
</div>
<div class="bg-amber-50/70 p-2.5 rounded-lg border border-amber-200 font-mono text-[11px] text-slate-800 mt-1 space-y-1">
<div>• 파렛트 필요 비율: 순수 부족분(${stats.rawShortageQty}개) ÷ 1PLT입수(${perPallet}개) = <strong>${(stats.rawShortageQty/perPallet).toFixed(2)} PLT</strong></div>
<div>• 올림 단위(${stats.pltRoundStep} PLT) 적용: Math.ceil(${(stats.rawShortageQty/perPallet).toFixed(2)} ÷ ${stats.pltRoundStep}) × ${stats.pltRoundStep} = <strong class="text-amber-900">${stats.recPallets} PLT</strong></div>
<div>• <strong>최종 파렛트 추천수량</strong>: ${stats.recPallets} PLT × ${perPallet}개 = <strong class="text-amber-950 text-xs">${stats.recPalletQty.toLocaleString()}개</strong> (${Math.ceil(stats.recPalletQty/perBox)} 박스)</div>
</div>
</div>
</div>
</div>
<div class="bg-emerald-50/80 p-3 rounded-xl border border-emerald-200 text-emerald-950 flex items-center justify-between">
<div>
<span class="font-extrabold text-xs block"><i class="fa-solid fa-truck-ramp-box mr-1 text-emerald-700"></i>입고 완료 후 예상 운영 일수</span>
<span class="text-[11px] text-emerald-800">현재고(${stats.stock}개) + 추천수량(${stats.recPalletQty}개) = 입고 후 총 <strong>${(stats.stock+stats.recPalletQty).toLocaleString()}개</strong></span>
</div>
<div class="text-right font-extrabold text-xs text-emerald-900 bg-white px-3 py-1.5 rounded-lg border border-emerald-300">
${stats.dailySales>0?`약 ${((stats.stock+stats.recPalletQty)/stats.dailySales).toFixed(1)}일분 확보`:'판매량 없음 (산출 불가)'}
</div>
</div>
</div>
`;
openModal('<i class="fa-solid fa-calculator text-amber-500 mr-1.5"></i> 파렛트(PLT) 단위 추천수량 & 순수부족분 산출 공식 안내',bodyHtml);
}
function filterSalesBySpecificDate(dateStr,jumpDirectlyToRecords=false){
if(!dateStr)return;
if(jumpDirectlyToRecords){
if(dateStr.length===10){
salesFilters.startDate=dateStr;
salesFilters.endDate=dateStr;
}else if(dateStr.length===7){
const[y,m]=dateStr.split('-');
const lastDay=new Date(Number(y),Number(m),0).getDate();
salesFilters.startDate=`${dateStr}-01`;
salesFilters.endDate=`${dateStr}-${String(lastDay).padStart(2,'0')}`;
}
salesFilters.status='ALL';
const sEl=document.getElementById('sales-filter-start-date');
const eEl=document.getElementById('sales-filter-end-date');
const statusEl=document.getElementById('sales-filter-status');
if(sEl)sEl.value=salesFilters.startDate;
if(eEl)eEl.value=salesFilters.endDate;
if(statusEl)statusEl.value='ALL';
salesCurrentPage=1;
closeModal();
switchSalesView('records');
renderSalesTab();
showToast(`[${dateStr}] 판매 제품 상세 주문 내역으로 필터링되었습니다! (전체 기간 복원은 [필터 초기화] 클릭)`);
return;
}
const baseRecords=getBaseFilteredSalesRecords().filter(r=>{
const vd=getSalesViewDate(r);
if(dateStr.length===10)return vd===dateStr;
return String(vd||'').slice(0,7)===dateStr;
});
if(baseRecords.length===0){
showToast(`[${dateStr}] 일자에 해당하는 판매 내역이 없습니다.`,'warning');
return;
}
const prodSummaryMap={};
let totalValidOrders=0;
let totalShippedQty=0;
let totalSalesAmt=0;
let totalCancelOrders=0;
let totalCancelAmt=0;
baseRecords.forEach(r=>{
const resolved=resolveSalesRecordProductInfo(r);
const key=getSalesProductGroupKey(r,resolved);
if(!prodSummaryMap[key]){
prodSummaryMap[key]={
displayName:resolved.displayName,
itemCode:resolved.itemCode,
bom:r.bom||'-',
isBomMatched:resolved.isProductMatched,
isProductMatched:resolved.isProductMatched,
validOrders:0,
shippedQty:0,
salesAmt:0,
cancelOrders:0,
cancelAmt:0
};
}
if(isCancelledSalesRecord(r)){
if(isPrimarySalesRecord(r))prodSummaryMap[key].cancelOrders+=1;
prodSummaryMap[key].cancelAmt+=getSalesAmount(r);
if(isPrimarySalesRecord(r))totalCancelOrders+=1;
totalCancelAmt+=getSalesAmount(r);
}else{
if(isPrimarySalesRecord(r))prodSummaryMap[key].validOrders+=1;
prodSummaryMap[key].shippedQty+=(Number(r.shippedQty)||0);
prodSummaryMap[key].salesAmt+=getSalesAmount(r);
if(isPrimarySalesRecord(r))totalValidOrders+=1;
totalShippedQty+=(Number(r.shippedQty)||0);
totalSalesAmt+=getSalesAmount(r);
}
});
const sortedProds=Object.values(prodSummaryMap).sort((a,b)=>b.salesAmt-a.salesAmt||b.shippedQty-a.shippedQty);
const prodRowsHtml=sortedProds.map((it,idx)=>{
const share=totalSalesAmt>0?((it.salesAmt/totalSalesAmt)*100).toFixed(1):'0.0';
return`
<tr class="hover:bg-slate-50 border-b border-slate-100 text-xs">
<td class="py-2.5 px-3 text-center font-bold text-slate-500">${idx+1}</td>
<td class="py-2.5 px-3">
<div class="flex items-center gap-1.5 flex-wrap">
<strong class="text-slate-900">${esc(it.displayName)}</strong>
${it.isBomMatched?`<span class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">등록상품 매칭</span>`:''}
</div>
<div class="text-[10px] font-mono text-slate-500">${esc(it.itemCode)} ${it.bom!=='-'?`· BOM: ${esc(it.bom)}` :''}</div>
</td>
<td class="py-2.5 px-3 text-right font-semibold text-slate-700">${it.validOrders.toLocaleString()}건</td>
<td class="py-2.5 px-3 text-right font-extrabold text-emerald-700">${it.shippedQty.toLocaleString()}개</td>
<td class="py-2.5 px-3 text-right font-extrabold text-indigo-950 bg-indigo-50/30">
₩${Math.round(it.salesAmt).toLocaleString()}
<span class="block text-[10px] font-normal text-slate-400">${share}%</span>
</td>

</tr>
`;
}).join('');
const detailRowsHtml=baseRecords.slice(0,50).map((r,i)=>{
const isCancelled=isCancelledSalesRecord(r);
const resolved=resolveSalesRecordProductInfo(r);
return`
<tr class="hover:bg-slate-50 border-b border-slate-100 text-[11px] ${isCancelled?'bg-rose-50/50 text-rose-900':''}">
<td class="py-2 px-2.5 text-center font-mono text-slate-400">${i+1}</td>
<td class="py-2 px-2.5 font-mono text-slate-600">${esc(r.time||r.date)}</td>
<td class="py-2 px-2.5 font-mono text-slate-500">${esc(r.orderNo)}</td>
<td class="py-2 px-3 font-bold ${isCancelled?'line-through text-rose-700':'text-slate-900'}">${esc(resolved.displayName)}</td>
<td class="py-2 px-2 text-center font-bold">${r.orderQty} / ${r.shippedQty}개</td>
<td class="py-2 px-2.5 text-right font-extrabold ${isCancelled?'line-through text-rose-600':'text-indigo-900'}">₩${getSalesAmount(r).toLocaleString()}${r.salesAmountDuplicate?' <span class="text-[9px] text-slate-400">(중복 제외)</span>':''}</td>
<td class="py-2 px-2.5 text-center">
<span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold ${isCancelled?'bg-rose-600 text-white':'bg-emerald-100 text-emerald-800'}">${esc(r.status)}</span>
</td>
</tr>
`;
}).join('');
const bodyHtml=`
<div class="space-y-4 text-xs">
<div class="bg-gradient-to-r from-indigo-50 to-violet-50 p-4 rounded-xl border border-indigo-200 flex flex-wrap items-center justify-between gap-3">
<div>
<span class="px-2 py-0.5 rounded-full bg-indigo-600 text-white font-extrabold text-[10px]">일자별 판매 제품 분석</span>
<h4 class="text-base font-black text-slate-900 mt-1">${esc(dateStr)} 판매 제품 내역 (${sortedProds.length}종 품목)</h4>
</div>
<div class="flex items-center gap-3 bg-white px-3.5 py-2 rounded-xl border border-indigo-200 shadow-sm">
<div>
<span class="text-[10px] text-slate-400 block">정상 출고수량</span>
<strong class="text-sm font-black text-emerald-700">${totalShippedQty.toLocaleString()}개 (${totalValidOrders}건)</strong>
</div>
<div class="border-l border-slate-200 pl-3">
<span class="text-[10px] text-slate-400 block">순매출액 (VAT포함)</span>
<strong class="text-sm font-black text-indigo-950">₩${Math.round(totalSalesAmt).toLocaleString()}</strong>
</div>

</div>
</div>
<div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
<div class="px-3.5 py-2 bg-slate-100 border-b border-slate-200 font-extrabold text-slate-800 flex items-center justify-between">
<span><i class="fa-solid fa-boxes-stacked text-indigo-600 mr-1.5"></i>해당 일자 제품별 판매 수량 및 매출 집계 (${sortedProds.length}종)</span>
<span class="text-[10px] text-slate-500 font-normal">매출액 높은 순</span>
</div>
<div class="max-h-56 overflow-y-auto">
<table class="w-full text-left border-collapse">
<thead class="bg-slate-50 sticky top-0 border-b border-slate-200 text-[10px] font-bold text-slate-600 uppercase">
<tr>
<th class="py-2 px-3 text-center w-10">순위</th>
<th class="py-2 px-3">상품명 (품목코드 / BOM)</th>
<th class="py-2 px-3 text-right">정상주문</th>
<th class="py-2 px-3 text-right">출고수량</th>
<th class="py-2 px-3 text-right">순매출액(비중)</th>

</tr>
</thead>
<tbody>${prodRowsHtml}</tbody>
</table>
</div>
</div>
<div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
<div class="px-3.5 py-2 bg-slate-100 border-b border-slate-200 font-extrabold text-slate-800 flex items-center justify-between">
<span><i class="fa-solid fa-receipt text-sky-600 mr-1.5"></i>해당 일자 주문 건별 상세 내역 (${baseRecords.length}건)</span>
${baseRecords.length>50?`<span class="text-[10px] text-slate-500">상위 50건 미리보기 (전체는 상세 탭 이동)</span>`:''}
</div>
<div class="max-h-48 overflow-y-auto">
<table class="w-full text-left border-collapse">
<thead class="bg-slate-50 sticky top-0 border-b border-slate-200 text-[10px] font-bold text-slate-600">
<tr>
<th class="py-1.5 px-2.5 text-center w-8">No</th>
<th class="py-1.5 px-2.5">시간</th>
<th class="py-1.5 px-2.5">주문번호</th>
<th class="py-1.5 px-3">판매 상품명</th>
<th class="py-1.5 px-2 text-center">주문/출고</th>
<th class="py-1.5 px-2.5 text-right">결제금액</th>
<th class="py-1.5 px-2.5 text-center">상태</th>
</tr>
</thead>
<tbody>${detailRowsHtml}</tbody>
</table>
</div>
</div>
</div>
`;
const footerHtml=`
<button type="button" onclick="closeModal()" class="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">닫기 (추이 표 유지)</button>
<button type="button" onclick="filterSalesBySpecificDate('${escJs(dateStr)}', true)" class="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold shadow-2xs">
<i class="fa-solid fa-list-ul"></i> 상세 주문 내역 탭에서 이 일자만 필터링 보기
</button>
`;
openModal(`<i class="fa-solid fa-calendar-day text-indigo-600 mr-1.5"></i> [${esc(dateStr)}] 판매 제품 집계 및 주문 상세 내역`,bodyHtml,footerHtml);
}
