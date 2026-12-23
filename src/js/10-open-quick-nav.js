function openQuickNav(){
 const overlay=document.getElementById("quick-nav-overlay"),input=document.getElementById("quick-nav-input");
 if(!overlay||!input)return;
 overlay.classList.remove("hidden");overlay.setAttribute("aria-hidden","false");input.value="";renderQuickNav();input.focus();
}
function closeQuickNav(restoreFocus=true){
 const overlay=document.getElementById("quick-nav-overlay");
 if(!overlay)return;
 overlay.classList.add("hidden");overlay.setAttribute("aria-hidden","true");
 if(restoreFocus)document.getElementById("quick-nav-open")?.focus();
}
function moveQuickNavSelection(delta){
 if(!quickNavVisibleItems.length)return;
 quickNavActiveIndex=(quickNavActiveIndex+delta+quickNavVisibleItems.length)%quickNavVisibleItems.length;
 document.querySelectorAll("#quick-nav-results [role=option]").forEach((option,index)=>{
  option.setAttribute("aria-selected",index===quickNavActiveIndex?"true":"false");
  if(index===quickNavActiveIndex)option.scrollIntoView({block:"nearest"});
 });
}
function runQuickNavAction(index){
 const item=quickNavVisibleItems[index];if(!item)return;
 closeQuickNav(false);item.action();
 if(item.focusId)requestAnimationFrame(()=>{const target=document.getElementById(item.focusId);if(target&&target.getClientRects().length)target.focus()});
}
function onQuickNavKeydown(event){
 if(["ArrowDown","ArrowUp","Enter","Escape"].includes(event.key))event.stopPropagation();
 if(event.key==="ArrowDown"){event.preventDefault();moveQuickNavSelection(1)}
 else if(event.key==="ArrowUp"){event.preventDefault();moveQuickNavSelection(-1)}
 else if(event.key==="Enter"){event.preventDefault();runQuickNavAction(quickNavActiveIndex)}
 else if(event.key==="Escape"){event.preventDefault();closeQuickNav()}
}

