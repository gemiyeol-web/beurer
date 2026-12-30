function openOrderHistoryModal(){
const headerActions=orderHistory.length>0
?`<div class="flex justify-end mb-2"><button data-desk-reset="data" title="발주 히스토리 전체 초기화" onclick="confirmResetAction('orderHistoryOnly')" class="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold">데이터 초기화</button></div>`
:'';
const listHtml=orderHistory.length===0
?`<div class="p-8 text-center text-slate-400 text-xs">기록된 최근 발주 이력이 없습니다. 발주서 엑셀 다운로드 시 자동 기록됩니다.</div>`
:orderHistory.map((h,idx)=>`
<div class="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2"> <div class="flex flex-wrap items-center justify-between gap-2"> <div class="flex items-center gap-2"> <span class="ui-status-pill font-extrabold ${h.type ==='N배송발주'?'bg-naver-500 text-white':'bg-violet-600 text-white'}">${esc(h.type)}</span> <strong class="text-xs sm:text-sm text-slate-900">${esc(h.vendorName)}</strong> <span class="text-xs text-slate-400">${esc(h.date)}</span> </div> <div class="flex items-center gap-1.5"> <button onclick="recallOrderFromHistory(${idx})" class="ui-micro-btn bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition"> <i class="fa-solid fa-rotate-left"></i> 이 발주서 다시 불러오기
</button> <button onclick="deleteOrderHistoryItem(${idx})" class="ui-micro-btn bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold">삭제</button> </div> </div> <div class="text-xs text-slate-600">
총 <strong>${h.itemCount}종 (${Number(h.totalQty).toLocaleString()}개)</strong> —
${(h.items||[]).map(it=>`${esc(it.name)}(${it.qty}개)`).join(', ')}
</div> </div>
`).join('');
openModal('<i class="fa-solid fa-clock-rotate-left text-violet-600 mr-1.5"></i> 최근 발주 히스토리 조회 및 다시 불러오기',`${headerActions}<div class="space-y-2.5">${listHtml}</div>`);
}
function clearAllOrderHistory(){
orderHistory=[];
saveToStorage();
openOrderHistoryModal();
showToast('발주 히스토리 기록이 모두 초기화되었습니다.','info');
}
function recallOrderFromHistory(idx){
const h=orderHistory[idx];
if(!h)return;
closeModal();
if(h.type ==='N배송발주'){
(h.items||[]).forEach(it=>{
const p=products.find(prod=>prod.id===it.prodId||prod.itemCode===it.itemCode);
if(p&&p.nDelivery){
selectedNDeliveryIds.add(p.id);
p.nDelivery.confirmedOrderQty=Number(it.qty)||0;
const perPallet=Math.max(1,Number(p.nDelivery.unitsPerPallet)||1);
p.nDelivery.orderPallets=Number((p.nDelivery.confirmedOrderQty/perPallet).toFixed(2));
}
});
saveToStorage();
openNDeliveryWithSubTab('delivery');
showToast(`'${h.date}' N배송 발주 내역(${h.itemCount}종)을 불러왔습니다!`);
}else if(String(h.type||'').startsWith('매입발주')){
const stamp=Date.now();
buyPoEntries=[];
buyPoCustomPrices=h.meta?.customPrices?{...h.meta.customPrices}:{};
if(h.meta?.channelType)buyPoChannelType=h.meta.channelType;
buyPoVendorTypeFilter='ALL';
selectedBuyPoManualVendors.clear();
const src=Array.isArray(h.meta?.subtotalEntries)&&h.meta.subtotalEntries.length>0?h.meta.subtotalEntries:(h.items||[]).map(it=>({vendorName:'',prodId:it.prodId,itemCode:it.itemCode,qty:it.qty}));
src.forEach((it,i)=>{const p=products.find(prod=>prod.id===it.prodId||(it.itemCode&&prod.itemCode===it.itemCode));if(p&&(Number(it.qty)||0)>0)buyPoEntries.push({id:`bpo-${stamp}-${i}`,vendorName:it.vendorName||'',prodId:p.id,qty:Number(it.qty)||1});});
saveCartStatesToStorage();updatePoBadge();switchTab('po');switchPoSubTab('purchase');
showToast(`'${h.vendorName}' 매입 발주 내역(${h.itemCount}종)을 매입 발주서 탭으로 불러왔습니다!`);
}else{
selectedPoVendor=h.vendorName||'미지정거래처';
poCart={};
poCustomPurchasePrice={};
poCustomSupplyPrice={};
poSelectedVendorOptionIdx={};
(h.items||[]).forEach(it=>{
const p=products.find(prod=>prod.id===it.prodId||prod.itemCode===it.itemCode);
if(p){
poCart[p.id]=Number(it.qty)||1;
if(it.costBasis)poItemCostBasis[p.id]=it.costBasis;
if(it.customPurchaseExVat!== undefined)poCustomPurchasePrice[p.id]=it.customPurchaseExVat;
if(it.supplyPrice)poCustomSupplyPrice[p.id]=it.supplyPrice;
}
});
saveCartStatesToStorage();
updatePoBadge();
switchTab('po');
showToast(`'${h.vendorName}' 발주 내역(${h.itemCount}종)을 그대로 다시 불러왔습니다!`);
}
}
function deleteOrderHistoryItem(idx){
orderHistory.splice(idx,1);
saveToStorage();
openOrderHistoryModal();
}
async function exportJsonData(){
const payload={
version:APP_VERSION,
exportedAt:new Date().toISOString(),
lastUpdatedDate,
alertThresholdDays,
brandLogoUrl,
categories,
categoryColors,
specTemplates,
vendorDirectory,
orderHistory,
unmatchedSkuStash,
selectedNDeliveryIds:Array.from(selectedNDeliveryIds),
supplyPoState:{selectedPoVendor,poCart,poGlobalCostBasis,poItemCostBasis,poCustomPurchasePrice,poSelectedVendorOptionIdx,poCustomSupplyPrice,poActiveVendorNoteFilter},
buyPoState:{buyPoChannelType,buyPoVendorTypeFilter,buyPoEntries,buyPoCustomPrices,selectedBuyPoManualVendors:Array.from(selectedBuyPoManualVendors)},
products,
salesRecords
};
const jsonText=JSON.stringify(payload,null,2);
const fileName=`beurer_hub_${APP_VERSION.toLowerCase().replace(/\./g,'_')}_backup_${todayStr()}.json`;
if(window.zdSaveDownload)return window.zdSaveDownload(fileName,new Blob([jsonText],{type:'application/json;charset=utf-8'}));
if(window.showSaveFilePicker){
try{
const fileHandle=await window.showSaveFilePicker({
suggestedName:fileName,
types:[{description:'JSON 백업 파일',accept:{'application/json':['.json']}}]
});
const writable=await fileHandle.createWritable();
await writable.write(jsonText);
await writable.close();
showToast(`${APP_VERSION} 전체 데이터가 선택한 경로에 저장되었습니다.`);
return;
}catch(err){
if(err&&err.name==='AbortError'){
showToast('백업 파일 저장을 취소했습니다.','info');
return;
}
console.warn('JSON showSaveFilePicker fallback:',err);
}
}
const blob=new Blob([jsonText],{type:'application/json;charset=utf-8'});
const blobUrl=URL.createObjectURL(blob);
const dlAnchor=document.createElement('a');
dlAnchor.href=blobUrl;
dlAnchor.download=fileName;
document.body.appendChild(dlAnchor);
dlAnchor.click();
dlAnchor.remove();
setTimeout(()=>URL.revokeObjectURL(blobUrl),1000);
showToast(`${APP_VERSION} 백업 파일 다운로드를 시작했습니다. 저장 창 또는 다운로드 폴더를 확인하세요.`,'info');
}
function importJsonData(event){
const file=event.target.files?.[0];
if(!file)return;
const reader=new FileReader();
reader.onload=function(e){
try{
const parsed=JSON.parse(e.target.result);
if(parsed.products&&Array.isArray(parsed.products)){
products=parsed.products;
if(parsed.categories)categories=parsed.categories;
if(parsed.categoryColors)categoryColors=parsed.categoryColors;
if(parsed.specTemplates)specTemplates=parsed.specTemplates;
if(parsed.vendorDirectory)vendorDirectory=parsed.vendorDirectory;
if(parsed.brandLogoUrl)brandLogoUrl=parsed.brandLogoUrl;
if(parsed.orderHistory)orderHistory=parsed.orderHistory;
if(parsed.lastUpdatedDate)lastUpdatedDate=parsed.lastUpdatedDate;
if(parsed.alertThresholdDays!== undefined &&!isNaN(Number(parsed.alertThresholdDays))){
alertThresholdDays=Math.max(1,Math.min(30,Number(parsed.alertThresholdDays)));
try{localStorage.setItem(STORAGE_KEY_ALERT_DAYS,String(alertThresholdDays));}catch(e){}
syncAlertThresholdDaysUI();
}
if(Array.isArray(parsed.unmatchedSkuStash))unmatchedSkuStash=parsed.unmatchedSkuStash;
if(Array.isArray(parsed.selectedNDeliveryIds))selectedNDeliveryIds=new Set(parsed.selectedNDeliveryIds);
if(parsed.supplyPoState&&typeof parsed.supplyPoState==='object'){
const sp=parsed.supplyPoState;
selectedPoVendor=sp.selectedPoVendor||'';
poCart=sp.poCart||{};
poGlobalCostBasis=sp.poGlobalCostBasis||'GENERAL';
poItemCostBasis=sp.poItemCostBasis||{};
poCustomPurchasePrice=sp.poCustomPurchasePrice||{};
poSelectedVendorOptionIdx=sp.poSelectedVendorOptionIdx||{};
poCustomSupplyPrice=sp.poCustomSupplyPrice||{};
poActiveVendorNoteFilter=sp.poActiveVendorNoteFilter||'';
}
if(parsed.buyPoState&&typeof parsed.buyPoState==='object'){
const bp=parsed.buyPoState;
buyPoChannelType=bp.buyPoChannelType||'NDELIVERY';
buyPoVendorTypeFilter=bp.buyPoVendorTypeFilter||'ALL';
buyPoEntries=Array.isArray(bp.buyPoEntries)?bp.buyPoEntries.filter(e=>(Number(e.qty)||0)>0):[];
buyPoCustomPrices=bp.buyPoCustomPrices||{};
selectedBuyPoManualVendors=new Set(Array.isArray(bp.selectedBuyPoManualVendors)?bp.selectedBuyPoManualVendors:[]);
}
if(parsed.salesRecords&&Array.isArray(parsed.salesRecords)){
salesRecords=parsed.salesRecords;
normalizeSalesRevenueRecords(salesRecords);
saveSalesDataToStorage();
}
if(compareIds.size===0){
products.slice(0,3).forEach(p=>compareIds.add(p.id));
}
syncVendorDirectoryFromProducts();
activeViewerProductId=products[0]?.id||null;
activeManagerProductId=products[0]?.id||null;
saveToStorage();

renderLastUpdatedDate();
refreshAllViews();
if(activeManagerProductId)loadProductIntoManager(activeManagerProductId);
showToast('JSON 백업 파일에서 모든 데이터가 성공적으로 복구되었습니다! (기존 담아둔 발주 내역 유지)');
}else{
showToast('유효한 백업 JSON 파일이 아닙니다.','danger');
}
}catch(err){
showToast('JSON 파일 읽기 중 오류가 발생했습니다.','danger');
}
event.target.value='';
};
reader.readAsText(file);
}
function executeResetData(){
try{
[STORAGE_KEY_PRODUCTS,STORAGE_KEY_CATEGORIES,STORAGE_KEY_CAT_COLORS,STORAGE_KEY_TEMPLATES,STORAGE_KEY_LOGO,STORAGE_KEY_PO_HISTORY,STORAGE_KEY_SALES,STORAGE_KEY_LAST_UPDATED,STORAGE_KEY_VENDOR_DIR,STORAGE_KEY_ALERT_DAYS,STORAGE_KEY_UNMATCHED_STASH,STORAGE_KEY_NDELIVERY_SELECTED,STORAGE_KEY_SUPPLY_PO_STATE,STORAGE_KEY_BUY_PO_STATE,'beurer_pms_lt_zero_v3_6'].forEach(k=>localStorage.removeItem(k));
}catch(e){}
compareIds.clear();
selectedNDeliveryIds.clear();
poCart={};
buyPoEntries=[];
buyPoCustomPrices={};
selectedBuyPoManualVendors.clear();
unmatchedSkuStash=[];
alertThresholdDays=7;
closeModal();
initApp();
markManagerDirty(false);
showToast('전체 시스템이 V4.31 초기 상태로 초기화되었습니다.');
}
const DEFAULT_N_SALES_RECORDS=[];
let salesRecords=[];
let salesCurrentView='trend';
let salesTrendGrouping='daily';
let salesCurrentPage=1;
let salesPageSize=25;
let salesTrendSortField='date';
let salesTrendSortOrder='asc';
let salesProductSortField='sales';
let salesProductSortOrder='desc';
let salesRecordsSortField='date';
let salesRecordsSortOrder='asc';
function toggleSalesTrendSort(field){
if(salesTrendSortField===field){
salesTrendSortOrder=salesTrendSortOrder==='desc'?'asc':'desc';
}else{
salesTrendSortField=field;
salesTrendSortOrder=field==='sales'?'desc':'asc';
}
renderSalesTrendTable(getBaseFilteredSalesRecords());
}
function toggleSalesProductSort(field){
const nextField=field||salesProductSortField;
if(salesProductSortField===nextField){salesProductSortOrder=salesProductSortOrder==='desc'?'asc':'desc';}
else{salesProductSortField=nextField;salesProductSortOrder='desc';}
renderSalesProductPivot(getBaseFilteredSalesRecords());
}
function toggleSalesRecordsSort(field){
if(salesRecordsSortField===field){
salesRecordsSortOrder=salesRecordsSortOrder==='desc'?'asc':'desc';
}else{
salesRecordsSortField=field;
salesRecordsSortOrder=field==='sales'?'desc':'asc';
}
salesCurrentPage=1;
renderSalesDetailTable(getFilteredSalesRecords());
}
let salesDateBasis='confirm';
let salesFilters={
year:'ALL',
month:'ALL',
startDate:'',
endDate:'',
product:'ALL',
status:'ALL',
deliveryType:'ALL',
shippingType:'ALL',
search:''
};
