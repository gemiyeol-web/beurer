function sortStockTable(field){
if(stockSortField===field){
stockSortOrder=stockSortOrder==='asc'?'desc':'asc';
}else{
stockSortField=field;
stockSortOrder='asc';
}
renderAllStockTable();
}
function updateStockSortIcons(){
const fields=['name','itemCode','barcode','status','currentStock','weeklySales','dailySales','daysLeft'];
fields.forEach(f=>{
const iconEl=document.getElementById(`sort-icon-${f}`);
if(!iconEl)return;
if(stockSortField===f){
iconEl.className='text-emerald-700 font-extrabold';
iconEl.innerHTML=stockSortOrder==='asc'?'<i class="fa-solid fa-sort-up"></i>':'<i class="fa-solid fa-sort-down"></i>';
}else{
iconEl.className='text-slate-400';
iconEl.innerHTML='<i class="fa-solid fa-sort"></i>';
}
});
}
function renderAllStockTable(){
const tbody=document.getElementById('all-stock-table-body');
if(!tbody)return;
updateStockSortIcons();
const catFilter=document.getElementById('stock-category-filter')?.value||'ALL';
const ndOnly=document.getElementById('stock-ndelivery-only')?.checked??true;
const q=(document.getElementById('stock-search-input')?.value||'').trim().toLowerCase();
const list=products.filter(p=>{
if(catFilter!=='ALL'&&p.category!==catFilter)return false;
if(ndOnly&&(!p.nDelivery||!p.nDelivery.enabled))return false;
if(q){
const bom=getProductBomCode(p);
return[p.name,p.subtitle,p.itemCode,bom,p.barcode,p.category].some(f=>String(f||'').toLowerCase().includes(q));
}
return true;
});
const getStatusSeverity=(p,st)=>{
if(!p.nDelivery?.enabled)return 3;
if(st.daysLeft<=alertThresholdDays||st.daysLeft<=st.leadTime||st.stock===0)return 0;
if(st.stock<=st.safetyStock)return 1;
return 2;
};
list.sort((a,b)=>{
const stA=getRecommendedOrderStats(a);
const stB=getRecommendedOrderStats(b);
let valA,valB;
if(stockSortField==='name'){
valA=String(a.name||'').toLowerCase();
valB=String(b.name||'').toLowerCase();
}else if(stockSortField==='itemCode'){
valA=String(a.itemCode||'').toLowerCase();
valB=String(b.itemCode||'').toLowerCase();
}else if(stockSortField==='barcode'){
valA=String(a.barcode||'');
valB=String(b.barcode||'');
}else if(stockSortField==='status'){
valA=getStatusSeverity(a,stA);
valB=getStatusSeverity(b,stB);
}else if(stockSortField==='currentStock'){
valA=stA.stock;
valB=stB.stock;
}else if(stockSortField==='weeklySales'){
valA=stA.baseWeeklySales;
valB=stB.baseWeeklySales;
}else if(stockSortField==='dailySales'){
valA=stA.baseWeeklySales/7;
valB=stB.baseWeeklySales/7;
}else{
valA=stA.daysLeft;
valB=stB.daysLeft;
}
if(valA<valB)return stockSortOrder==='asc'?-1:1;
if(valA>valB)return stockSortOrder==='asc'?1:-1;
return 0;
});
tbody.innerHTML=list.map(p=>{
const isNd=Boolean(p.nDelivery&&p.nDelivery.enabled);
const st=getRecommendedOrderStats(p);
const catStyle=getCategoryStyle(p.category);
const bom=getProductBomCode(p);
const isDaysCritical=isNd&&st.daysLeft<=alertThresholdDays;
const isCriticalState=isNd&&(isDaysCritical||st.daysLeft<=st.leadTime||st.stock===0);
const isAddedInStep2=selectedNDeliveryIds.has(p.id);
const hasNonCriticalInStep2=products.some(item=>item.nDelivery?.enabled&&selectedNDeliveryIds.has(item.id)&&!isProductCriticalForNDelivery(item));
const isCollectedCriticalMode=!hasNonCriticalInStep2&&isAddedInStep2;
let statusBadge='';
if(!isNd){
statusBadge=`<span class="ui-status-pill font-bold bg-slate-100 text-slate-500">N배송 미운영</span>`;
}else if(isCriticalState){
statusBadge=`
<div class="inline-flex flex-col items-center gap-1"> <button type="button" onclick="addCriticalProductFromStockToStep2('${p.id}', false)"
title="클릭하면 이 품절위험 제품을 N배송 납품관리 STEP 2 발주 목록에 추가합니다 (한 번 더 누르면 해제)"
class="ui-chip-btn font-extrabold transition shadow-2xs cursor-pointer ${isCollectedCriticalMode?'bg-rose-600 text-white ring-2 ring-rose-300':'bg-rose-100 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-300'}"> <i class="fa-solid ${isCollectedCriticalMode?'fa-check':'fa-cart-plus'} text-[10px]"></i> <span>품절위험 (${alertThresholdDays}일이하)</span> </button> </div>
`;
}else if(st.safetyStock>0&&st.stock<=st.safetyStock){
statusBadge=`
<button type="button" onclick="addProductFromStockToStep2Only('${p.id}')"
title="클릭하면 화면 이동 없이 이 제품을 N배송 납품 관리 STEP 2 발주 목록에 담습니다 (재클릭 시 해제)"
class="ui-chip-btn font-bold transition cursor-pointer shadow-2xs ${isAddedInStep2?'bg-amber-500 text-white ring-2 ring-amber-200':'bg-amber-100 hover:bg-amber-500 text-amber-800 hover:text-white border border-amber-300'}"> <i class="fa-solid ${isAddedInStep2?'fa-check':'fa-cart-plus'} text-[10px]"></i> <span>안전재고 미달</span> </button>
`;
}else{
statusBadge=`
<button type="button" onclick="addProductFromStockToStep2Only('${p.id}')"
title="클릭하면 화면 이동 없이 이 제품을 N배송 납품 관리 STEP 2 발주 목록에 담습니다 (재클릭 시 해제)"
class="ui-chip-btn font-bold transition cursor-pointer shadow-2xs ${isAddedInStep2?'bg-emerald-600 text-white ring-2 ring-emerald-200':'bg-emerald-100 hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-300'}"> <i class="fa-solid ${isAddedInStep2?'fa-check':'fa-cart-plus'} text-[10px]"></i> <span>정상 (여유)</span> </button>
`;
}
return`
<tr class="hover:bg-slate-50 transition ${!isNd?'opacity-60 bg-slate-50/50':(isDaysCritical?'bg-rose-50/30':'')}"> <td class="py-3 px-3 text-center"> <input aria-label="${esc(p.name)} N배송 운영" type="checkbox" ${isNd?'checked':''} onchange="toggleProductUseStock('${p.id}', this.checked)" class="rounded text-emerald-600 w-4 h-4 cursor-pointer"> </td> <td class="py-3 px-4"> <div class="flex items-center gap-2.5"> <img ${productSaleAttrs(p)} data-beurer-thumb decoding="async" src="${esc(p.thumbImg)||'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2280%22%20height%3D%2280%22%20viewBox%3D%220%200%2080%2080%22%3E%3Cpath%20fill%3D%22%238594a0%22%20d%3D%22M22%2032l18-10%2018%2010v19L40%2061%2022%2051z%22%2F%3E%3Cpath%20fill%3D%22%23b2c0cb%22%20d%3D%22M22%2032l18-10%2018%2010-18%2010z%22%2F%3E%3Cpath%20fill%3D%22%236b7b8a%22%20d%3D%22M40%2042l18-10v19L40%2061z%22%2F%3E%3Cpath%20fill%3D%22%23e7eef4%22%20d%3D%22M30%2027l4-2%2018%2010v8l-4%202v-8z%22%2F%3E%3C%2Fsvg%3E' }" class="v3-img-self-white w-9 h-9 rounded-lg border border-slate-200 object-contain bg-white"> <div> <div class="font-bold text-slate-900 text-xs sm:text-sm">${esc(p.name)}</div> ${window.renderSigCatBadge(p.category)} </div> </div> </td> <td class="py-3 px-3"> <div class="font-mono text-xs font-bold text-indigo-900">${esc(p.itemCode||'-')}</div>
${bom?`<div class="font-mono text-[11px] font-extrabold text-teal-800 mt-0.5">BOM: ${esc(bom)}</div>` :''}
</td> <td class="py-3 px-3 font-mono text-xs font-bold text-emerald-800"><i class="fa-solid fa-barcode mr-1"></i>${esc(p.barcode||'-')}</td> <td class="py-3 px-3 text-center">${statusBadge}</td> <td class="py-3 px-3 text-right"> <input type="number" value="${st.baseWeeklySales}" onchange="updateStockMetric('${p.id}', 'weeklySales', this.value)"
class="w-20 px-2 py-1 text-right font-bold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg focus:outline-none !min-h-0 !h-7"> <span class="text-xs text-slate-500">개/주</span> </td> <td class="py-3 px-3 text-right"> <input type="number" value="${st.stock}" ${!isNd?'disabled':''} onchange="updateStockMetric('${p.id}', 'currentStock', this.value)"
class="w-20 px-2 py-1 text-right font-bold text-emerald-800 bg-emerald-50/70 border border-emerald-200 rounded-lg focus:outline-none !min-h-0 !h-7"> <span class="text-xs text-slate-500">개</span> </td> <td class="py-3 px-3 text-right text-xs"> <strong class="text-emerald-800 font-extrabold">일간 ${st.roundedDailySales}개</strong> <span class="block text-[10px] text-slate-400">(${(st.baseWeeklySales/7).toFixed(1)}개/일)</span> </td> <td class="py-3 px-4 text-center text-xs">
${!isNd?'<span class="text-slate-400">-</span>':(
st.daysLeft===999
?'<span class="font-bold text-slate-700">무제한</span>'
:(isDaysCritical
?`<span class="ui-status-pill bg-rose-100 text-rose-600 border border-rose-300 font-black shadow-2xs"><i class="fa-solid fa-triangle-exclamation"></i>${st.daysLeft.toFixed(1)}일</span>`
:`<span class="font-extrabold text-slate-800">${st.daysLeft.toFixed(1)}일</span>`
)
)}
</td> </tr>
`;
}).join('');
}
function toggleProductUseStock(prodId,checked){
const p=products.find(item=>item.id===prodId);
if(!p)return;
if(!p.nDelivery)p.nDelivery={};
p.nDelivery.enabled=checked;
p.useStock=checked;
if(!checked)selectedNDeliveryIds.delete(p.id);
saveToStorage();
refreshAllViews();
if(activeManagerProductId===p.id)loadProductIntoManager(p.id);
showToast(`'${p.name}' N배송 운영 및 재고 관리가 ${checked?'활성화':'해제'}되었습니다.`);
}
function updateStockMetric(prodId,valueField,value){
const p=products.find(item=>item.id===prodId);
if(!p)return;
p[valueField]=Math.max(0,Number(value)||0);

saveToStorage();
refreshAllViews();
showToast('재고 및 주간 판매량 수치가 즉시 반영되었습니다.');
}
async function downloadStockExcelTemplate(){
const rows=products.filter(p=>p.nDelivery?.enabled).map(p=>({
'바코드':p.barcode||'',
'품목코드':p.itemCode||'',
'BOM코드':getProductBomCode(p),
'상품명':p.name||'',
'구분':p.category||'',
'현재고':p.currentStock||0,
'주간평균판매량':p.weeklySales||0,'실제입고수량':''
}));
await downloadExcelFile(rows,'N배송재고업로드양식',`보이러_N배송재고업로드_양식_${todayStr()}.xlsx`,[18,28,18,25,16,12,16,16],'바코드/품목코드/BOM코드가 포함된 N배송 재고 업로드 양식이 저장되었습니다!');
}
async function exportAllStockToExcel(){
const rows=products.filter(p=>p.nDelivery?.enabled).map((p,idx)=>{
const st=getRecommendedOrderStats(p);
return{
'순번':idx+1,
'구분':p.category||'',
'품목코드':p.itemCode||'',
'BOM코드':getProductBomCode(p),
'바코드':p.barcode||'',
'상품명':p.name||'',
'현재고':p.currentStock||0,
'주간평균판매량':p.weeklySales||0,
'일간평균판매량(반올림)':Math.round((Number(p.weeklySales)||0)/7),
'소진가능일':st.daysLeft===999?'무제한':Number(st.daysLeft.toFixed(1))
};
});
await downloadExcelFile(rows,'N배송재고현황',`보이러_N배송재고현황_${todayStr()}.xlsx`,[6,16,28,18,18,25,12,16,18,14],'N배송 재고 현황 엑셀 파일이 저장되었습니다.');
}
let pendingUnmatchedStockRows=[];
function guessCategoryFromProductName(nameStr){
const s=String(nameStr||'').toLowerCase();
if(s.includes('전기요')||s.includes('전기담요')||s.includes('워머')||s.includes('ub')||s.includes('bku')||s.includes('hd'))return categories[0]||'전기요/워머';
if(s.includes('히팅패드')||s.includes('찜질')||s.includes('방석')||s.includes('hk'))return categories[1]||'찜질기/방석';
if(s.includes('혈압계')||s.includes('체온계')||s.includes('bm')||s.includes('bc')||s.includes('ft'))return categories[2]||'혈압계/체온계';
if(s.includes('칫솔')||s.includes('구강')||s.includes('tb'))return categories[3]||'전동칫솔/구강케어';
return categories[4]||categories[0]||'마사지기/헬스케어';
}
function registerPendingUnmatchedStockRows(){
if(!pendingUnmatchedStockRows||pendingUnmatchedStockRows.length===0)return;
let addedCount=0;
pendingUnmatchedStockRows.forEach((item,idx)=>{
const cat=guessCategoryFromProductName(item.name);
const newProd={
id:'prod-'+Date.now()+'-'+idx+'-'+Math.floor(Math.random()*1000),
name:item.name||item.code||item.bom||('신규상품_'+(idx+1)),
subtitle:item.centerInfo||'N배송 풀필먼트 연동 상품',
itemCode:item.code||item.name||item.bom,
bomCode:item.bom||'',
barcode:item.barcode||'',
category:cat,
isFavorite:false,
salesUrl:'https://smartstore.naver.com/',
thumbImg:createProductSvgDataUri(item.name||'Beurer',item.bom||item.barcode||'','#f8fafc','#03C75A','N배송'),
purchasePrice:0,
groupBuyPurchasePrice:0,
nDeliveryPurchasePrice:0,
ecommercePrices:{consumer:0,regular:0,event:0,special:0},
useStock:true,
currentStock:item.stock,
weeklySales:item.weeklySales??0,
memo:item.centerInfo?`[N배송 재고엑셀 등록] ${item.centerInfo}` :'',
nDelivery:{
enabled:true,
bomCode:item.bom||'',
purchasePrice:0,
unitsPerBox:6,
unitsPerPallet:144,
boxWidthCm:50,
boxLengthCm:40,
boxHeightCm:35,
boxCbm:0.07,
boxWeightG:5000,
leadTimeDays:0,
confirmedOrderQty:null,
orderPallets:null
},
vendors:[],
priceHistory:[],
specs:{'모델명':item.name||''}
};
if(item.hasStock)newProd.ndChecks={[item.day]:{stock:item.stock,inbound:0,centers:[...item.centers].sort().join('|')}};
products.push(newProd);
addedCount++;
});
pendingUnmatchedStockRows=[];
if(!activeViewerProductId&&products.length>0)activeViewerProductId=products[0].id;
if(!activeManagerProductId&&products.length>0)activeManagerProductId=products[0].id;
saveToStorage();
closeModal();
refreshAllViews();
showToast(`미등록 SKU ${addedCount}건이 신규 N배송 상품으로 등록되고 재고가 반영되었습니다!`);
}

