function toggleBuyPoManualVendorChip(vendorName){
if(!vendorName)return;
if(selectedBuyPoManualVendors.has(vendorName)){
selectedBuyPoManualVendors.delete(vendorName);
}else{
selectedBuyPoManualVendors.add(vendorName);
}
if(selectedBuyPoManualVendors.size===1){
const onlyV=Array.from(selectedBuyPoManualVendors)[0];
buyPoVendorTypeFilter=`VENDOR:${onlyV}`;
}else if(selectedBuyPoManualVendors.size>1){
const types=new Set(Array.from(selectedBuyPoManualVendors).map(vn=>getVendorTypeByName(vn)));
buyPoVendorTypeFilter=types.size===1?Array.from(types)[0]:'ALL';
}else{
buyPoVendorTypeFilter='ALL';
}
syncChannelTypeFromSelectedVendors();
saveCartStatesToStorage();
renderBuyPoTab();
const cnt=selectedBuyPoManualVendors.size;
if(cnt>0){
showToast(`선택된 거래처(${Array.from(selectedBuyPoManualVendors).join(', ')})만 필터링하여 취합합니다.`);
}else{
showToast('거래처 선택이 해제되어 전체 거래처가 표시됩니다.','info');
}
}
function switchBuyPoTablePreview(mode){
buyPoPreviewMode=mode;
const sumWrap=document.getElementById('buy-po-preview-summary-wrap');
const subWrap=document.getElementById('buy-po-preview-subtotal-wrap');
const btnSum=document.getElementById('buy-view-btn-summary');
const btnSub=document.getElementById('buy-view-btn-subtotal');
if(mode==='subtotal'){
if(sumWrap)sumWrap.classList.add('hidden');
if(subWrap)subWrap.classList.remove('hidden');
if(btnSub)btnSub.className='font-extrabold bg-teal-600 text-white shadow-2xs';
if(btnSum)btnSum.className='font-extrabold text-slate-600 hover:text-slate-900';
}else{
if(subWrap)subWrap.classList.add('hidden');
if(sumWrap)sumWrap.classList.remove('hidden');
if(btnSum)btnSum.className='font-extrabold bg-teal-600 text-white shadow-2xs';
if(btnSub)btnSub.className='font-extrabold text-slate-600 hover:text-slate-900';
}
}
function getFilteredBuyPoEntries(){
return buyPoEntries.filter(e=>{
const qty=Number(e.qty)||0;
if(qty<=0)return false;
const p=products.find(prod=>prod.id===e.prodId);
if(!p)return false;
if(!isProductEligibleForBuyPo(p))return false;
const vTrim=String(e.vendorName||'').trim();
if(!vTrim)return true;
return isVendorAllowedByBuyPoSelection(vTrim);
});
}
function addManualProductToBuyPo(prodId){
/* LG_V33_BUY_TOGGLE_START */
try {
  const __matched = (typeof getFilteredBuyPoEntries === 'function' ? getFilteredBuyPoEntries() : buyPoEntries).filter(function (e) { return e && e.prodId === prodId; });
  if (__matched.length > 0 && Array.isArray(buyPoEntries)) {
    const __refSet = new Set(__matched);
    const __idSet = new Set(__matched.map(function (e) { return e.id; }).filter(Boolean));
    let __removed = 0;
    for (let __i = buyPoEntries.length - 1; __i >= 0; __i--) {
      const __it = buyPoEntries[__i];
      if (__refSet.has(__it) || (__it && __idSet.has(__it.id)) || (__it && __it.prodId === prodId)) {
        buyPoEntries.splice(__i, 1);
        __removed++;
      }
    }
    if (__removed > 0) {
      if (typeof saveCartStatesToStorage === 'function') saveCartStatesToStorage();
      if (typeof renderBuyPoTab === 'function') renderBuyPoTab();
      if (typeof updatePoBadge === 'function') updatePoBadge();
      const __p = products.find(function (item) { return item.id === prodId; });
      if (typeof showToast === 'function') showToast((__p ? "'" + __p.name + "' 품목이 " : '') + '매입 제품 선택에서 제외되었습니다.');
      return;
    }
  }
} catch (__e) {}
/* LG_V33_BUY_TOGGLE_END */

const p=products.find(item=>item.id===prodId);
if(!p)return;
if(!isProductEligibleForBuyPo(p)){
const cfg=getBuyPoChannelConfig(buyPoChannelType);
showToast(`'${p.name}' 상품은 [${cfg.colHeader}]가 등록되어 있지 않아 취합 대상에서 제외됩니다.`,'warning');
return;
}
const defaultAddQty=Math.max(1,Number(p.nDelivery?.unitsPerBox)||6);
const defaultVendorName=selectedBuyPoManualVendors.size===1?Array.from(selectedBuyPoManualVendors)[0]:'';
const existing=buyPoEntries.find(e=>e.prodId===prodId&&(e.vendorName||'')===defaultVendorName);
if(existing){
existing.qty=Math.max(1,(Number(existing.qty)||0)+defaultAddQty);
}else{
buyPoEntries.push({
id:'bpo-'+Date.now()+'-'+Math.floor(Math.random()*100000),
vendorName:defaultVendorName,
prodId:p.id,
qty:defaultAddQty
});
}
saveCartStatesToStorage();
renderBuyPoTab();
updatePoBadge();
showToast(`'${p.name}' 품목이 ${defaultVendorName?`[${defaultVendorName}]` :'거래처 빈칸(1행)'}으로 담겼습니다.`);
}
function addVendorRowForBuyPoProduct(prodId,switchToSubtotal=true){
const p=products.find(item=>item.id===prodId);
if(!p)return;
const defaultQty=Math.max(1,Number(p.nDelivery?.unitsPerBox)||6);
buyPoEntries.push({
id:'bpo-'+Date.now()+'-'+Math.floor(Math.random()*100000),
vendorName:'',
prodId:p.id,
qty:defaultQty
});
saveCartStatesToStorage();
if(switchToSubtotal&&buyPoPreviewMode!=='subtotal'){
switchBuyPoTablePreview('subtotal');
}
renderBuyPoTab();
updatePoBadge();
showToast(`'${p.name}' 품목의 새 거래처 입력 행(빈칸)이 추가되었습니다!`);
}
function updateBuyPoCustomPrice(prodId,val){
const trimmed=String(val??'').trim();
if(trimmed===''){
delete buyPoCustomPrices[prodId];
}else{
buyPoCustomPrices[prodId]=Math.max(0,Number(trimmed)||0);
}
saveCartStatesToStorage();
renderBuyPoTab();
showToast('적용 매입가가 임의 입력값으로 반영되었습니다.');
}
function resetBuyPoCustomPrice(prodId){
delete buyPoCustomPrices[prodId];
saveCartStatesToStorage();
renderBuyPoTab();
showToast('기본 채널 매입 단가로 복원되었습니다.','info');
}
function addAllProductsToBuyPoManual(){
let added=0;
const defaultVendorName=selectedBuyPoManualVendors.size===1?Array.from(selectedBuyPoManualVendors)[0]:'';
products.forEach(p=>{
if(!isProductEligibleForBuyPo(p))return;
const boxQty=Math.max(1,Number(p.nDelivery?.unitsPerBox)||6);
const exists=buyPoEntries.some(e=>e.prodId===p.id&&(e.vendorName||'')===defaultVendorName);
if(!exists){
buyPoEntries.push({
id:'bpo-'+Date.now()+'-'+Math.floor(Math.random()*100000),
vendorName:defaultVendorName,
prodId:p.id,
qty:boxQty
});
added++;
}
});
saveCartStatesToStorage();
renderBuyPoTab();
updatePoBadge();
const cfg=getBuyPoChannelConfig(buyPoChannelType);
showToast(`[${cfg.colHeader}] 대상 ${added}건의 품목이 STEP 3에 담겼습니다.`);
}
function updateBuyPoSummaryQty(prodId,newTotalQty){
const parsed=Math.round(Number(newTotalQty)||0);
const filtered=getFilteredBuyPoEntries().filter(e=>e.prodId===prodId);
if(filtered.length===0)return;
if(parsed<=0){
const removeIds=new Set(filtered.map(f=>f.id));
buyPoEntries=buyPoEntries.filter(e=>!removeIds.has(e.id));
showToast('수량이 0 이하로 입력되어 취합 목록에서 제외되었습니다.','info');
}else if(filtered.length===1){
filtered[0].qty=parsed;
}else{
const currentSum=filtered.reduce((s,e)=>s+(Number(e.qty)||0),0);
let diff=parsed-currentSum;
if(diff>0){filtered[0].qty=(Number(filtered[0].qty)||0)+diff;}
else if(diff<0){
let toReduce=-diff;const emptyIds=new Set();
for(let i=filtered.length-1;i>=0&&toReduce>0;i--){
const rq=Number(filtered[i].qty)||0;
if(rq>toReduce){filtered[i].qty=rq-toReduce;toReduce=0;}
else{toReduce-=rq;emptyIds.add(filtered[i].id);}
}
if(emptyIds.size>0)buyPoEntries=buyPoEntries.filter(e=>!emptyIds.has(e.id));
}
}
saveCartStatesToStorage();
renderBuyPoTab();
updatePoBadge();
}
function updateBuyPoSubtotalRow(entryId,field,val){
const entry=buyPoEntries.find(e=>e.id===entryId);
if(!entry)return;
if(field==='qty'){
const num=Math.round(Number(val)||0);
if(num<=0){
buyPoEntries=buyPoEntries.filter(e=>e.id!==entryId);
showToast('수량이 0 이하인 행은 취합에서 자동 제외됩니다.','info');
}else{
entry.qty=num;
}
}else if(field==='vendorName'){
entry.vendorName=String(val??'').trim();
}
saveCartStatesToStorage();
renderBuyPoTab();
updatePoBadge();
}
function removeBuyPoProductAll(prodId){
buyPoEntries=buyPoEntries.filter(e=>e.prodId!==prodId);
saveCartStatesToStorage();
renderBuyPoTab();
updatePoBadge();
}
function removeBuyPoSubtotalEntry(entryId){
buyPoEntries=buyPoEntries.filter(e=>e.id!==entryId);
saveCartStatesToStorage();
renderBuyPoTab();
updatePoBadge();
}
function resetBuyPoAll(){
buyPoEntries=[];
buyPoCustomPrices={};
buyPoVendorTypeFilter='ALL';
selectedBuyPoManualVendors.clear();
const filterSel=document.getElementById('buy-po-vendor-type-filter');
if(filterSel)filterSel.value='ALL';
saveCartStatesToStorage();
renderBuyPoTab();
updatePoBadge();
showToast('매입 발주서 취합 목록 및 거래처/단가 필터 설정이 모두 초기화되었습니다.','info');
}
const buyVendorMarkup=new WeakMap();
function renderBuyPoTab(){
syncVendorDirectoryFromProducts();
updateBuyPoChannelButtonsUI();
populateBuyPoVendorFilterDropdown();
const cfg=getBuyPoChannelConfig(buyPoChannelType);
const titleEl=document.getElementById('buy-po-active-channel-title');
if(titleEl){
let vendorScopeText='전체 거래처';
if(selectedBuyPoManualVendors.size===1){
vendorScopeText=`[${Array.from(selectedBuyPoManualVendors)[0]}] 단독`;
}else if(selectedBuyPoManualVendors.size>1){
vendorScopeText=`선택 거래처 ${selectedBuyPoManualVendors.size}곳`;
}else if(buyPoVendorTypeFilter!=='ALL'){
vendorScopeText=`${buyPoVendorTypeFilter} 등록 거래처`;
}
titleEl.textContent=`${cfg.colHeader} 기준 · ${vendorScopeText} 매칭 취합`;
}
const sumTh=document.getElementById('buy-summary-th-channel');
if(sumTh)sumTh.textContent=`4. ${cfg.colHeader} (직접 입력 가능)`;
const subTh=document.getElementById('buy-subtotal-th-channel');
if(subTh)subTh.textContent=`5. ${cfg.colHeader} (직접 입력 가능)`;
const dateCompact=todayStr().replace(/-/g,'');
const fnPreview=document.getElementById('buy-po-filename-preview');
if(fnPreview)fnPreview.textContent=`보이러_매입발주서_${cfg.shortLabel}_${dateCompact}.xlsx`;
const selBadge=document.getElementById('buy-po-selected-vendor-badge');
if(selBadge){
const cnt=selectedBuyPoManualVendors.size;
selBadge.textContent=cnt>0?`선택 거래처 ${cnt}곳 매칭 중` :(buyPoVendorTypeFilter!=='ALL'?`${buyPoVendorTypeFilter} 매칭 중` :'전체 거래처');
selBadge.className=(cnt>0||buyPoVendorTypeFilter!=='ALL')
?'px-1.5 py-0.2 rounded-full bg-teal-600 text-white text-[9.5px] font-extrabold'
:'px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-700 text-[9.5px] font-extrabold';
}
const chipsEl=document.getElementById('buy-po-vendor-quick-chips');
if(chipsEl){
const uploadedVendorStats=new Map();
buyPoEntries.forEach(e=>{
const vn=String(e.vendorName||'').trim();
if(!vn)return;
const reg=findRegisteredVendor(vn);
const keyName=reg?reg.name:vn;
const prev=uploadedVendorStats.get(keyName)||{rows:0,qty:0};
prev.rows+=1;
prev.qty+=(Number(e.qty)||0);
uploadedVendorStats.set(keyName,prev);
});
const allVSet=new Set(getAllUniqueVendorNames());
uploadedVendorStats.forEach((_,k)=>allVSet.add(k));
const allV=Array.from(allVSet);
if(allV.length===0){
buyVendorMarkup.delete(chipsEl);
chipsEl.innerHTML=`<div class="p-2.5 rounded-lg bg-white border border-dashed border-slate-200 text-[11px] text-slate-400">등록된 거래처가 없습니다. [거래처 및 채널 관리]에서 거래처를 추가하거나 주문서 엑셀을 업로드하세요.</div>`;
}else{
const groupMeta=[
{ type:'N배송',icon:'fa-truck-fast',badgeCls:'bg-emerald-100 text-emerald-900 border-emerald-200',activeChip:'bg-emerald-600 text-white border-emerald-600 ring-2 ring-emerald-200',idleChip:'bg-white hover:bg-emerald-50 text-slate-700 border-slate-200'},
{ type:'공동구매',icon:'fa-users',badgeCls:'bg-violet-100 text-violet-900 border-violet-200',activeChip:'bg-violet-600 text-white border-violet-600 ring-2 ring-violet-200',idleChip:'bg-white hover:bg-violet-50 text-slate-700 border-slate-200'},
{ type:'폐쇄몰',icon:'fa-lock',badgeCls:'bg-teal-100 text-teal-900 border-teal-200',activeChip:'bg-teal-600 text-white border-teal-600 ring-2 ring-teal-200',idleChip:'bg-white hover:bg-teal-50 text-slate-700 border-slate-200'},
{ type:'일반거래처',icon:'fa-building',badgeCls:'bg-slate-200 text-slate-800 border-slate-300',activeChip:'bg-slate-800 text-white border-slate-800 ring-2 ring-slate-300',idleChip:'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'}
];
const groupRowsHtml=groupMeta.map(gm=>{
const vendorsInGroup=allV.filter(vn=>getVendorTypeByName(vn)===gm.type);
if(vendorsInGroup.length===0)return'';
const selectedInGroup=vendorsInGroup.filter(vn=>selectedBuyPoManualVendors.has(vn)).length;
const isAllGroupSelected=selectedInGroup===vendorsInGroup.length;
return`
<div class="flex flex-col sm:flex-row sm:items-center gap-2 bg-white p-2 rounded-xl border border-slate-200/90 shadow-2xs"> <div class="flex items-center justify-between sm:justify-start gap-1.5 min-w-[140px] sm:border-r sm:border-slate-100 sm:pr-2.5"> <button type="button" onclick="selectBuyPoVendorGroup('${gm.type}')" title="클릭하여 [${gm.type}] 그룹 전체 선택/해제" class="ui-micro-btn border font-extrabold transition ${gm.badgeCls} hover:opacity-85"> <i class="${isAllGroupSelected?'fa-solid fa-square-check':'fa-regular fa-square'} text-[10px]"></i> <i class="fa-solid ${gm.icon} text-[10px]"></i> <span>${gm.type}</span> <span class="text-[10px] opacity-75">(${selectedInGroup}/${vendorsInGroup.length})</span> </button> </div> <div class="flex flex-wrap items-center gap-1.5 flex-1">
${vendorsInGroup.map(vn=>{
const isSelected=selectedBuyPoManualVendors.has(vn);
const upStat=uploadedVendorStats.get(vn);
return`<button type="button" onclick="toggleBuyPoManualVendorChip('${escJs(vn)}')" class="ui-chip-btn border font-bold transition cursor-pointer ${isSelected?gm.activeChip+' shadow-2xs':gm.idleChip}"> <i class="${isSelected?'fa-solid fa-circle-check':'fa-regular fa-circle'} text-[10px] ${isSelected?'text-white':'text-slate-400'}"></i> <span>${esc(vn)}</span>
${upStat?`<span class="px-1.5 rounded-full text-[9.5px] font-extrabold ${isSelected?'bg-white/25 text-white':'bg-amber-100 text-amber-900 border border-amber-300'}">${upStat.qty}개</span>` :''}
</button>`;
}).join('')}
</div> </div>
`;
}).filter(Boolean).join('');
if(buyVendorMarkup.get(chipsEl)!==groupRowsHtml || !chipsEl.firstElementChild){
  buyVendorMarkup.set(chipsEl,groupRowsHtml);
  chipsEl.innerHTML=groupRowsHtml;
  chipsEl.dispatchEvent(new Event('buy-vendors-rendered'));
}
}
}
renderBuyPoProductPicker();
renderBuyPoTables();
updatePoBadge();
}