function initApp(){
try{
const sProds=localStorage.getItem(STORAGE_KEY_PRODUCTS);
const sCats=localStorage.getItem(STORAGE_KEY_CATEGORIES);
const sColors=localStorage.getItem(STORAGE_KEY_CAT_COLORS);
const sTmpls=localStorage.getItem(STORAGE_KEY_TEMPLATES);
const sLogo=localStorage.getItem(STORAGE_KEY_LOGO);
const sHist=localStorage.getItem(STORAGE_KEY_PO_HISTORY);
const sLastDate=localStorage.getItem(STORAGE_KEY_LAST_UPDATED);
const sVendorDir=localStorage.getItem(STORAGE_KEY_VENDOR_DIR);
const sAlertDays=localStorage.getItem(STORAGE_KEY_ALERT_DAYS);
const sStash=localStorage.getItem(STORAGE_KEY_UNMATCHED_STASH);
if(sAlertDays!==null&&!isNaN(Number(sAlertDays))){
alertThresholdDays=Math.max(1,Math.min(30,Number(sAlertDays)));
}
products=sProds?JSON.parse(sProds):JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
categories=sCats?JSON.parse(sCats):[...DEFAULT_CATEGORIES];
categoryColors=sColors?JSON.parse(sColors):{...DEFAULT_CATEGORY_COLORS};
specTemplates=sTmpls?JSON.parse(sTmpls):JSON.parse(JSON.stringify(DEFAULT_SPEC_TEMPLATES));
const isLegacyDefaultLogo=sLogo&&sLogo.startsWith('data:image/svg+xml')&&decodeURIComponent(sLogo).includes('<rect');
brandLogoUrl=(sLogo!==null&&!isLegacyDefaultLogo)?sLogo:createDefaultBeurerLogoSvg();
lastUpdatedDate=sLastDate||todayStr();
vendorDirectory=sVendorDir?JSON.parse(sVendorDir):[];
orderHistory=sHist?JSON.parse(sHist):[];
unmatchedSkuStash=sStash?JSON.parse(sStash):[];
}catch(e){
products=JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
categories=[...DEFAULT_CATEGORIES];
categoryColors={...DEFAULT_CATEGORY_COLORS};
specTemplates=JSON.parse(JSON.stringify(DEFAULT_SPEC_TEMPLATES));
brandLogoUrl=createDefaultBeurerLogoSvg();
lastUpdatedDate='2026-10-29';
vendorDirectory=[];
orderHistory=[];
unmatchedSkuStash=[];
}
let isLeadTimeZeroMigrated=false;
try{
isLeadTimeZeroMigrated=localStorage.getItem('beurer_pms_lt_zero_v3_6')==='1';
}catch(e){}
products.forEach(p=>{
if(!p.bomCode){
p.bomCode=p.nDelivery?.bomCode||DEFAULT_BOM_MAP[p.id]||'';
}
if(p.closedMallPurchasePrice=== undefined){
p.closedMallPurchasePrice=p.groupBuyPurchasePrice||p.purchasePrice||0;
}
if(p.isFavorite=== undefined){
p.isFavorite=(p.id==='prod-ub51'||p.id==='prod-ub60'||p.id==='prod-ub190');
}
if(!p.nDelivery)p.nDelivery={enabled:true,unitsPerBox:6,unitsPerPallet:144,leadTimeDays:0};
if(!isLeadTimeZeroMigrated||p.nDelivery.leadTimeDays=== undefined ||p.nDelivery.leadTimeDays===null){
p.nDelivery.leadTimeDays=0;
}
p.nDelivery.bomCode=p.bomCode;
const w=Number(p.nDelivery.boxWidthCm)||0;
const l=Number(p.nDelivery.boxLengthCm)||0;
const h=Number(p.nDelivery.boxHeightCm)||0;
if(w>0&&l>0&&h>0){
p.nDelivery.boxCbm=calcBoxCbm(w,l,h);
}else{
const rawCbm=Number(p.nDelivery.boxCbm)||0;
p.nDelivery.boxCbm=rawCbm>10?Number((rawCbm/1000000).toFixed(4)):Number(rawCbm.toFixed(4));
}
if(p.nDelivery.enabled){
p.useStock=true;
}
});
syncVendorDirectoryFromProducts();
try{
const savedNdSel=localStorage.getItem(STORAGE_KEY_NDELIVERY_SELECTED);
if(savedNdSel){
const arr=JSON.parse(savedNdSel);
if(Array.isArray(arr)){
selectedNDeliveryIds.clear();
arr.forEach(id=>{
selectedNDeliveryIds.add(id);
});
}
}
const savedSupplyPo=localStorage.getItem(STORAGE_KEY_SUPPLY_PO_STATE);
if(savedSupplyPo){
const sp=JSON.parse(savedSupplyPo);
if(sp&&typeof sp==='object'){
selectedPoVendor=sp.selectedPoVendor||'';
poCart=sp.poCart||{};
poGlobalCostBasis=sp.poGlobalCostBasis||'GENERAL';
poItemCostBasis=sp.poItemCostBasis||{};
poCustomPurchasePrice=sp.poCustomPurchasePrice||{};
poSelectedVendorOptionIdx=sp.poSelectedVendorOptionIdx||{};
poCustomSupplyPrice=sp.poCustomSupplyPrice||{};
poActiveVendorNoteFilter=sp.poActiveVendorNoteFilter||'';
}
}else{
initDefaultPoCart();
}
const savedBuyPo=localStorage.getItem(STORAGE_KEY_BUY_PO_STATE);
if(savedBuyPo){
const bp=JSON.parse(savedBuyPo);
if(bp&&typeof bp==='object'){
buyPoChannelType=bp.buyPoChannelType||'NDELIVERY';
buyPoVendorTypeFilter=bp.buyPoVendorTypeFilter||'ALL';
buyPoEntries=Array.isArray(bp.buyPoEntries)?bp.buyPoEntries.filter(e=>(Number(e.qty)||0)>0):[];
buyPoCustomPrices=bp.buyPoCustomPrices||{};
selectedBuyPoManualVendors=new Set(Array.isArray(bp.selectedBuyPoManualVendors)?bp.selectedBuyPoManualVendors:[]);
}
}else{
selectedBuyPoManualVendors.clear();
}
}catch(e){
initDefaultPoCart();
}
if(products.length>0){
activeViewerProductId=products[0].id;
activeManagerProductId=products[0].id;
if(compareIds.size===0){
products.slice(0,3).forEach(p=>compareIds.add(p.id));
}
}else{
activeViewerProductId=null;
activeManagerProductId=null;
}
try{localStorage.setItem('beurer_pms_lt_zero_v3_6','1');}catch(e){}
initSalesData();

renderLastUpdatedDate();
syncAlertThresholdDaysUI();
refreshAllViews();
if(activeManagerProductId)loadProductIntoManager(activeManagerProductId);
else startNewProductInManager();
if(window._beurerKeyboardHandler)window.removeEventListener('keydown',window._beurerKeyboardHandler);
window._beurerKeyboardHandler=function(e){
if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openQuickNav();return;}
const overlay=document.getElementById('quick-nav-overlay');
if(overlay&&!overlay.classList.contains('hidden')){
if(e.key==='Escape'){e.preventDefault();closeQuickNav();}
else if(e.key==='ArrowDown'){e.preventDefault();moveQuickNavSelection(1);}
else if(e.key==='ArrowUp'){e.preventDefault();moveQuickNavSelection(-1);}
else if(e.key==='Enter'&&document.activeElement!==document.getElementById('quick-nav-input')){e.preventDefault();runQuickNavAction(quickNavActiveIndex);}
return;
}
const modalEl=document.getElementById('custom-modal');
if(e.key==='Escape'&&modalEl&&!modalEl.classList.contains('hidden')){e.preventDefault();closeModal();return;}
if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&currentTab==='manager'){e.preventDefault();saveProductFromManager();}
};
window.addEventListener('keydown',window._beurerKeyboardHandler);
}
function openNDeliveryProductSpecPopup(prodId){
const p=products.find(item=>item.id===prodId);
if(!p)return;
const nd=p.nDelivery||{};
const bom=getProductBomCode(p);
const catStyle=getCategoryStyle(p.category);
const w=Number(nd.boxWidthCm)||0;
const l=Number(nd.boxLengthCm)||0;
const h=Number(nd.boxHeightCm)||0;
const boxCbm=calcBoxCbm(w,l,h)||(Number(nd.boxCbm)>10?Number((Number(nd.boxCbm)/1000000).toFixed(4)):Number(nd.boxCbm)||0);
const boxWeightG=Number(nd.boxWeightG)||0;
const perPallet=Math.max(1,Number(nd.unitsPerPallet)||1);
const perBox=Math.max(1,Number(nd.unitsPerBox)||1);
const basePurchase=Number(p.purchasePrice)||0;
const groupPurchase=Number(p.groupBuyPurchasePrice)||0;
const closedPurchase=Number(p.closedMallPurchasePrice)||0;
const ndPurchase=Number(nd.purchasePrice??p.nDeliveryPurchasePrice)||0;
const bodyHtml=`
<div class="space-y-4 text-xs">
<div class="flex flex-col sm:flex-row items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
<img ${productSaleAttrs(p)} data-beurer-thumb decoding="async" src="${esc(p.thumbImg)||'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2280%22%20height%3D%2280%22%20viewBox%3D%220%200%2080%2080%22%3E%3Cpath%20fill%3D%22%238594a0%22%20d%3D%22M22%2032l18-10%2018%2010v19L40%2061%2022%2051z%22%2F%3E%3Cpath%20fill%3D%22%23b2c0cb%22%20d%3D%22M22%2032l18-10%2018%2010-18%2010z%22%2F%3E%3Cpath%20fill%3D%22%236b7b8a%22%20d%3D%22M40%2042l18-10v19L40%2061z%22%2F%3E%3Cpath%20fill%3D%22%23e7eef4%22%20d%3D%22M30%2027l4-2%2018%2010v8l-4%202v-8z%22%2F%3E%3C%2Fsvg%3E' }" alt="${esc(p.name)}" class="v3-img-self-white w-24 h-24 rounded-2xl border border-slate-200 object-contain bg-white p-1.5 shadow-sm flex-shrink-0">
<div class="space-y-1.5 text-center sm:text-left flex-1">
<div class="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
${window.renderSigCatBadge(p.category)}
<span class="ui-status-pill bg-naver-500 text-white font-bold">N배송 운영 상품</span>
</div>
<h4 class="text-lg font-black text-slate-900">${esc(p.name)}</h4>
${p.subtitle?`<p class="text-xs text-slate-500 font-medium">${esc(p.subtitle)}</p>` :''}
</div>
</div>
<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
<div onclick="copyCodeBadgeValue('${escJs(p.itemCode||'')}', '품목코드')" class="p-3.5 bg-indigo-50/60 hover:bg-indigo-100/70 rounded-xl border border-indigo-200 cursor-pointer transition">
<span class="text-[11px] font-bold text-indigo-700 flex items-center justify-between"><span>품목코드 (ERP 등록명)</span><i class="fa-regular fa-copy"></i></span>
<strong class="text-sm font-mono font-extrabold text-indigo-950 block mt-1 break-all">${esc(p.itemCode||'-')}</strong>
</div>
<div onclick="copyCodeBadgeValue('${escJs(bom||'')}', 'BOM코드')" class="p-3.5 bg-teal-50/60 hover:bg-teal-100/70 rounded-xl border border-teal-200 cursor-pointer transition">
<span class="text-[11px] font-bold text-teal-800 flex items-center justify-between"><span>N배송 BOM 코드 (SKU ID)</span><i class="fa-regular fa-copy"></i></span>
<strong class="text-sm font-mono font-extrabold text-teal-950 block mt-1 break-all">${esc(bom||'-')}</strong>
</div>
<div onclick="copyCodeBadgeValue('${escJs(p.barcode||'')}', '바코드')" class="p-3.5 bg-emerald-50/60 hover:bg-emerald-100/70 rounded-xl border border-emerald-200 cursor-pointer transition">
<span class="text-[11px] font-bold text-emerald-800 flex items-center justify-between"><span>상품 / 물류 바코드</span><i class="fa-regular fa-copy"></i></span>
<strong class="text-sm font-mono font-extrabold text-emerald-950 block mt-1"><i class="fa-solid fa-barcode mr-1"></i>${esc(p.barcode||'-')}</strong>
</div>
</div>
<div class="bg-white p-4 rounded-2xl border border-slate-200 space-y-2.5">
<h5 class="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
<i class="fa-solid fa-won-sign text-indigo-600"></i> 매입 단가 정보 (① 일반 매입가 우선 정렬 · VAT 별도 / 포함 환산)
</h5>
<div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
<div class="p-3 rounded-xl bg-slate-100 border-2 border-slate-300">
<span class="text-[11px] text-slate-700 font-extrabold block">① 일반 매입가 (기준)</span>
<strong class="text-sm font-extrabold text-slate-900 block mt-0.5">₩${basePurchase.toLocaleString()}</strong>
<span class="text-[10px] text-slate-500 block mt-0.5">VAT포함: ₩${Math.round(basePurchase*1.1).toLocaleString()}</span>
</div>
<div class="p-3 rounded-xl bg-violet-50/50 border border-violet-200">
<span class="text-[11px] text-violet-800 font-semibold block">② 공동구매 매입가</span>
<strong class="text-sm font-extrabold text-violet-950 block mt-0.5">₩${groupPurchase.toLocaleString()}</strong>
<span class="text-[10px] text-violet-700 block mt-0.5">VAT포함: ₩${Math.round(groupPurchase*1.1).toLocaleString()}</span>
</div>
<div class="p-3 rounded-xl bg-teal-50/60 border border-teal-200">
<span class="text-[11px] text-teal-800 font-semibold block">③ 폐쇄몰 매입가</span>
<strong class="text-sm font-extrabold text-teal-950 block mt-0.5">₩${closedPurchase.toLocaleString()}</strong>
<span class="text-[10px] text-teal-700 block mt-0.5">VAT포함: ₩${Math.round(closedPurchase*1.1).toLocaleString()}</span>
</div>
<div class="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200">
<span class="text-[11px] text-emerald-800 font-bold block">④ N배송 매입가</span>
<strong class="text-sm font-extrabold text-emerald-950 block mt-0.5">₩${ndPurchase.toLocaleString()}</strong>
<span class="text-[10px] text-emerald-700 block mt-0.5">VAT포함: ₩${Math.round(ndPurchase*1.1).toLocaleString()}</span>
</div>
</div>
</div>
<div class="bg-white p-4 rounded-2xl border border-slate-200 space-y-2.5">
<h5 class="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
<i class="fa-solid fa-box-open text-emerald-600"></i> 카톤박스 및 파렛트 물류 규격
</h5>
<div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
<div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
<span class="text-[10px] text-slate-500 block">1파렛트(PLT) 입수량</span>
<strong class="text-sm font-extrabold text-emerald-800">${perPallet.toLocaleString()}개 / PLT</strong>
</div>
<div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
<span class="text-[10px] text-slate-500 block">1카톤박스 입수량</span>
<strong class="text-sm font-extrabold text-slate-900">${perBox.toLocaleString()}개 / Box</strong>
</div>
<div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
<span class="text-[10px] text-slate-500 block">카톤 외경 (가로×세로×높이)</span>
<strong class="text-xs font-extrabold text-slate-900">${w} × ${l} × ${h} cm</strong>
</div>
<div class="p-2.5 rounded-xl bg-indigo-50/50 border border-indigo-200">
<span class="text-[10px] text-indigo-700 block">카톤 부피 (CBM)</span>
<strong class="text-sm font-extrabold text-indigo-900">${formatCbmValue(boxCbm)} CBM</strong>
</div>
<div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 col-span-2 sm:col-span-1">
<span class="text-[10px] text-slate-500 block">카톤 중량 (g / kg)</span>
<strong class="text-xs font-extrabold text-slate-900">${boxWeightG.toLocaleString()}g (${(boxWeightG/1000).toFixed(2)}kg)</strong>
</div>
</div>
</div>
</div>
`;
const footerHtml=`
<button type="button" onclick="closeModal()" class="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">닫기</button>
<button type="button" onclick="closeModal(); openViewerQuickEditModal('${p.id}', 'ndelivery')" class="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold shadow-2xs">
<i class="fa-solid fa-pen-to-square"></i> 물류 규격·매입가 바로 수정
</button>
<button type="button" onclick="closeModal(); openProductInManager('${p.id}')" class="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold shadow-2xs">
<i class="fa-solid fa-pen-ruler"></i> 상품 관리 탭에서 열기
</button>
`;
openModal(`<i class="fa-solid fa-box-archive text-emerald-600 mr-1.5"></i> [${esc(p.name)}] 상세 식별 코드 · 매입가 · 카톤 물류 규격`,bodyHtml,footerHtml);
}
