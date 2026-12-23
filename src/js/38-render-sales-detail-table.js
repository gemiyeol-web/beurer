function renderSalesDetailTable(filtered){
const tbody=document.getElementById('sales-records-table-body');
const totalLabel=document.getElementById('sales-records-total-label');
const pageInfo=document.getElementById('sales-pagination-info');
const pageNum=document.getElementById('sales-page-num');
const prevBtn=document.getElementById('btn-sales-prev-page');
const nextBtn=document.getElementById('btn-sales-next-page');
if(!tbody)return;
const total=filtered.length;

if(totalLabel)totalLabel.textContent=`조회 ${total.toLocaleString()}건`;
if(total===0){
tbody.innerHTML='<tr><td colspan="10" class="py-12 text-center text-slate-400">조건에 일치하는 주문 내역이 없습니다.</td></tr>';
if(pageInfo)pageInfo.textContent='0 - 0 of 0 건';
if(pageNum)pageNum.textContent='1 / 1';
if(prevBtn)prevBtn.disabled=true;
if(nextBtn)nextBtn.disabled=true;
return;
}
const maxPage=Math.max(1,Math.ceil(total/salesPageSize));
if(salesCurrentPage>maxPage)salesCurrentPage=maxPage;
if(salesCurrentPage<1)salesCurrentPage=1;
const recDateIcon=document.getElementById('sales-records-sort-date');
const recSalesIcon=document.getElementById('sales-records-sort-sales');
if(recDateIcon&&recSalesIcon){
if(salesRecordsSortField==='sales'){
recDateIcon.className='text-slate-400';
recDateIcon.innerHTML='<i class="fa-solid fa-sort"></i>';
recSalesIcon.className='text-indigo-600 font-extrabold';
recSalesIcon.innerHTML=salesRecordsSortOrder==='asc'?'<i class="fa-solid fa-sort-up"></i>':'<i class="fa-solid fa-sort-down"></i>';
}else{
recSalesIcon.className='text-slate-400';
recSalesIcon.innerHTML='<i class="fa-solid fa-sort"></i>';
recDateIcon.className='text-indigo-600 font-extrabold';
recDateIcon.innerHTML=salesRecordsSortOrder==='asc'?'<i class="fa-solid fa-sort-up"></i>':'<i class="fa-solid fa-sort-down"></i>';
}
}
const sortedFiltered=[...filtered].sort((a,b)=>{
if(salesRecordsSortField==='sales'){
const netA=isCancelledSalesRecord(a)?-1:getSalesAmount(a);
const netB=isCancelledSalesRecord(b)?-1:getSalesAmount(b);
if(netA!==netB)return salesRecordsSortOrder==='asc'?(netA-netB):(netB-netA);
}
const dComp=getSalesViewDate(a).localeCompare(getSalesViewDate(b));
if(dComp!==0)return salesRecordsSortOrder==='asc'?dComp:-dComp;
const tComp=String(a.time||'').localeCompare(String(b.time||''));
return salesRecordsSortOrder==='asc'?tComp:-tComp;
});
const startIdx=(salesCurrentPage-1)*salesPageSize;
const endIdx=Math.min(startIdx+salesPageSize,total);
const pageRows=sortedFiltered.slice(startIdx,endIdx);
tbody.innerHTML=pageRows.map((r,i)=>{
const isCancelled=isCancelledSalesRecord(r);
const resolved=resolveSalesRecordProductInfo(r);
let statusBadge='';
if(isCancelled)statusBadge=`<span class="ui-status-pill bg-rose-600 text-white font-extrabold">${esc(r.status||'주문취소')}</span>`;
else if(r.status==='배송완료')statusBadge='<span class="ui-status-pill bg-emerald-100 text-emerald-800 font-bold">배송완료</span>';
else if(r.status==='출고완료')statusBadge='<span class="ui-status-pill bg-sky-100 text-sky-800 font-bold">출고완료</span>';
else statusBadge=`<span class="ui-status-pill bg-slate-100 text-slate-700 font-semibold">${esc(r.status)}</span>`;
return`
<tr class="hover:bg-slate-50 transition ${isCancelled?'bg-rose-50/60 text-rose-950':''}"> <td class="py-2.5 px-3 text-center text-slate-400 font-mono text-[11px]">${startIdx+i+1}</td> <td class="py-2.5 px-3 whitespace-nowrap"> <span class="font-mono font-bold text-slate-800">${esc(getSalesViewDate(r))}</span> <span class="text-[10px] text-slate-400 block">${esc(r.time)}</span> </td> <td class="py-2.5 px-3 font-mono text-[11px] text-slate-600">${esc(r.orderNo)}</td> <td class="py-2.5 px-3 font-mono font-bold text-emerald-800">${esc(r.bom||'-')}</td> <td class="py-2.5 px-3 font-mono text-[11px] text-indigo-900">${esc(resolved.itemCode)}</td> <td class="py-2.5 px-4"> <div class="flex items-center gap-1.5 flex-wrap"> <span class="font-bold ${isCancelled?'text-rose-800 line-through':'text-slate-900'} text-xs sm:text-sm">${esc(resolved.displayName)}</span>
${resolved.isProductMatched?`<span class="ui-status-pill font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">등록상품 매칭</span>`:''}
</div>
${resolved.isProductMatched&&resolved.originalFileName!==resolved.displayName?`<span class="text-[10px] text-slate-400 block">원본: ${esc(resolved.originalFileName)}</span>` :''}
</td> <td class="py-2.5 px-2 text-center font-bold ${isCancelled?'text-rose-600':'text-slate-800'}">${r.orderQty} / ${r.shippedQty}개</td> <td title="원본 금액: ₩${Number(r.price||0).toLocaleString()}" class="py-2.5 px-3 text-right font-extrabold ${isCancelled?'text-rose-600 line-through':'text-indigo-950'} bg-indigo-50/30 border-l border-indigo-100 whitespace-nowrap">
₩${getSalesAmount(r).toLocaleString()}${r.salesAmountDuplicate?'<span class="block text-[9px] text-slate-400">중복 금액 제외</span>':''}
</td> <td class="py-2.5 px-3 text-center text-xs text-slate-600">${esc(getShippingType(r))}${r.deliveryType?' · '+esc(r.deliveryType):''}</td> <td class="py-2.5 px-3 text-center">${statusBadge}</td> </tr>
`;
}).join('');
if(pageInfo)pageInfo.textContent=`${(startIdx+1).toLocaleString()} - ${endIdx.toLocaleString()} of ${total.toLocaleString()} 건`;
if(pageNum)pageNum.textContent=`${salesCurrentPage} / ${maxPage}`;
if(prevBtn)prevBtn.disabled=salesCurrentPage<=1;
if(nextBtn)nextBtn.disabled=salesCurrentPage >= maxPage;
}
function goToSalesPage(page){
salesCurrentPage=page;
renderSalesDetailTable(getFilteredSalesRecords());
}
function changeSalesPageSize(size){
salesPageSize=parseInt(size,10)||25;
salesCurrentPage=1;
renderSalesDetailTable(getFilteredSalesRecords());
}
async function exportSalesAnalysisExcel(){
const baseFiltered=getBaseFilteredSalesRecords();
if(baseFiltered.length===0)return showToast('다운로드할 매출 분석 데이터가 없습니다.','warning');
const productMap={};
baseFiltered.forEach(r=>{
const resolved=resolveSalesRecordProductInfo(r);
const key=getSalesProductGroupKey(r,resolved);
if(!key)return;
if(!productMap[key]){
productMap[key]={
bom:r.bom||'-',
itemCode:resolved.itemCode,
displayName:resolved.displayName,
originalFileName:resolved.originalFileName,
validOrders:0,
shippedQty:0,
salesVatInc:0,
cancelledOrders:0,
cancelledAmt:0
};
}
if(isCancelledSalesRecord(r)){
if(isPrimarySalesRecord(r))productMap[key].cancelledOrders+=1;
productMap[key].cancelledAmt+=getSalesAmount(r);
}else{
if(isPrimarySalesRecord(r))productMap[key].validOrders+=1;
productMap[key].shippedQty+=(Number(r.shippedQty)||0);
productMap[key].salesVatInc+=getSalesAmount(r);
}
});
const items=Object.values(productMap).sort((a,b)=>b.salesVatInc-a.salesVatInc);
const totalSales=items.reduce((acc,it)=>acc+it.salesVatInc,0);
const productRows=items.map((it,idx)=>({
'순위':idx+1,
'상품명(등록상품 매칭)':it.displayName,
'파일원본품목명':it.originalFileName,
'품목코드':it.itemCode,
'BOM코드':it.bom,
'정상주문건수':it.validOrders,
'출고수량':it.shippedQty,
'순매출액(VAT포함)':it.salesVatInc,
'순매출액(VAT미포함)':Math.round(it.salesVatInc/1.1),
'매출비중(%)':totalSales>0?Number(((it.salesVatInc/totalSales)*100).toFixed(1)):0
}));
const dailyGroups={};
baseFiltered.forEach(r=>{
const viewDate=getSalesViewDate(r);
if(!viewDate)return;
if(!dailyGroups[viewDate]){
dailyGroups[viewDate]={
date:viewDate,
validOrders:0,
shippedQty:0,
salesVatInc:0,
cancelledOrders:0,
cancelledAmt:0
};
}
if(isCancelledSalesRecord(r)){
if(isPrimarySalesRecord(r))dailyGroups[viewDate].cancelledOrders+=1;
dailyGroups[viewDate].cancelledAmt+=getSalesAmount(r);
}else{
if(isPrimarySalesRecord(r))dailyGroups[viewDate].validOrders+=1;
dailyGroups[viewDate].shippedQty+=(Number(r.shippedQty)||0);
dailyGroups[viewDate].salesVatInc+=getSalesAmount(r);
}
});
const dailyRows=Object.keys(dailyGroups).sort().map(d=>({
'일자':d,
'정상주문건수':dailyGroups[d].validOrders,
'출고수량':dailyGroups[d].shippedQty,
'순매출액(VAT포함)':dailyGroups[d].salesVatInc,
'순매출액(VAT미포함)':Math.round(dailyGroups[d].salesVatInc/1.1),
}));
const wb=XLSX.utils.book_new();
const wsProd=XLSX.utils.json_to_sheet(productRows);
wsProd['!cols']=[6,28,34,22,18,12,12,18,18,16].map(w=>({wch:w}));
XLSX.utils.book_append_sheet(wb,wsProd,'제품별매출순위');
const wsDaily=XLSX.utils.json_to_sheet(dailyRows);
wsDaily['!cols']=[14,14,12,18,18].map(w=>({wch:w}));
XLSX.utils.book_append_sheet(wb,wsDaily,'일별매출추이');
const basisText=salesDateBasis==='confirm'?'구매확정일 기준':'발송처리일 기준';
await saveWorkbookFile(wb,`보이러_매출분석_V4_22_${todayStr()}.xlsx`,`매출 분석 엑셀 보고서(${basisText}·배송구분·등록상품 매칭·VAT 포함)가 저장되었습니다!`);
}
window.onload=function(){
initApp();
};