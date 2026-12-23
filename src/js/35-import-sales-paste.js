function importSalesPaste(){const value=document.getElementById('sales-paste-area')?.value||'';if(!value.trim())return showToast('먼저 엑셀 표를 붙여넣어 주세요.','warning');try{let rows=[];if(value.includes('\t')){rows=value.replace(/\r\n/g,'\n').replace(/\r/g,'\n').split('\n').filter(l=>l.trim()!=='').map(l=>l.split('\t'));}else{const wb=XLSX.read(value,{type:'string'});rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''});}if(processSalesRawRows(rows,'복사/붙여넣기'))closeModal();}catch(err){console.error(err);showToast('붙여넣은 표를 읽지 못했습니다. 탭으로 구분된 셀을 복사해 주세요.','danger');}}
function switchSalesView(viewName){
salesCurrentView=viewName;
window.mistRouteChanged?.();
['trend','product','records'].forEach(v=>{
const el=document.getElementById(`sales-view-${v}`);
const btn=document.getElementById(`btn-sales-view-${v}`);
if(el){
if(v===viewName)el.classList.remove('hidden');
else el.classList.add('hidden');
}
if(btn){
if(v==='trend'&&btn.hidden)return;
if(v===viewName){
btn.className='font-bold transition bg-indigo-600 text-white shadow-2xs';
}else{
btn.className='font-bold transition text-slate-600 hover:text-slate-900';
}
}
});
const groupingCtrl=document.getElementById('sales-trend-grouping-controls');
if(groupingCtrl){
if(viewName==='trend')groupingCtrl.classList.remove('hidden');
else groupingCtrl.classList.add('hidden');
}
renderSalesTab();
}
function setSalesTrendGrouping(mode){
salesTrendGrouping=mode;
window.mistRouteChanged?.();
const btnDaily=document.getElementById('btn-group-daily');
const btnMonthly=document.getElementById('btn-group-monthly');
if(mode==='daily'){
if(btnDaily)btnDaily.className='font-bold transition bg-slate-900 text-white shadow-2xs';
if(btnMonthly)btnMonthly.className='font-bold transition bg-slate-100 text-slate-600 hover:bg-slate-200';
}else{
if(btnMonthly)btnMonthly.className='font-bold transition bg-slate-900 text-white shadow-2xs';
if(btnDaily)btnDaily.className='font-bold transition bg-slate-100 text-slate-600 hover:bg-slate-200';
}
renderSalesTrendTable(getBaseFilteredSalesRecords(),getFilteredSalesRecords());
}
function resetSalesFilters(){
salesFilters.year='ALL';
salesFilters.month='ALL';
salesFilters.product='ALL';
salesFilters.status='ALL';
salesFilters.deliveryType='ALL';
salesFilters.shippingType='ALL';
salesFilters.search='';
initSalesDateBounds();
salesCurrentPage=1;
const yearEl=document.getElementById('sales-filter-year');
const monthEl=document.getElementById('sales-filter-month');
const prodEl=document.getElementById('sales-filter-product');
const statusEl=document.getElementById('sales-filter-status');
const delivEl=document.getElementById('sales-filter-delivery');
const shippingEl=document.getElementById('sales-filter-shipping');
const searchEl=document.getElementById('sales-filter-search');
const acEl=document.getElementById('sales-ac-list');
if(yearEl)yearEl.value='ALL';
if(monthEl)monthEl.value='ALL';
if(prodEl)prodEl.value='ALL';
if(statusEl)statusEl.value='ALL';
if(delivEl)delivEl.value='ALL';
if(shippingEl)shippingEl.value='ALL';
if(searchEl)searchEl.value='';
if(acEl)acEl.classList.add('hidden');
populateSalesFilterControls();
renderSalesTab();
}
function filterToAllOrders(){
salesFilters.status='ALL';
const statusEl=document.getElementById('sales-filter-status');
if(statusEl)statusEl.value='ALL';
salesCurrentPage=1;
switchSalesView('records');
renderSalesTab();
showToast('전체 주문 내역 목록으로 이동했습니다.','info');
}
function setSalesQuickRange(preset){
const dates=(salesRecords||[]).map(getSalesViewDate).filter(Boolean).sort();
const minDate=dates[0]||'';
const maxDate=dates[dates.length-1]||'';
const formatLocalDate=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const now=new Date();
if(preset==='ALL'){
if(!minDate||!maxDate)return;
salesFilters.startDate=minDate;
salesFilters.endDate=maxDate;
}else if(preset==='LAST7'||preset==='LAST14'){
if(!maxDate)return;
const end=new Date(maxDate+'T00:00:00');
const start=new Date(end);
start.setDate(start.getDate()-(preset==='LAST7'?6:13));
salesFilters.startDate=formatLocalDate(start);
salesFilters.endDate=maxDate;
}else if(preset==='THIS_MONTH'){
salesFilters.startDate=formatLocalDate(new Date(now.getFullYear(),now.getMonth(),1));
salesFilters.endDate=formatLocalDate(new Date(now.getFullYear(),now.getMonth()+1,0));
}else if(preset==='PREV_MONTH'){
salesFilters.startDate=formatLocalDate(new Date(now.getFullYear(),now.getMonth()-1,1));
salesFilters.endDate=formatLocalDate(new Date(now.getFullYear(),now.getMonth(),0));
}
salesFilters.year='ALL';
salesFilters.month='ALL';
const yearInput=document.getElementById('sales-filter-year');
const monthInput=document.getElementById('sales-filter-month');
if(yearInput)yearInput.value='ALL';
if(monthInput)monthInput.value='ALL';
const startInput=document.getElementById('sales-filter-start-date');
const endInput=document.getElementById('sales-filter-end-date');
if(startInput)startInput.value=salesFilters.startDate;
if(endInput)endInput.value=salesFilters.endDate;
salesCurrentPage=1;
renderSalesTab();
}
function onSalesPeriodFilterChanged(){
const y=document.getElementById('sales-filter-year')?.value||'ALL';
const m=document.getElementById('sales-filter-month')?.value||'ALL';
salesFilters.year=y;
salesFilters.month=m;
if(y!=='ALL'&&m!=='ALL'){
const mm=m.padStart(2,'0');
const lastDay=new Date(Number(y),Number(m),0).getDate();
salesFilters.startDate=`${y}-${mm}-01`;
salesFilters.endDate=`${y}-${mm}-${String(lastDay).padStart(2,'0')}`;
}else if(y==='ALL'&&m!=='ALL'){
const mm=m.padStart(2,'0');
const matchedYear=(salesRecords.find(r=>getSalesViewDate(r)&&getSalesViewDate(r).slice(5,7)===mm)?getSalesViewDate(salesRecords.find(r=>getSalesViewDate(r)&&getSalesViewDate(r).slice(5,7)===mm)):'2026').slice(0,4);
const lastDay=new Date(Number(matchedYear),Number(m),0).getDate();
salesFilters.startDate=`${matchedYear}-${mm}-01`;
salesFilters.endDate=`${matchedYear}-${mm}-${String(lastDay).padStart(2,'0')}`;
}else if(y!=='ALL'){
salesFilters.startDate=`${y}-01-01`;
salesFilters.endDate=`${y}-12-31`;
}else{
initSalesDateBounds();
}
const sEl=document.getElementById('sales-filter-start-date');
const eEl=document.getElementById('sales-filter-end-date');
if(sEl)sEl.value=salesFilters.startDate;
if(eEl)eEl.value=salesFilters.endDate;
salesCurrentPage=1;
renderSalesTab();
}
function onSalesProductDropdownChange(val){
salesFilters.product=val||'ALL';
const searchEl=document.getElementById('sales-filter-search');
const prodSel=document.getElementById('sales-filter-product');
if(salesFilters.product==='ALL'){
if(searchEl)searchEl.value='';
salesFilters.search='';
}else{
const selectedText=prodSel&&prodSel.selectedIndex >= 0
?prodSel.options[prodSel.selectedIndex].text
:val;
if(searchEl)searchEl.value=selectedText;
salesFilters.search='';
}
applySalesFilters();
}
function onSalesSearchInputChanged(){
const searchEl=document.getElementById('sales-filter-search');
const q=(searchEl?.value||'').trim();
if(!q&&salesFilters.product!=='ALL'){
salesFilters.product='ALL';
const prodSel=document.getElementById('sales-filter-product');
if(prodSel)prodSel.value='ALL';
}
applySalesFilters();
}
function clearSalesSearchAndResetProduct(){
const searchEl=document.getElementById('sales-filter-search');
const prodSel=document.getElementById('sales-filter-product');
const dropEl=document.getElementById('sales-ac-list');
if(searchEl)searchEl.value='';
if(prodSel)prodSel.value='ALL';
if(dropEl)dropEl.classList.add('hidden');
salesFilters.product='ALL';
salesFilters.search='';
applySalesFilters();
showToast('전체 품목으로 복귀되었습니다.','info');
}
function applySalesFilters(){
salesFilters.startDate=document.getElementById('sales-filter-start-date')?.value||'';
salesFilters.endDate=document.getElementById('sales-filter-end-date')?.value||'';
salesFilters.product=document.getElementById('sales-filter-product')?.value||'ALL';
salesFilters.status=document.getElementById('sales-filter-status')?.value||'ALL';
salesFilters.deliveryType=document.getElementById('sales-filter-delivery')?.value||'ALL';
salesFilters.shippingType=document.getElementById('sales-filter-shipping')?.value||'ALL';
const rawSearch=(document.getElementById('sales-filter-search')?.value||'').trim();
const prodSel=document.getElementById('sales-filter-product');
const selLabel=(prodSel&&prodSel.selectedIndex>0)?prodSel.options[prodSel.selectedIndex].text.trim():'';
if(salesFilters.product!=='ALL'&&rawSearch===selLabel){
salesFilters.search='';
}else{
salesFilters.search=rawSearch.toLowerCase();
}
salesCurrentPage=1;
renderSalesTab();
}
function filterBySpecificProduct(prodOrBom){
const pivotItem=Object.values(window._salesProductPivotItems||{}).find(it=>it.bom===prodOrBom||it.itemCode===prodOrBom||it.displayName===prodOrBom);
const filterValue=pivotItem?.displayName||prodOrBom;
salesFilters.product=filterValue;
const sel=document.getElementById('sales-filter-product');
const searchEl=document.getElementById('sales-filter-search');
if(sel){
const hasOption=Array.from(sel.options).some(opt=>opt.value===filterValue);
sel.value=hasOption?filterValue:'ALL';
if(searchEl)searchEl.value=hasOption?sel.options[sel.selectedIndex].text:filterValue;
}
switchSalesView('trend');
showToast(`선택한 품목의 매출 추이로 필터링되었습니다.`);
}
function clearSalesProductOnly(){
const sel=document.getElementById('sales-filter-product');
const searchEl=document.getElementById('sales-filter-search');
const acEl=document.getElementById('sales-ac-list');
const selectedLabel=sel&&sel.selectedIndex>0?sel.options[sel.selectedIndex].text.trim():String(salesFilters.product||'').trim();
if(searchEl&&searchEl.value.trim()===selectedLabel)searchEl.value='';
if(sel)sel.value='ALL';
salesFilters.product='ALL';
if(acEl)acEl.classList.add('hidden');
applySalesFilters();
showToast('제품 필터만 해제했습니다. 다른 기간·배송구분·상태 조건은 유지됩니다.','info');
}
function renderSalesActiveProductChip(){
const chip=document.getElementById('sales-active-product-chip');
const nameEl=document.getElementById('sales-active-product-name');
if(!chip||!nameEl)return;
const value=salesFilters.product||'ALL';
if(value==='ALL'){chip.classList.add('hidden');return;}
const sel=document.getElementById('sales-filter-product');
const option=sel?Array.from(sel.options).find(opt=>opt.value===value):null;
nameEl.textContent=option?option.text:String(value);
chip.classList.remove('hidden');
}
function getBaseFilteredSalesRecords(){
return(salesRecords||[]).filter(r=>{
const viewDate=getSalesViewDate(r);
if(salesFilters.startDate&&viewDate<salesFilters.startDate)return false;
if(salesFilters.endDate&&viewDate>salesFilters.endDate)return false;
if(salesFilters.shippingType!=='ALL'&&getShippingType(r)!==salesFilters.shippingType)return false;
if(salesFilters.deliveryType!=='ALL'&&r.deliveryType!==salesFilters.deliveryType)return false;
const resolved=resolveSalesRecordProductInfo(r);
if(salesFilters.product!=='ALL'){
const match=(r.bom&&r.bom===salesFilters.product)||
(r.itemCode&&r.itemCode===salesFilters.product)||
(r.itemName&&r.itemName===salesFilters.product)||
(resolved.displayName===salesFilters.product);
if(!match)return false;
}
if(salesFilters.search){
const target=[resolved.displayName,resolved.originalFileName,r.itemName,r.itemCode,r.bom,r.orderNo,r.prodOrderNo,r.recipient].join(' ').toLowerCase();
if(!target.includes(salesFilters.search))return false;
}
return true;
});
}
