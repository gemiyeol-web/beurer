function toggleManagerNDeliveryDimming(isChecked){
const useStockEl=document.getElementById('edit-use-stock');
if(useStockEl)useStockEl.checked=isChecked;
const sectionEl=document.getElementById('manager-ndelivery-section');
const fieldsEl=document.getElementById('manager-ndelivery-fields');
const badgeEl=document.getElementById('manager-ndelivery-disabled-badge');
if(isChecked){
if(sectionEl){
sectionEl.classList.remove('ndelivery-disabled-box','bg-slate-800/15','border-slate-400');
sectionEl.classList.add('bg-emerald-50/40','border-emerald-200/90');
}
if(fieldsEl){
fieldsEl.classList.remove('opacity-40','pointer-events-none','select-none');
}
if(badgeEl)badgeEl.classList.add('hidden');
}else{
if(sectionEl){
sectionEl.classList.remove('bg-emerald-50/40','border-emerald-200/90');
sectionEl.classList.add('ndelivery-disabled-box','bg-slate-800/15','border-slate-400');
}
if(fieldsEl){
fieldsEl.classList.add('opacity-40','pointer-events-none','select-none');
}
if(badgeEl)badgeEl.classList.remove('hidden');
}
}
function syncNDeliveryBarcodeDisplay(){
const bc=document.getElementById('edit-barcode')?.value||'';
const disp=document.getElementById('edit-ndelivery-barcode-display');
if(disp)disp.value=bc?`${bc} (단품 바코드와 동일 적용)` :'단품 바코드 입력 시 자동 연동';
}
function autoCalcEditorCbm(){
const w=Number(document.getElementById('edit-box-width')?.value)||0;
const l=Number(document.getElementById('edit-box-length')?.value)||0;
const h=Number(document.getElementById('edit-box-height')?.value)||0;
const cbmInput=document.getElementById('edit-box-cbm');
if(cbmInput)cbmInput.value=calcBoxCbm(w,l,h);
}
function updateEditorPurchaseVatPreview(){
const genVal=Number(document.getElementById('edit-purchase-price')?.value)||0;
const grpVal=Number(document.getElementById('edit-group-purchase-price')?.value)||0;
const clsVal=Number(document.getElementById('edit-closed-mall-purchase-price')?.value)||0;
const pEl=document.getElementById('preview-vat-purchase');
const gEl=document.getElementById('preview-vat-group-purchase');
const cEl=document.getElementById('preview-vat-closed-purchase');
if(pEl)pEl.textContent=`VAT포함 환산: ₩${Math.round(genVal*1.1).toLocaleString()}`;
if(gEl)gEl.textContent=`VAT포함 환산: ₩${Math.round(grpVal*1.1).toLocaleString()} (일반대비 ${(grpVal-genVal).toLocaleString()}원)`;
if(cEl)cEl.textContent=`VAT포함 환산: ₩${Math.round(clsVal*1.1).toLocaleString()} (일반대비 ${(clsVal-genVal).toLocaleString()}원)`;
}
function loadProductIntoManager(prodId){
const p=products.find(item=>item.id===prodId);
if(!p)return;
activeManagerProductId=p.id;
activeViewerProductId=p.id;
renderManagerList();
document.getElementById('manager-mode-badge').textContent='기존 상품 수정 모드';
document.getElementById('manager-mode-badge').className='ui-status-pill font-bold bg-indigo-600 text-white';
document.getElementById('manager-form-title').textContent=`${p.name} 편집`;
document.getElementById('btn-clone-product').classList.remove('hidden');
document.getElementById('btn-delete-product').classList.remove('hidden');
document.getElementById('edit-product-id').value=p.id;
document.getElementById('edit-is-favorite').checked=Boolean(p.isFavorite);
document.getElementById('edit-is-sold-out').checked=Boolean(p.isSoldOut);
document.getElementById('edit-name').value=p.name||'';
document.getElementById('edit-subtitle').value=p.subtitle||'';
document.getElementById('edit-item-code').value=p.itemCode||'';
document.getElementById('edit-barcode').value=p.barcode||'';
syncNDeliveryBarcodeDisplay();
document.getElementById('edit-category').value=p.category||categories[0];
document.getElementById('edit-sales-url').value=p.salesUrl||'';
document.getElementById('edit-thumb-url').value=p.thumbImg||'';
updateThumbPreviewFromUrl();
document.getElementById('edit-purchase-price').value=p.purchasePrice||0;
document.getElementById('edit-group-purchase-price').value=p.groupBuyPurchasePrice||0;
const closedInput=document.getElementById('edit-closed-mall-purchase-price');
if(closedInput)closedInput.value=p.closedMallPurchasePrice??p.groupBuyPurchasePrice??0;
updateEditorPurchaseVatPreview();
document.getElementById('edit-price-consumer').value=p.ecommercePrices?.consumer??0;
document.getElementById('edit-price-regular').value=p.ecommercePrices?.regular??0;
document.getElementById('edit-price-event').value=p.ecommercePrices?.event??0;
document.getElementById('edit-price-special').value=p.ecommercePrices?.special??0;
const nd=p.nDelivery||{};
const isNdEnabled=nd.enabled??true;
document.getElementById('edit-is-ndelivery').checked=isNdEnabled;
document.getElementById('edit-use-stock').checked=isNdEnabled;
toggleManagerNDeliveryDimming(isNdEnabled);
document.getElementById('edit-stock').value=p.currentStock||0;
document.getElementById('edit-weekly-sales').value=p.weeklySales||0;
document.getElementById('edit-ndelivery-purchase-price').value=Number(nd.purchasePrice??p.nDeliveryPurchasePrice??0);
document.getElementById('edit-bom-code').value=getProductBomCode(p);
document.getElementById('edit-units-per-box').value=nd.unitsPerBox||6;
document.getElementById('edit-units-per-pallet').value=nd.unitsPerPallet||144;
document.getElementById('edit-box-width').value=nd.boxWidthCm??52;
document.getElementById('edit-box-length').value=nd.boxLengthCm??42;
document.getElementById('edit-box-height').value=nd.boxHeightCm??38;
const loadedCbm=calcBoxCbm(nd.boxWidthCm??52,nd.boxLengthCm??42,nd.boxHeightCm??38)||(Number(nd.boxCbm)>10?Number((Number(nd.boxCbm)/1000000).toFixed(4)):Number(nd.boxCbm)||0);
document.getElementById('edit-box-cbm').value=loadedCbm;
document.getElementById('edit-box-weight-g').value=nd.boxWeightG??5400;
document.getElementById('edit-lead-time').value=nd.leadTimeDays??0;
document.getElementById('edit-memo').value=p.memo||'';
const vList=document.getElementById('editor-vendors-list');
vList.innerHTML='';
(p.vendors||[]).forEach(v=>addVendorRowInEditor(v.name,v.supplyPrice,v.note,v.id));
currentEditorPriceHistory=JSON.parse(JSON.stringify(p.priceHistory||[]));
const sList=document.getElementById('editor-specs-list');
sList.innerHTML='';
Object.entries(p.specs||{}).forEach(([k,v])=>addSpecRowInEditor(k,v));
markManagerDirty(false);
}
function startNewProductInManager(){
activeManagerProductId=null;
renderManagerList();
document.getElementById('manager-mode-badge').textContent='신규 상품 등록 모드';
document.getElementById('manager-mode-badge').className='ui-status-pill font-bold bg-amber-500 text-slate-950';
document.getElementById('manager-form-title').textContent='새 보이러 상품 등록';
document.getElementById('btn-clone-product').classList.add('hidden');
document.getElementById('btn-delete-product').classList.add('hidden');
document.getElementById('edit-product-id').value='';
document.getElementById('edit-is-favorite').checked=false;
document.getElementById('edit-is-sold-out').checked=false;
document.getElementById('edit-name').value='';
document.getElementById('edit-subtitle').value='';
document.getElementById('edit-item-code').value='[보이러]신상품_'+Math.floor(100+Math.random()*900);
document.getElementById('edit-bom-code').value='';
document.getElementById('edit-barcode').value='4211125'+Math.floor(100000+Math.random()*900000);
syncNDeliveryBarcodeDisplay();
document.getElementById('edit-category').value=categories[0]||'전기요/워머';
document.getElementById('edit-sales-url').value='https://smartstore.naver.com/';
document.getElementById('edit-thumb-url').value=createProductSvgDataUri('보이러 신상품','이미지 URL 입력 가능','#f8fafc','#4f46e5','NEW');
updateThumbPreviewFromUrl();
document.getElementById('edit-purchase-price').value=38000;
document.getElementById('edit-group-purchase-price').value=34000;
const closedInput=document.getElementById('edit-closed-mall-purchase-price');
if(closedInput)closedInput.value=33000;
updateEditorPurchaseVatPreview();
document.getElementById('edit-price-consumer').value=99000;
document.getElementById('edit-price-regular').value=79000;
document.getElementById('edit-price-event').value=69000;
document.getElementById('edit-price-special').value=59000;
document.getElementById('edit-is-ndelivery').checked=true;
document.getElementById('edit-use-stock').checked=true;
toggleManagerNDeliveryDimming(true);
document.getElementById('edit-stock').value=100;
document.getElementById('edit-weekly-sales').value=21;
document.getElementById('edit-ndelivery-purchase-price').value=0;
document.getElementById('edit-units-per-box').value=6;
document.getElementById('edit-units-per-pallet').value=144;
document.getElementById('edit-box-width').value=50;
document.getElementById('edit-box-length').value=40;
document.getElementById('edit-box-height').value=35;
autoCalcEditorCbm();
document.getElementById('edit-box-weight-g').value=5000;
document.getElementById('edit-lead-time').value=0;
document.getElementById('edit-memo').value='';
document.getElementById('editor-vendors-list').innerHTML='';
addVendorRowInEditor('네이버 스마트스토어 (직영)',69000,'기본 입점가');
currentEditorPriceHistory=[];
document.getElementById('editor-specs-list').innerHTML='';
const firstTmpl=Object.keys(specTemplates)[0];
if(firstTmpl)specTemplates[firstTmpl].forEach(k=>addSpecRowInEditor(k,''));
markManagerDirty(false);
showToast('새 상품 등록 양식이 준비되었습니다.');
}
function cloneCurrentProduct(){
const curId=document.getElementById('edit-product-id').value;
const orig=products.find(p=>p.id===curId);
if(!orig)return;
const cloned=JSON.parse(JSON.stringify(orig));
cloned.id='prod-'+Date.now();
cloned.name=orig.name+' (복사본)';
cloned.itemCode=(orig.itemCode||'[보이러]상품')+'_COPY';
const origBarcode=String(orig.barcode||'').trim();
if(!origBarcode){
cloned.barcode='';
}else if(/^\d+$/.test(origBarcode)){
cloned.barcode=(BigInt(origBarcode)+1n).toString().padStart(origBarcode.length,'0');
}else{
cloned.barcode=origBarcode+'_COPY';
}
products.unshift(cloned);
saveToStorage();
refreshAllViews();
loadProductIntoManager(cloned.id);
showToast(`'${orig.name}' 상품이 복사되었습니다!`);
}
function updateThumbPreviewFromUrl(){
const url=document.getElementById('edit-thumb-url').value.trim();
const img=document.getElementById('preview-thumb-img');
img.src=url||createProductSvgDataUri('미리보기','','#f1f5f9','#64748b','IMG');
}
function addVendorRowInEditor(name='',supplyPrice='',note='',rowId=''){
const container=document.getElementById('editor-vendors-list');
const row=document.createElement('div');
row.dataset.vendorId=rowId||('v-'+Date.now()+'-'+Math.floor(Math.random()*100000));
row.className='grid grid-cols-12 gap-2 items-center vendor-editor-row bg-white p-2 rounded-xl border border-slate-200';
const vendorOptions=getAllUniqueVendorNames();
const datalistId='vendor-dl-'+Math.floor(Math.random()*100000);
row.innerHTML=`
<div class="col-span-4 relative"> <input type="text" list="${datalistId}" placeholder="거래처명 선택/입력" value="${esc(name)}" class="vendor-name-input w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold focus:bg-white focus:border-indigo-500"> <datalist id="${datalistId}">
${vendorOptions.map(vn=>`<option value="${esc(vn)}"></option>`).join('')}
</datalist> </div> <input type="number" placeholder="공급가(VAT포함, 원)" value="${supplyPrice}" class="vendor-price-input col-span-3 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-indigo-700 focus:bg-white focus:border-indigo-500"> <input type="text" placeholder="비고/단가 설명 (마우스오버 시 표시)" value="${esc(note)}" class="vendor-note-input col-span-3 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-indigo-500"> <div class="col-span-2 flex items-center justify-end gap-1"> <button type="button" onclick="saveSection3VendorsOnly()" title="이 거래처 공급가 즉시 저장" class="ui-micro-btn bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 font-bold transition">
저장
</button> <button type="button" onclick="this.closest('.vendor-editor-row').remove(); markManagerDirty();" title="거래처 행 삭제" class="ui-micro-btn bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold transition">
삭제
</button> </div>
`;
container.appendChild(row);
}
