function autoCalcQuickModalCbm(){
const w=Number(document.getElementById('qe-box-width')?.value)||0;
const l=Number(document.getElementById('qe-box-length')?.value)||0;
const h=Number(document.getElementById('qe-box-height')?.value)||0;
const cbmEl=document.getElementById('qe-box-cbm');
if(cbmEl)cbmEl.value=calcBoxCbm(w,l,h);
}
function addQuickModalVendorRow(){
const c=document.getElementById('qe-vendors-container');
if(!c)return;
const div=document.createElement('div');
div.dataset.vendorId='v-'+Date.now()+'-'+Math.floor(Math.random()*100000);
div.className='grid grid-cols-12 gap-2 items-center qe-vendor-row bg-slate-50 p-2 rounded-xl border border-slate-200';
div.innerHTML=`
<input type="text" list="qe-vendor-datalist" placeholder="거래처명 검색/선택" class="qe-v-name col-span-4 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold"> <input type="number" placeholder="공급가(VAT포함)" class="qe-v-price col-span-3 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-indigo-700"> <input type="text" placeholder="비고" class="qe-v-note col-span-4 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs"> <div class="col-span-1 flex justify-center"><button type="button" onclick="this.closest('.qe-vendor-row').remove()" class="ui-close-btn text-slate-400 hover:text-rose-600"><i class="fa-solid fa-trash-can"></i></button></div>
`;
c.appendChild(div);
}
function addQuickModalSpecRow(){
const c=document.getElementById('qe-specs-container');
if(!c)return;
const div=document.createElement('div');
div.className='flex items-center gap-2 qe-spec-row';
div.innerHTML=`
<input type="text" placeholder="항목명" class="qe-s-key w-1/3 px-3 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"> <input type="text" placeholder="상세 내용" class="qe-s-val flex-1 px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs"> <button type="button" onclick="this.parentElement.remove()" class="ui-close-btn text-slate-400 hover:text-rose-600"><i class="fa-solid fa-xmark"></i></button>
`;
c.appendChild(div);
}
function saveViewerQuickEditModal(prodId,section){
const p=products.find(item=>item.id===prodId);
if(!p)return;
if(section==='basic'){
const newName=document.getElementById('qe-name').value.trim();
if(!newName)return showToast('상품명을 입력해 주세요.','warning');
p.name=newName;
p.subtitle=document.getElementById('qe-subtitle').value.trim();
p.itemCode=document.getElementById('qe-item-code').value.trim()||newName;
p.bomCode=document.getElementById('qe-bom-code').value.trim();
if(p.nDelivery)p.nDelivery.bomCode=p.bomCode;
p.barcode=document.getElementById('qe-barcode').value.trim();
p.category=document.getElementById('qe-category').value;
p.thumbImg=document.getElementById('qe-thumb-url').value.trim()||p.thumbImg;
p.salesUrl=document.getElementById('qe-sales-url').value.trim();
p.isSoldOut=Boolean(document.getElementById('qe-is-sold-out')?.checked);
}else if(section==='purchase'){
p.purchasePrice=Math.max(0,Number(document.getElementById('qe-purchase-price').value)||0);
p.groupBuyPurchasePrice=Math.max(0,Number(document.getElementById('qe-group-purchase-price').value)||0);
p.closedMallPurchasePrice=Math.max(0,Number(document.getElementById('qe-closed-purchase-price')?.value)||0);
}else if(section==='ecommerce'){
if(!p.ecommercePrices)p.ecommercePrices={};
p.ecommercePrices.consumer=Math.max(0,Number(document.getElementById('qe-price-consumer').value)||0);
p.ecommercePrices.regular=Math.max(0,Number(document.getElementById('qe-price-regular').value)||0);
p.ecommercePrices.event=parseEcommercePriceValue(document.getElementById('qe-price-event').value);
p.ecommercePrices.special=parseEcommercePriceValue(document.getElementById('qe-price-special').value);
}else if(section==='ndelivery'){
if(!p.nDelivery)p.nDelivery={};
p.nDelivery.enabled=document.getElementById('qe-is-ndelivery').checked;
p.useStock=p.nDelivery.enabled;
if(!p.nDelivery.enabled)selectedNDeliveryIds.delete(p.id);
p.currentStock=Math.max(0,Number(document.getElementById('qe-stock').value)||0);
p.weeklySales=Math.max(0,Number(document.getElementById('qe-weekly-sales').value)||0);
p.bomCode=document.getElementById('qe-nd-bom').value.trim();
p.nDelivery.bomCode=p.bomCode;
p.nDelivery.unitsPerPallet=Math.max(1,Number(document.getElementById('qe-units-per-pallet').value)||1);
p.nDelivery.unitsPerBox=Math.max(1,Number(document.getElementById('qe-units-per-box').value)||1);
p.nDelivery.leadTimeDays=Math.max(0,Number(document.getElementById('qe-lead-time').value)||0);
p.nDelivery.purchasePrice=Math.max(0,Number(document.getElementById('qe-nd-purchase-price')?.value)||0);
p.nDeliveryPurchasePrice=p.nDelivery.purchasePrice;
p.nDelivery.boxWidthCm=Number(document.getElementById('qe-box-width').value)||0;
p.nDelivery.boxLengthCm=Number(document.getElementById('qe-box-length').value)||0;
p.nDelivery.boxHeightCm=Number(document.getElementById('qe-box-height').value)||0;
p.nDelivery.boxCbm=Number((Number(document.getElementById('qe-box-cbm').value)||calcBoxCbm(p.nDelivery.boxWidthCm,p.nDelivery.boxLengthCm,p.nDelivery.boxHeightCm)).toFixed(4));
p.nDelivery.boxWeightG=Number(document.getElementById('qe-box-weight-g').value)||0;
}else if(section==='memo'){
p.memo=document.getElementById('qe-memo').value.trim();
}else if(section==='vendors'){
const oldById=new Map();
const oldNameCounts=new Map();
const oldByUniqueName=new Map();
(p.vendors||[]).forEach(v=>{
if(v.id)oldById.set(String(v.id),v);
const vn=String(v.name||'').trim();
if(vn){oldNameCounts.set(vn,(oldNameCounts.get(vn)||0)+1);oldByUniqueName.set(vn,v);}
});
const nowStr=nowDateTimeStr();
if(!p.priceHistory)p.priceHistory=[];
const nextVendors=[];
document.querySelectorAll('.qe-vendor-row').forEach((row,idx)=>{
const vName=row.querySelector('.qe-v-name').value.trim();
const vPrice=Number(row.querySelector('.qe-v-price').value)||0;
const vNote=row.querySelector('.qe-v-note').value.trim();
const rowId=row.dataset.vendorId||('v-'+Date.now()+'-'+idx);
if(vName){
nextVendors.push({id:rowId,name:vName,supplyPrice:vPrice,note:vNote});
let prev=oldById.get(String(rowId));
if(!prev&&oldNameCounts.get(vName)===1)prev=oldByUniqueName.get(vName);
if(prev&&Number(prev.supplyPrice)!==vPrice){
p.priceHistory.unshift({
date:nowStr,
vendorName:vName,
oldPrice:Number(prev.supplyPrice)||0,
newPrice:vPrice,
note:vNote||'뷰어 빠른 수정에서 공급가 변경'
});
}
}
});
p.vendors=nextVendors;
syncVendorDirectoryFromProducts();
}else if(section==='specs'){
const nextSpecs={};
document.querySelectorAll('.qe-spec-row').forEach(row=>{
const k=row.querySelector('.qe-s-key').value.trim();
const v=row.querySelector('.qe-s-val').value.trim();
if(k)nextSpecs[k]=v;
});
p.specs=nextSpecs;
}
saveToStorage();
closeModal();
refreshAllViews();
if(activeManagerProductId===p.id)loadProductIntoManager(p.id);
showToast(`'${p.name}' 정보가 팝업에서 즉시 수정되었습니다!`);
}
function copySpecsToClipboard(prodId){
const p=products.find(item=>item.id===prodId);
if(!p)return;
const bom=getProductBomCode(p);
let text=`[${p.name} (${p.subtitle||''}) 상품 정보 요약]\n`;
text+=`- 품목코드(ERP): ${p.itemCode||'-'} / BOM코드: ${bom||'-'} / 바코드: ${p.barcode||'-'}\n`;
text+=`- 이커머스 Price: 소비자가 ${formatEcommercePriceDisplay(p.ecommercePrices?.consumer)} / 상시가 ${formatEcommercePriceDisplay(p.ecommercePrices?.regular)} / 행사가 ${formatEcommercePriceDisplay(p.ecommercePrices?.event)} / 특별행사가 ${formatEcommercePriceDisplay(p.ecommercePrices?.special)}\n`;
Object.entries(p.specs||{}).forEach(([k,v])=>{text+=`- ${k}: ${v}\n`;});
if(p.memo)text+=`- 비고: ${p.memo}\n`;
copyTextToClipboard(text,'상품 제원 및 이커머스 Price 정보가 클립보드에 복사되었습니다!');
}
function getManagerFormSnapshot(){
const container=document.getElementById('manager-editor-container');
if(!container)return'';
const parts=[];
container.querySelectorAll('input, select, textarea').forEach(el=>{
if(el.id==='editor-template-select'||el.id==='edit-ndelivery-barcode-display')return;
if(el.type ==='checkbox')parts.push(`${el.id}:${el.checked}`);
else parts.push(`${el.id||el.className}:${el.value}`);
});
return parts.join('|');
}
function markManagerDirty(forceClean=null){
if(forceClean===false){
lastSavedFormSnapshot=getManagerFormSnapshot();
isManagerDirty=false;
}else{
const currentSnap=getManagerFormSnapshot();
isManagerDirty=(currentSnap!==lastSavedFormSnapshot);
}
const badge=document.getElementById('manager-dirty-badge');
if(badge){
if(isManagerDirty)badge.classList.remove('hidden');
else badge.classList.add('hidden');
}
}
function requestSwitchManagerProduct(targetProdId){
markManagerDirty();
if(isManagerDirty){
const bodyHtml=`<p class="text-sm text-slate-700">현재 편집 중인 상품에 <strong>저장하지 않은 변경사항</strong>이 있습니다. 저장하고 이동하시겠습니까?</p>`;
const footerHtml=`
<button onclick="closeModal()" class="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">취소</button> <button onclick="closeModal(); markManagerDirty(false); ${targetProdId?`loadProductIntoManager('${targetProdId}')` :'startNewProductInManager()'}" class="bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold">저장 안 하고 이동</button> <button onclick="closeModal(); if(saveProductFromManager()){ ${targetProdId?`loadProductIntoManager('${targetProdId}')` :'startNewProductInManager()'} }" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">저장 후 이동</button>
`;
openModal('<i class="fa-solid fa-triangle-exclamation text-amber-500 mr-1.5"></i> 미저장 변경사항 확인',bodyHtml,footerHtml);
return;
}
if(targetProdId)loadProductIntoManager(targetProdId);
else startNewProductInManager();
}
function getSoldOutBadgeHtml(product){return product&&product.isSoldOut?`<span class="ui-status-pill font-extrabold bg-rose-100 text-rose-700 border border-rose-200">품절</span>`:'';}
function getSoldOutNameClass(product){return product&&product.isSoldOut?'text-slate-400':'text-slate-900';}
function renderManagerList(){
const container=document.getElementById('manager-product-list');
if(!container)return;
const q=(document.getElementById('manager-search-input')?.value||'').trim().toLowerCase();
const favOnly=document.getElementById('manager-filter-favorite')?.checked||false;
const list=products.filter(p=>{
if(favOnly&&!p.isFavorite)return false;
if(q){
const bom=getProductBomCode(p);
return[p.name,p.subtitle,p.itemCode,bom,p.barcode,p.category].some(f=>String(f||'').toLowerCase().includes(q));
}
return true;
});
if(list.length===0){
container.innerHTML=products.length===0?`<div class="p-7 text-center bg-white rounded-2xl border border-dashed border-indigo-300"><div class="text-2xl text-indigo-500 mb-2"><i class="fa-solid fa-circle-plus"></i></div><p class="text-sm font-extrabold text-slate-800">첫 상품을 등록해 시작하세요</p><p class="text-xs text-slate-500 mt-1">상품 정보와 가격, 거래처를 한곳에서 관리할 수 있습니다.</p><button onclick="requestSwitchManagerProduct(null)" class="mt-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold">신규 상품 등록</button></div>`:`<div class="p-6 text-center text-xs text-slate-400">조건에 일치하는 상품이 없습니다.</div>`;
return;
}
container.innerHTML=list.map(p=>{
const isSelected=p.id===activeManagerProductId;
const catStyle=getCategoryStyle(p.category);
const regPrice=p.ecommercePrices?.regular||0;
return`
<div onclick="requestSwitchManagerProduct('${p.id}')" data-selected-card="${isSelected?'1':'0'}" class="v3-product-card p-3 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2"> <div class="flex items-center gap-2.5 min-w-0 flex-1"> <img ${productSaleAttrs(p)} data-beurer-thumb decoding="async" src="${esc(p.thumbImg)||'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2280%22%20height%3D%2280%22%20viewBox%3D%220%200%2080%2080%22%3E%3Cpath%20fill%3D%22%238594a0%22%20d%3D%22M22%2032l18-10%2018%2010v19L40%2061%2022%2051z%22%2F%3E%3Cpath%20fill%3D%22%23b2c0cb%22%20d%3D%22M22%2032l18-10%2018%2010-18%2010z%22%2F%3E%3Cpath%20fill%3D%22%236b7b8a%22%20d%3D%22M40%2042l18-10v19L40%2061z%22%2F%3E%3Cpath%20fill%3D%22%23e7eef4%22%20d%3D%22M30%2027l4-2%2018%2010v8l-4%202v-8z%22%2F%3E%3C%2Fsvg%3E' }" class="v3-img-self-white w-11 h-11 rounded-lg border border-slate-200 object-contain bg-white flex-shrink-0"> <div class="min-w-0 flex-1"> <div class="flex items-center gap-1 flex-wrap"> ${getSoldOutBadgeHtml(p)}${window.renderSigCatBadge(p.category)}
${p.nDelivery?.enabled?`<span class="ui-status-pill font-bold bg-emerald-100 text-emerald-800">N배송</span>`:''}
</div> <h4 class="text-xs font-bold ${getSoldOutNameClass(p)} truncate mt-0.5">${esc(p.name)}</h4> <p class="text-[11px] text-slate-500 truncate mt-0.5">${esc(p.subtitle||'-')}</p> <div class="text-[10px] text-slate-500 mt-0.5">상시가(VAT포함) <strong class="text-sky-700">${formatEcommercePriceDisplay(regPrice)}</strong></div> </div> </div> <div class="flex items-center gap-1 flex-shrink-0"> <button type="button" onclick="toggleFavoriteProduct(event, '${p.id}')" class="ui-icon-btn rounded hover:bg-amber-50"> <i class="${p.isFavorite?'fa-solid fa-star text-amber-400':'fa-regular fa-star text-slate-300'} text-xs"></i> </button> <i class="fa-solid fa-chevron-right text-xs ${isSelected?'text-indigo-600':'text-slate-300'}"></i> </div> </div>
`;
}).join('');
}
