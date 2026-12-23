function onCustomVendorNameInput(val){
selectedPoVendor=val.trim();
poActiveVendorNoteFilter='';
saveCartStatesToStorage();

renderPoCartTable();
renderPoVendorChips();
renderPoProductPicker();
}
function addAllRecommendedVendorItemsToPo(){
let count=0;
products.forEach(p=>{
if((p.vendors||[]).some(v=>isVendorNameMatch(v.name,selectedPoVendor))&&poCart[p.id]=== undefined){
const boxQty=Math.max(1,Number(p.nDelivery?.unitsPerBox)||6);
poCart[p.id]=boxQty*5;
count++;
}
});
saveCartStatesToStorage();
updatePoBadge();
renderVendorPoTab();
showToast(`'${selectedPoVendor}' 추천 품목(${count}종)이 발주서에 추가되었습니다.`);
}
function togglePoProduct(prodId){
const p=products.find(item=>item.id===prodId);
if(!p)return;
if(poCart[prodId]!== undefined){
delete poCart[prodId];
}else{
const boxQty=Math.max(1,Number(p.nDelivery?.unitsPerBox)||6);
poCart[prodId]=boxQty*5;
if(!poItemCostBasis[prodId])poItemCostBasis[prodId]=poGlobalCostBasis;
}
saveCartStatesToStorage();
updatePoBadge();
renderVendorPoTab();
}
function selectAllProductsIntoPo(){
let addedCount=0;
products.forEach(p=>{
if(!isProductRegisteredForSelectedPoVendor(p,selectedPoVendor))return;
if(poCart[p.id]=== undefined){
const boxQty=Math.max(1,Number(p.nDelivery?.unitsPerBox)||6);
poCart[p.id]=boxQty*5;
addedCount++;
}
if(!poItemCostBasis[p.id])poItemCostBasis[p.id]=poGlobalCostBasis;
});
saveCartStatesToStorage();
updatePoBadge();
renderVendorPoTab();
showToast(selectedPoVendor?`'${selectedPoVendor}' 공급가 등록 상품(${addedCount}종)이 발주서에 담겼습니다.` :`전체 상품이 발주서에 담겼습니다.`);
}
function clearSelectedPoProductsOnly(){
poCart={};
poCustomPurchasePrice={};
poCustomSupplyPrice={};
poSelectedVendorOptionIdx={};
saveCartStatesToStorage();
updatePoBadge();
renderVendorPoTab();
showToast('발주서에서 선택한 상품을 모두 뺐습니다.','info');
}
function resetVendorPoAll(){
poCart={};
poCustomPurchasePrice={};
poCustomSupplyPrice={};
poSelectedVendorOptionIdx={};
poActiveVendorNoteFilter='';
poGlobalCostBasis='GENERAL';
poItemCostBasis={};
const searchEl=document.getElementById('po-picker-search');
if(searchEl)searchEl.value='';
const catEl=document.getElementById('po-picker-cat');
if(catEl)catEl.value='ALL';
saveCartStatesToStorage();
updatePoBadge();
renderVendorPoTab();
showToast('발주 내역과 검색 조건, 매입가 기준을 초기화했습니다.','info');
}
function updatePoItemQty(prodId,newQty){
poCart[prodId]=Math.max(1,Math.round(Number(newQty)||1));
saveCartStatesToStorage();
renderPoCartTable();
}
function renderVendorPoTab(){
updatePoCostBasisButtons();
if(activePoSubTab==='purchase'){
renderBuyPoTab();
}else{
renderPoVendorChips();

renderPoProductPicker();
renderPoCartTable();
}
updatePoBadge();
}
function renderPoVendorChips(){
const container=document.getElementById('po-vendor-chips');
if(!container)return;
const allVendors=getAllUniqueVendorNames().filter(vName=>
products.some(p=>(p.vendors||[]).some(v=>v.name===vName))
);
if(allVendors.length===0){
container.innerHTML=`<span class="text-xs text-slate-400">납품 품목이 등록된 거래처가 없습니다. 상품 정보 관리에서 거래처별 공급가를 등록하거나 거래처명을 직접 입력해 주세요.</span>`;
return;
}
container.innerHTML=allVendors.map(vName=>{
const isActive=selectedPoVendor===vName;
const itemCount=products.filter(p=>(p.vendors||[]).some(v=>v.name===vName)).length;
return`
<button onclick="selectPoVendor('${escJs(vName)}')" class="ui-chip-btn font-bold border transition ${isActive?'bg-violet-600 text-white border-violet-600 shadow-2xs':'bg-slate-50 text-slate-700 border-slate-200 hover:bg-violet-50 hover:border-violet-300'}"> <i class="fa-solid ${isActive?'fa-circle-check':'fa-building'}"></i> <span>${esc(vName)}</span> <span class="text-[9.5px] px-1.5 rounded-full ${isActive?'bg-white/25 text-white':'bg-slate-200 text-slate-600'}">${itemCount}종</span> </button>
`;
}).join('');
}
function togglePoStep2(){
isPoStep2Hidden=!isPoStep2Hidden;
const step2El=document.getElementById('po-step2-panel');
const step3El=document.getElementById('po-step3-panel');
const expandBtn=document.getElementById('btn-expand-po-step2');
if(isPoStep2Hidden){
if(step2El)step2El.classList.add('hidden');
if(step3El){
step3El.classList.remove('lg:col-span-8');
step3El.classList.add('lg:col-span-12');
}
if(expandBtn){
expandBtn.classList.remove('hidden');
expandBtn.classList.add('inline-flex');
}
showToast('STEP 2 창이 숨겨지고 STEP 3 발주서 작성 화면이 넓게 확대되었습니다.','info');
}else{
if(step2El)step2El.classList.remove('hidden');
if(step3El){
step3El.classList.remove('lg:col-span-12');
step3El.classList.add('lg:col-span-8');
}
if(expandBtn){
expandBtn.classList.add('hidden');
expandBtn.classList.remove('inline-flex');
}
}
}
function toggleBuyPoStep2(){
isBuyPoStep2Hidden=!isBuyPoStep2Hidden;
const step2El=document.getElementById('buy-po-step2-panel');
const step3El=document.getElementById('buy-po-step3-panel');
const expandBtn=document.getElementById('btn-expand-buy-po-step2');
if(isBuyPoStep2Hidden){
if(step2El)step2El.classList.add('hidden');
if(step3El){
step3El.classList.remove('lg:col-span-8');
step3El.classList.add('lg:col-span-12');
}
if(expandBtn){
expandBtn.classList.remove('hidden');
expandBtn.classList.add('inline-flex');
}
showToast('STEP 2 수동 담기 창이 숨겨지고 STEP 3 매입 발주서 표가 넓게 확대되었습니다.','info');
}else{
if(step2El)step2El.classList.remove('hidden');
if(step3El){
step3El.classList.remove('lg:col-span-12');
step3El.classList.add('lg:col-span-8');
}
if(expandBtn){
expandBtn.classList.add('hidden');
expandBtn.classList.remove('inline-flex');
}
}
}
function toggleBuyPoQuickVendorBox(forceOpen=null){
if(forceOpen!==null){
isBuyPoQuickVendorHidden=!forceOpen;
}else{
isBuyPoQuickVendorHidden=!isBuyPoQuickVendorHidden;
}
const boxEl=document.getElementById('buy-po-quick-vendor-box');
const labelEl=document.getElementById('label-toggle-buy-po-quick-vendor');
if(isBuyPoQuickVendorHidden){
if(boxEl)boxEl.classList.add('hidden');
if(labelEl)labelEl.textContent='취합 거래처 수동 선택 펼치기';
}else{
if(boxEl)boxEl.classList.remove('hidden');
if(labelEl)labelEl.textContent='취합 거래처 수동 선택 숨기기';
}
}
function selectAllBuyPoVendorChips(selectAll){
selectedBuyPoManualVendors.clear();
if(selectAll){
const allV=getAllUniqueVendorNames();
allV.forEach(vn=>{
if(buyPoVendorTypeFilter==='ALL'||getVendorTypeByName(vn)===buyPoVendorTypeFilter){
selectedBuyPoManualVendors.add(vn);
}
});
}
saveCartStatesToStorage();
renderBuyPoTab();
showToast(selectAll?`선택 구분의 거래처 ${selectedBuyPoManualVendors.size}곳이 선택되었습니다.` :'개별 거래처 선택이 해제되었습니다.','info');
}
function selectBuyPoVendorGroup(groupType){
const allV=getAllUniqueVendorNames().filter(vn=>getVendorTypeByName(vn)===groupType);
const allSelected=allV.length>0&&allV.every(vn=>selectedBuyPoManualVendors.has(vn));
if(allSelected){
allV.forEach(vn=>selectedBuyPoManualVendors.delete(vn));
}else{
allV.forEach(vn=>selectedBuyPoManualVendors.add(vn));
}
syncChannelTypeFromSelectedVendors();
saveCartStatesToStorage();
renderBuyPoTab();
}
function syncChannelTypeFromSelectedVendors(){
if(selectedBuyPoManualVendors.size===0)return;
const types=new Set(Array.from(selectedBuyPoManualVendors).map(vn=>getVendorTypeByName(vn)));
if(types.size===1){
const onlyType=Array.from(types)[0];
if(onlyType==='폐쇄몰')buyPoChannelType='CLOSED';
else if(onlyType==='공동구매')buyPoChannelType='GROUP';
else if(onlyType==='N배송')buyPoChannelType='NDELIVERY';
else if(onlyType==='일반거래처')buyPoChannelType='GENERAL';
}
}
function setBuyPoChannelPriceType(channelType){
buyPoChannelType=channelType;
saveCartStatesToStorage();
renderBuyPoTab();
const cfg=getBuyPoChannelConfig(channelType);
showToast(`매입 발주서 적용 단가가 '${cfg.colHeader}' 기준으로 전환되었습니다.`);
}
function updateBuyPoChannelButtonsUI(){
const btnNd=document.getElementById('buy-ch-btn-ndelivery');
const btnGrp=document.getElementById('buy-ch-btn-group');
const btnCls=document.getElementById('buy-ch-btn-closed');
const btnGen=document.getElementById('buy-ch-btn-general');
const inactive='font-extrabold transition text-slate-600 hover:text-slate-900';
if(btnNd)btnNd.className=buyPoChannelType==='NDELIVERY'?'font-extrabold transition bg-teal-600 text-white shadow-2xs':inactive;
if(btnGrp)btnGrp.className=buyPoChannelType==='GROUP'?'font-extrabold transition bg-violet-600 text-white shadow-2xs':inactive;
if(btnCls)btnCls.className=buyPoChannelType==='CLOSED'?'font-extrabold transition bg-indigo-600 text-white shadow-2xs':inactive;
if(btnGen)btnGen.className=buyPoChannelType==='GENERAL'?'font-extrabold transition bg-slate-800 text-white shadow-2xs':inactive;
}
function populateBuyPoVendorFilterDropdown(){
const sel=document.getElementById('buy-po-vendor-type-filter');
if(!sel)return;
const allVendors=getAllUniqueVendorNames();
let html=`
<optgroup label="📌 거래처 구분별 취합"> <option value="ALL">전체 거래처 취합 (빈칸 거래처 포함)</option> <option value="N배송">[구분] N배송 등록 거래처만 취합</option> <option value="공동구매">[구분] 공동구매 등록 거래처만 취합</option> <option value="폐쇄몰">[구분] 폐쇄몰 등록 거래처만 취합</option> <option value="일반거래처">[구분] 일반거래처만 취합</option> </optgroup>
`;
if(allVendors.length>0){
html+=`<optgroup label="🏢 개별 거래처 단독 취합">`+
allVendors.map(vn=>{
const vt=getVendorTypeByName(vn);
return`<option value="VENDOR:${esc(vn)}">[개별] ${esc(vn)} (${esc(vt)})만 취합</option>`;
}).join('')+
`</optgroup>`;
}
sel.innerHTML=html;
const hasOption=Array.from(sel.options).some(o=>o.value===buyPoVendorTypeFilter);
sel.value=hasOption?buyPoVendorTypeFilter:'ALL';
}
function onBuyPoVendorTypeFilterChange(val){
buyPoVendorTypeFilter=val||'ALL';
selectedBuyPoManualVendors.clear();
if(String(buyPoVendorTypeFilter).startsWith('VENDOR:')){
const targetVendor=buyPoVendorTypeFilter.slice(7).trim();
if(targetVendor){
selectedBuyPoManualVendors.add(targetVendor);
const vType=getVendorTypeByName(targetVendor);
if(vType==='폐쇄몰')buyPoChannelType='CLOSED';
else if(vType==='공동구매')buyPoChannelType='GROUP';
else if(vType==='N배송')buyPoChannelType='NDELIVERY';
else buyPoChannelType='GENERAL';
toggleBuyPoQuickVendorBox(true);
showToast(`개별 거래처 [${targetVendor}] (${vType})만 단독 취합하도록 설정되었습니다.`);
}
}else if(val==='폐쇄몰'){
buyPoChannelType='CLOSED';
const matchedVendors=getAllUniqueVendorNames().filter(vn=>getVendorTypeByName(vn)==='폐쇄몰');
matchedVendors.forEach(vn=>selectedBuyPoManualVendors.add(vn));
toggleBuyPoQuickVendorBox(true);
showToast(`[폐쇄몰] 구분 거래처(${matchedVendors.length}곳) 및 폐쇄몰 단가 등록 품목만 취합합니다.`);
}else if(val==='공동구매'){
buyPoChannelType='GROUP';
const matchedVendors=getAllUniqueVendorNames().filter(vn=>getVendorTypeByName(vn)==='공동구매');
matchedVendors.forEach(vn=>selectedBuyPoManualVendors.add(vn));
toggleBuyPoQuickVendorBox(true);
showToast(`[공동구매] 구분 거래처(${matchedVendors.length}곳) 및 공동구매 단가 등록 품목만 취합합니다.`);
}else if(val==='N배송'){
buyPoChannelType='NDELIVERY';
const matchedVendors=getAllUniqueVendorNames().filter(vn=>getVendorTypeByName(vn)==='N배송');
matchedVendors.forEach(vn=>selectedBuyPoManualVendors.add(vn));
toggleBuyPoQuickVendorBox(true);
showToast(`[N배송] 구분 거래처(${matchedVendors.length}곳) 및 N배송 품목만 취합합니다.`);
}else if(val==='일반거래처'){
buyPoChannelType='GENERAL';
const matchedVendors=getAllUniqueVendorNames().filter(vn=>getVendorTypeByName(vn)==='일반거래처');
matchedVendors.forEach(vn=>selectedBuyPoManualVendors.add(vn));
toggleBuyPoQuickVendorBox(true);
showToast(`[일반거래처] 구분 거래처(${matchedVendors.length}곳)만 취합합니다.`);
}else{
showToast('전체 거래처 취합 모드로 변경되었습니다.','info');
}
saveCartStatesToStorage();
renderBuyPoTab();
}
