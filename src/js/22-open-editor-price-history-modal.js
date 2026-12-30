function openEditorPriceHistoryModal(){
const editId=document.getElementById('edit-product-id')?.value||activeManagerProductId;
if(editId&&products.some(p=>p.id===editId)){
openPriceHistoryManageModal(editId);
return;
}
openPriceHistoryManageModal(null);
}
function openPriceHistoryManageModal(prodId,focusIdx=null){
const p=prodId?products.find(item=>item.id===prodId):null;
const list=p?(p.priceHistory||[]):(currentEditorPriceHistory||[]);
const prodTitle=p?p.name:'현재 편집 상품';
const rowsHtml=list.length===0
?`<div class="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200">저장된 거래처 공급가 변동 내역이 없습니다.</div>`
:list.map((h,idx)=>`
<div id="ph-edit-row-${idx}" class="p-3.5 rounded-xl border transition space-y-2 text-xs ${focusIdx===idx?'bg-indigo-50/70 border-indigo-400 ring-2 ring-indigo-500/20':'bg-slate-50 border-slate-200'}"> <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"> <div class="sm:col-span-4"> <label class="block text-[10px] font-bold text-slate-500 mb-0.5">거래처명</label> <input type="text" id="ph-vname-${idx}" value="${esc(h.vendorName||'')}" class="w-full px-2.5 py-1 bg-white border border-slate-300 rounded-lg font-bold text-slate-900"> </div> <div class="sm:col-span-3"> <label class="block text-[10px] font-bold text-slate-500 mb-0.5">변동 일시</label> <input type="text" id="ph-date-${idx}" value="${esc(h.date||'')}" class="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-mono text-[11px] text-slate-700"> </div> <div class="sm:col-span-2"> <label class="block text-[10px] font-bold text-slate-500 mb-0.5">이전 공급가</label> <input type="number" id="ph-old-${idx}" value="${Number(h.oldPrice)||0}" class="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-bold text-slate-600 text-right"> </div> <div class="sm:col-span-3"> <label class="block text-[10px] font-bold text-indigo-700 mb-0.5">변경 공급가</label> <input type="number" id="ph-new-${idx}" value="${Number(h.newPrice)||0}" class="w-full px-2.5 py-1 bg-white border border-indigo-300 rounded-lg font-extrabold text-indigo-800 text-right"> </div> </div> <div class="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 pt-1"> <div class="flex-1 min-w-[180px] flex items-center gap-1.5"> <span class="text-[10px] font-bold text-slate-500 whitespace-nowrap">비고:</span> <input type="text" id="ph-note-${idx}" value="${esc(h.note||'')}" placeholder="변동 사유 또는 비고 메모" class="w-full px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs text-slate-700"> </div> <div class="flex items-center gap-1 flex-shrink-0"> <button type="button" onclick="savePriceHistoryItemEdit('${escJs(prodId||'')}', ${idx})" class="ui-micro-btn bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition"> <i class="fa-solid fa-check"></i> 수정저장
</button> <button type="button" onclick="deletePriceHistoryItem('${escJs(prodId||'')}', ${idx}, true)" class="ui-micro-btn bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 font-bold transition"> <i class="fa-solid fa-trash-can"></i> 삭제
</button> </div> </div> </div>
`).join('');
const bodyHtml=`
<div class="space-y-3 text-xs"> <div class="flex items-center justify-between flex-wrap gap-2 bg-indigo-50/70 p-3 rounded-xl border border-indigo-200"> <div> <strong class="text-indigo-950 font-extrabold text-sm">${esc(prodTitle)}</strong> <p class="text-[11px] text-indigo-800 mt-0.5">저장된 거래처 공급가 변동 내역을 직접 수정하거나 불필요한 기록을 삭제할 수 있습니다.</p> </div>
${list.length>0?`<button data-desk-reset="data" title="전체 내역 비우기" type="button" onclick="confirmResetAction('priceHistoryProduct', '${escJs(prodId||'')}')" class="bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-2xs">데이터 초기화</button>` :''}
</div> <div class="space-y-2.5 max-h-96 overflow-y-auto pr-1">${rowsHtml}</div> </div>
`;
openModal('<i class="fa-solid fa-clock-rotate-left text-indigo-600 mr-1.5"></i> 거래처 공급가 변동 내역 수정 · 삭제 관리',bodyHtml);
}
function savePriceHistoryItemEdit(prodId,idx){
const p=prodId?products.find(item=>item.id===prodId):null;
const list=p?(p.priceHistory=p.priceHistory||[]):currentEditorPriceHistory;
if(!list||!list[idx])return;
const vName=document.getElementById(`ph-vname-${idx}`)?.value.trim()||list[idx].vendorName;
const dateStr=document.getElementById(`ph-date-${idx}`)?.value.trim()||list[idx].date;
const oldP=Number(document.getElementById(`ph-old-${idx}`)?.value)||0;
const newP=Number(document.getElementById(`ph-new-${idx}`)?.value)||0;
const noteStr=document.getElementById(`ph-note-${idx}`)?.value.trim()||'';
list[idx]={
vendorName:vName,
date:dateStr,
oldPrice:oldP,
newPrice:newP,
note:noteStr
};
if(p&&activeManagerProductId===p.id){
currentEditorPriceHistory=JSON.parse(JSON.stringify(p.priceHistory));
}
saveToStorage();
refreshAllViews();
openPriceHistoryManageModal(prodId,idx);
showToast(`'${vName}' 공급가 변동 내역이 수정되었습니다.`);
}
function deletePriceHistoryItem(prodId,idx,reopenModal=false){
const p=prodId?products.find(item=>item.id===prodId):null;
const list=p?(p.priceHistory=p.priceHistory||[]):currentEditorPriceHistory;
if(!list||idx<0||idx >= list.length)return;
const removed=list.splice(idx,1)[0];
if(p&&activeManagerProductId===p.id){
currentEditorPriceHistory=JSON.parse(JSON.stringify(p.priceHistory));
}
saveToStorage();
refreshAllViews();
if(reopenModal){
openPriceHistoryManageModal(prodId);
}
showToast(`'${removed?.vendorName||'거래처'}' 변동 내역이 삭제되었습니다.`,'info');
}
function clearAllPriceHistoryForProduct(prodId){
const p=prodId?products.find(item=>item.id===prodId):null;
if(p)p.priceHistory=[];
if(!p||activeManagerProductId===p.id)currentEditorPriceHistory=[];
saveToStorage();
refreshAllViews();
openPriceHistoryManageModal(prodId);
showToast('해당 상품의 공급가 변동 내역이 모두 삭제되었습니다.','info');
}
function addSpecRowInEditor(key='',val=''){
const container=document.getElementById('editor-specs-list');
const row=document.createElement('div');
row.className='flex items-center gap-2 spec-editor-row';
row.innerHTML=`
<input type="text" placeholder="스펙 항목명" value="${esc(key)}" class="spec-key-input w-1/3 px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-indigo-500"> <input type="text" placeholder="스펙 상세 내용" value="${esc(val)}" class="spec-val-input flex-1 px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500"> <button type="button" onclick="this.parentElement.remove(); markManagerDirty();" class="ui-close-btn text-slate-400 hover:text-rose-600 transition"> <i class="fa-solid fa-xmark"></i> </button>
`;
container.appendChild(row);
}
function saveProductFromManager(){
const editId=document.getElementById('edit-product-id').value;
const name=document.getElementById('edit-name').value.trim();
if(!name){showToast('상품명을 입력해 주세요.','warning');return false;}
const specsObj={};
document.querySelectorAll('.spec-editor-row').forEach(row=>{
const k=row.querySelector('.spec-key-input').value.trim();
const v=row.querySelector('.spec-val-input').value.trim();
if(k)specsObj[k]=v;
});
const newVendors=[];
const existingProd=products.find(p=>p.id===editId);
const oldById=new Map();
const oldNameCounts=new Map();
const oldByUniqueName=new Map();
if(existingProd&&existingProd.vendors){
existingProd.vendors.forEach(v=>{
if(v.id)oldById.set(String(v.id),v);
const vn=String(v.name||'').trim();
if(vn){oldNameCounts.set(vn,(oldNameCounts.get(vn)||0)+1);oldByUniqueName.set(vn,v);}
});
}
const nowStr=nowDateTimeStr();
const updatedHistory=existingProd?[...(existingProd.priceHistory||[])]:[...currentEditorPriceHistory];
document.querySelectorAll('.vendor-editor-row').forEach((row,idx)=>{
const vName=row.querySelector('.vendor-name-input').value.trim();
const vPrice=Number(row.querySelector('.vendor-price-input').value)||0;
const vNote=row.querySelector('.vendor-note-input').value.trim();
const rowId=row.dataset.vendorId||('v-'+Date.now()+'-'+idx);
if(vName){
newVendors.push({id:rowId,name:vName,supplyPrice:vPrice,note:vNote});
let prev=oldById.get(String(rowId));
if(!prev&&oldNameCounts.get(vName)===1)prev=oldByUniqueName.get(vName);
if(prev&&Number(prev.supplyPrice)!==vPrice){
updatedHistory.unshift({
date:nowStr,
vendorName:vName,
oldPrice:Number(prev.supplyPrice)||0,
newPrice:vPrice,
note:vNote||'상품 관리 탭에서 공급가 변경'
});
}
}
});
const isNdEnabled=document.getElementById('edit-is-ndelivery').checked;
const bomVal=document.getElementById('edit-bom-code').value.trim();
const productData={
id:editId||('prod-'+Date.now()),
name,
subtitle:document.getElementById('edit-subtitle').value.trim(),
itemCode:document.getElementById('edit-item-code').value.trim()||name,
bomCode:bomVal,
barcode:document.getElementById('edit-barcode').value.trim(),
category:document.getElementById('edit-category').value,
isFavorite:document.getElementById('edit-is-favorite').checked,
isSoldOut:document.getElementById('edit-is-sold-out').checked,
salesUrl:document.getElementById('edit-sales-url').value.trim(),
thumbImg:document.getElementById('edit-thumb-url').value.trim()||createProductSvgDataUri(name,'','#f8fafc','#c8102e','BEURER'),
purchasePrice:Number(document.getElementById('edit-purchase-price').value)||0,
groupBuyPurchasePrice:Number(document.getElementById('edit-group-purchase-price').value)||0,
closedMallPurchasePrice:Number(document.getElementById('edit-closed-mall-purchase-price')?.value)||0,
ecommercePrices:{
consumer:Number(document.getElementById('edit-price-consumer').value)||0,
regular:Number(document.getElementById('edit-price-regular').value)||0,
event:parseEcommercePriceValue(document.getElementById('edit-price-event').value),
special:parseEcommercePriceValue(document.getElementById('edit-price-special').value)
},
useStock:isNdEnabled,
currentStock:Number(document.getElementById('edit-stock').value)||0,
weeklySales:Number(document.getElementById('edit-weekly-sales').value)||0,
ndChecks:existingProd?.ndChecks,
memo:document.getElementById('edit-memo').value.trim(),
nDeliveryPurchasePrice:Math.max(0,Number(document.getElementById('edit-ndelivery-purchase-price')?.value)||0),
nDelivery:{
enabled:isNdEnabled,
bomCode:bomVal,
purchasePrice:Math.max(0,Number(document.getElementById('edit-ndelivery-purchase-price')?.value)||0),
unitsPerBox:Math.max(1,Number(document.getElementById('edit-units-per-box').value)||1),
unitsPerPallet:Math.max(1,Number(document.getElementById('edit-units-per-pallet').value)||1),
boxWidthCm:Number(document.getElementById('edit-box-width').value)||0,
boxLengthCm:Number(document.getElementById('edit-box-length').value)||0,
boxHeightCm:Number(document.getElementById('edit-box-height').value)||0,
boxCbm:Number((Number(document.getElementById('edit-box-cbm').value)||calcBoxCbm(document.getElementById('edit-box-width').value,document.getElementById('edit-box-length').value,document.getElementById('edit-box-height').value)).toFixed(4)),
boxWeightG:Number(document.getElementById('edit-box-weight-g').value)||0,
leadTimeDays:Math.max(0,Number(document.getElementById('edit-lead-time').value)||0),
confirmedOrderQty:existingProd?.nDelivery?.confirmedOrderQty??null,
orderPallets:existingProd?.nDelivery?.orderPallets??null
},
vendors:newVendors,
priceHistory:updatedHistory,
specs:specsObj
};
if(!isNdEnabled)selectedNDeliveryIds.delete(productData.id);
if(editId){
const idx=products.findIndex(p=>p.id===editId);
if(idx>-1)products[idx]=productData;
showToast(`'${name}' 상품 정보가 저장되었습니다.`);
}else{
products.unshift(productData);
compareIds.add(productData.id);
showToast(`'${name}' 신규 상품이 등록되었습니다!`);
}
syncVendorDirectoryFromProducts();
activeViewerProductId=productData.id;
activeManagerProductId=productData.id;
saveToStorage();
refreshAllViews();
loadProductIntoManager(productData.id);
markManagerDirty(false);
return true;
}
