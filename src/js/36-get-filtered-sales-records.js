function getFilteredSalesRecords(precomputedBase=null){
const base=precomputedBase||getBaseFilteredSalesRecords();
if(salesFilters.status==='VALID')return base.filter(r=>!isCancelledSalesRecord(r));
if(salesFilters.status==='CANCELLED')return base.filter(r=>isCancelledSalesRecord(r));
return base;
}
let _salesFilterCacheKey='';
let _cachedSalesYears=new Set();
let _cachedSalesProductsMap=new Map();
let _cachedSalesDeliveryTypes=new Set();
function populateSalesFilterControls(){
const yearSel=document.getElementById('sales-filter-year');
const monthSel=document.getElementById('sales-filter-month');
const prodSel=document.getElementById('sales-filter-product');
const delSel=document.getElementById('sales-filter-delivery');
const shippingSel=document.getElementById('sales-filter-shipping');
const statusSel=document.getElementById('sales-filter-status');
const sDateInput=document.getElementById('sales-filter-start-date');
const eDateInput=document.getElementById('sales-filter-end-date');
const basisEl=document.getElementById('sales-date-basis');
if(basisEl)basisEl.value=salesDateBasis;
if(sDateInput)sDateInput.value=salesFilters.startDate||'';
if(eDateInput)eDateInput.value=salesFilters.endDate||'';
if(statusSel)statusSel.value=salesFilters.status||'ALL';
const recs=salesRecords||[];
const cacheKey=`${recs.length}_${_salesDataVersion}_${_prodIndexVersion}_${salesDateBasis}`;
if(cacheKey!==_salesFilterCacheKey){
_salesFilterCacheKey=cacheKey;
const years=new Set();
const months=new Set();
const productsMap=new Map();
const deliveryTypes=new Set();
for(let i=0;i<recs.length;i++){
const r=recs[i];
const viewDate=getSalesViewDate(r);
if(viewDate){
const parts=viewDate.split('-');
if(parts[0])years.add(parts[0]);
if(parts[1])months.add(parts[1]);
}
if(r.deliveryType)deliveryTypes.add(r.deliveryType);
const resolved=resolveSalesRecordProductInfo(r);
const key=resolved.displayName||r.bom||r.itemCode||r.itemName;
if(key&&!productsMap.has(key)){
productsMap.set(key,resolved.displayName);
}
}
_cachedSalesYears=years;
_cachedSalesProductsMap=productsMap;
_cachedSalesDeliveryTypes=deliveryTypes;
if(yearSel){
yearSel.innerHTML='<option value="ALL">전체 연도</option>'+Array.from(years).sort().map(y=>`<option value="${y}">${y}년</option>`).join('');
}
if(monthSel){
monthSel.innerHTML='<option value="ALL">전체 월</option>'+Array.from(months).sort().map(m=>`<option value="${parseInt(m,10)}">${parseInt(m,10)}월</option>`).join('');
}
if(prodSel){
let html='<option value="ALL">전체 품목</option>';
const sortedEntries=Array.from(productsMap.entries()).sort((a,b)=>String(a[1]||'').localeCompare(String(b[1]||''),'ko',{numeric:true}));
sortedEntries.forEach(([val,label])=>{
html+=`<option value="${esc(val)}">${esc(label)}</option>`;
});
prodSel.innerHTML=html;
}
if(delSel){
delSel.innerHTML='<option value="ALL">전체 배송유형</option>'+Array.from(deliveryTypes).sort().map(dt=>`<option value="${esc(dt)}">${esc(dt)}</option>`).join('');
}
}
if(yearSel)yearSel.value=_cachedSalesYears.has(salesFilters.year)?salesFilters.year:'ALL';
if(monthSel)monthSel.value=(salesFilters.month!=='ALL')?salesFilters.month:'ALL';
if(prodSel)prodSel.value=_cachedSalesProductsMap.has(salesFilters.product)?salesFilters.product:'ALL';
if(delSel)delSel.value=_cachedSalesDeliveryTypes.has(salesFilters.deliveryType)?salesFilters.deliveryType:'ALL';
if(shippingSel)shippingSel.value=salesFilters.shippingType||'ALL';
}
function renderSalesTab(){
populateSalesFilterControls();
renderSalesActiveProductChip();
const baseFiltered=getBaseFilteredSalesRecords();
const statusFiltered=getFilteredSalesRecords(baseFiltered);
renderSalesKpiCards(baseFiltered);
if(salesCurrentView==='trend'){
renderSalesTrendTable(baseFiltered,statusFiltered);
}else if(salesCurrentView==='product'){
renderSalesProductPivot(baseFiltered);
}else if(salesCurrentView==='records'){
renderSalesDetailTable(statusFiltered);
}
const badgeEl=document.getElementById('sales-records-count-badge');
if(badgeEl)badgeEl.textContent=`${statusFiltered.length}건`;
}
function renderSalesKpiCards(baseFiltered){
const normalRecords=baseFiltered.filter(r=>!isCancelledSalesRecord(r));
const cancelledRecords=baseFiltered.filter(r=>isCancelledSalesRecord(r));
const totalSalesVatInc=normalRecords.reduce((acc,r)=>acc+getSalesAmount(r),0);
const totalSalesExVat=Math.round(totalSalesVatInc/1.1);
const totalShippedQty=normalRecords.reduce((acc,r)=>acc+(Number(r.shippedQty)||0),0);
const totalOrderQty=normalRecords.reduce((acc,r)=>acc+(Number(r.orderQty)||0),0);
const validOrderCount=normalRecords.filter(isPrimarySalesRecord).length;
const avgOrderValue=validOrderCount>0?Math.round(totalSalesVatInc/validOrderCount):0;
const cancelledSalesVatInc=cancelledRecords.reduce((acc,r)=>acc+getSalesAmount(r),0);
const cancelledOrderCount=cancelledRecords.filter(isPrimarySalesRecord).length;
const amtEl=document.getElementById('sales-kpi-total-amt');
const exVatEl=document.getElementById('sales-kpi-total-amt-exvat');
const qtyEl=document.getElementById('sales-kpi-total-qty');
const ordersEl=document.getElementById('sales-kpi-total-orders');
const avgEl=document.getElementById('sales-kpi-avg-order-val');
const cancelAmtEl=document.getElementById('sales-kpi-cancelled-amt');
const cancelOrdEl=document.getElementById('sales-kpi-cancelled-orders');
if(amtEl)amtEl.textContent=`₩${Math.round(totalSalesVatInc).toLocaleString()}`;
if(exVatEl)exVatEl.textContent=`VAT미포함: ₩${totalSalesExVat.toLocaleString()}`;
if(qtyEl)qtyEl.textContent=`${totalShippedQty.toLocaleString()}개`;
document.getElementById('sales-kpi-order-qty-sub').textContent=`총 주문수량: ${totalOrderQty.toLocaleString()}개`;
if(ordersEl)ordersEl.textContent=`${validOrderCount.toLocaleString()}건`;
document.getElementById('sales-kpi-total-rows-sub').textContent=`전체 주문라인: ${baseFiltered.length.toLocaleString()}건`;
if(avgEl)avgEl.textContent=`₩${avgOrderValue.toLocaleString()}`;
if(cancelAmtEl)cancelAmtEl.textContent=`₩${Math.round(cancelledSalesVatInc).toLocaleString()}`;
if(cancelOrdEl)cancelOrdEl.textContent=`${cancelledOrderCount}건 취소됨`;
}
function renderSalesTrendTable(baseFiltered){
const tbody=document.getElementById('sales-trend-table-body');
const tfoot=document.getElementById('sales-trend-table-foot');
if(!tbody)return;
const isDaily=salesTrendGrouping==='daily';
document.getElementById('sales-trend-table-title').textContent=isDaily
?'일별 보이러 매출 추이 (VAT 포함 / 미포함 병기)'
:'월별 보이러 매출 추이 (VAT 포함 / 미포함 병기)';
const groups={};
baseFiltered.forEach(r=>{
const viewDate=getSalesViewDate(r);
if(!viewDate)return;
const key=isDaily?viewDate:viewDate.slice(0,7);
if(!groups[key]){
groups[key]={
key,
date:viewDate,
validOrders:0,
shippedQty:0,
salesVatInc:0,
cancelledOrders:0,
cancelledAmt:0
};
}
if(isCancelledSalesRecord(r)){
if(isPrimarySalesRecord(r))groups[key].cancelledOrders+=1;
groups[key].cancelledAmt+=getSalesAmount(r);
}else{
if(isPrimarySalesRecord(r))groups[key].validOrders+=1;
groups[key].shippedQty+=(Number(r.shippedQty)||0);
groups[key].salesVatInc+=getSalesAmount(r);
}
});
const dateSortIcon=document.getElementById('sales-trend-sort-date');
const salesSortIcon=document.getElementById('sales-trend-sort-sales');
if(dateSortIcon&&salesSortIcon){
if(salesTrendSortField==='sales'){
dateSortIcon.className='text-slate-400';
dateSortIcon.innerHTML='<i class="fa-solid fa-sort"></i>';
salesSortIcon.className='text-indigo-600 font-extrabold';
salesSortIcon.innerHTML=salesTrendSortOrder==='asc'?'<i class="fa-solid fa-sort-up"></i>':'<i class="fa-solid fa-sort-down"></i>';
}else{
salesSortIcon.className='text-slate-400';
salesSortIcon.innerHTML='<i class="fa-solid fa-sort"></i>';
dateSortIcon.className='text-indigo-600 font-extrabold';
dateSortIcon.innerHTML=salesTrendSortOrder==='asc'?'<i class="fa-solid fa-sort-up"></i>':'<i class="fa-solid fa-sort-down"></i>';
}
}
const keys=Object.keys(groups).sort((a,b)=>{
if(salesTrendSortField==='sales'){
const diff=groups[a].salesVatInc-groups[b].salesVatInc;
if(diff!==0)return salesTrendSortOrder==='asc'?diff:-diff;
}
return salesTrendSortOrder==='asc'?a.localeCompare(b):b.localeCompare(a);
});
if(keys.length===0){
tbody.innerHTML='<tr><td colspan="6" class="py-12 text-center text-slate-400">조건에 일치하는 매출 데이터가 없습니다.</td></tr>';
if(tfoot)tfoot.innerHTML='';
return;
}
const totalPeriodSales=keys.reduce((acc,k)=>acc+groups[k].salesVatInc,0);
const totalPeriodSalesExVat=Math.round(totalPeriodSales/1.1);
const totalValidOrders=keys.reduce((acc,k)=>acc+groups[k].validOrders,0);
const totalShippedQty=keys.reduce((acc,k)=>acc+groups[k].shippedQty,0);
const totalCancelledOrders=keys.reduce((acc,k)=>acc+groups[k].cancelledOrders,0);
const totalCancelledAmt=keys.reduce((acc,k)=>acc+groups[k].cancelledAmt,0);
const maxDailySales=Math.max(...keys.map(k=>groups[k].salesVatInc),1);
const dayNames=['일','월','화','수','목','금','토'];
tbody.innerHTML=keys.map(k=>{
const g=groups[k];
const dt=new Date(g.date+'T00:00:00');const dayOfWeek=isDaily&&!isNaN(dt.getTime())?(dayNames[dt.getDay()]||''):'-';
const sharePercent=totalPeriodSales>0?((g.salesVatInc/totalPeriodSales)*100).toFixed(1):'0.0';
const barWidth=Math.min(100,Math.round((g.salesVatInc/maxDailySales)*100));
const gExVat=Math.round(g.salesVatInc/1.1);
let dayBadge='';
if(dayOfWeek==='토')dayBadge='<span class="text-sky-600 font-bold">토</span>';
else if(dayOfWeek==='일')dayBadge='<span class="text-rose-600 font-bold">일</span>';
else dayBadge=`<span class="text-slate-600">${dayOfWeek}</span>`;
return`
<tr class="hover:bg-slate-50 transition"> <td class="py-2.5 px-4 font-mono font-bold text-slate-900"> <button type="button" onclick="filterSalesBySpecificDate('${k}')"
class="ui-text-btn hover:bg-indigo-50 text-slate-900 hover:text-indigo-600 font-mono font-bold transition text-left group text-xs sm:text-sm"
title="클릭하여 ${k} 일자에 판매된 상세 제품 내역 확인"> <span>${k}</span> <i class="fa-solid fa-arrow-up-right-from-square text-[10px] text-slate-400 group-hover:text-indigo-600"></i> </button> </td> <td class="py-2.5 px-3 text-center text-xs font-semibold">${dayBadge}</td> <td class="py-2.5 px-3 text-right font-semibold text-slate-700">${g.validOrders.toLocaleString()}건</td> <td class="py-2.5 px-3 text-right font-bold text-slate-900">${g.shippedQty.toLocaleString()}개</td> <td class="py-2.5 px-4 text-right bg-indigo-50/40 border-l border-indigo-100"> <strong class="font-extrabold text-indigo-900 block">₩${Math.round(g.salesVatInc).toLocaleString()}</strong> <span class="text-[10px] text-slate-500 font-medium">VAT미포함 ₩${gExVat.toLocaleString()}</span> </td>  <td class="py-2.5 px-4"> <div class="flex items-center gap-2"> <div class="v3-sales-bar-track"><div class="v3-sales-bar-fill" style="width: ${barWidth}%"></div></div> <span class="text-xs font-extrabold text-slate-700 w-12 text-right">${sharePercent}%</span> </div> </td> </tr>
`;
}).join('');
if(tfoot){
tfoot.innerHTML=`
<tr class="bg-slate-100 border-t-2 border-slate-300"> <td colspan="2" class="py-3 px-4 text-slate-900 font-extrabold">합계 (${keys.length}개 기간)</td> <td class="py-3 px-3 text-right text-slate-900 font-extrabold">${totalValidOrders.toLocaleString()}건</td> <td class="py-3 px-3 text-right text-slate-900 font-extrabold">${totalShippedQty.toLocaleString()}개</td> <td class="py-3 px-4 text-right bg-indigo-100/60 border-l border-indigo-200"> <strong class="font-black text-indigo-950 block">₩${Math.round(totalPeriodSales).toLocaleString()}</strong> <span class="text-[10px] text-indigo-800 font-bold">VAT미포함 ₩${totalPeriodSalesExVat.toLocaleString()}</span> </td>  <td class="py-3 px-4 font-extrabold text-slate-900">100.0%</td> </tr>
`;
}
}
