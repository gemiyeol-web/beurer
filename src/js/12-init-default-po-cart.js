function initDefaultPoCart(){
poCart={};
poItemCostBasis={};
poCustomPurchasePrice={};
poCustomSupplyPrice={};
poSelectedVendorOptionIdx={};
const allVendors=getAllUniqueVendorNames();
if(allVendors.length>0&&!selectedPoVendor){
selectedPoVendor=allVendors[0];
}
products.forEach(p=>{
poItemCostBasis[p.id]=poGlobalCostBasis;
});
}
function saveToStorage(){
invalidateProductIndex();
try{
localStorage.setItem(STORAGE_KEY_PRODUCTS,JSON.stringify(products));
localStorage.setItem(STORAGE_KEY_CATEGORIES,JSON.stringify(categories));
localStorage.setItem(STORAGE_KEY_CAT_COLORS,JSON.stringify(categoryColors));
localStorage.setItem(STORAGE_KEY_TEMPLATES,JSON.stringify(specTemplates));
localStorage.setItem(STORAGE_KEY_LOGO,brandLogoUrl);
localStorage.setItem(STORAGE_KEY_PO_HISTORY,JSON.stringify(orderHistory));
localStorage.setItem(STORAGE_KEY_LAST_UPDATED,lastUpdatedDate);
localStorage.setItem(STORAGE_KEY_VENDOR_DIR,JSON.stringify(vendorDirectory));
localStorage.setItem(STORAGE_KEY_UNMATCHED_STASH,JSON.stringify(unmatchedSkuStash));
saveCartStatesToStorage();
}catch(e){
showToast('브라우저 저장소 용량 제한으로 임시 메모리에만 유지됩니다.','warning');
}
}
function refreshAllViews(){
invalidateProductIndex();
_salesDataVersion++;
updateKpiBar();
renderCategoryPillsAndSelects();
renderTemplateSelectInEditor();
updateCompareBadge();
updatePoBadge();
if(currentTab==='viewer'){
renderViewerCatalog();
renderViewerDetail();
}else if(currentTab==='manager'){
renderManagerList();
}else if(currentTab==='compare'){
renderCompareMatrix();
}else if(currentTab==='ndelivery'){
if(activeNDeliverySubTab==='delivery')renderNDeliveryCalculator();
else if(activeNDeliverySubTab==='stock')renderAllStockTable();
else if(activeNDeliverySubTab==='sales')renderSalesTab();
}else if(currentTab==='po'){
renderVendorPoTab();
}
}
















{{shared:toast.js}}
function openModal(title,bodyHtml,footerHtml=null){
document.getElementById('modal-title').innerHTML=title;
document.getElementById('modal-body').innerHTML=bodyHtml;
document.getElementById('modal-body').scrollTop=0;
const footer=document.getElementById('modal-footer');
footer.innerHTML=footerHtml||`<button onclick="closeModal()" class="bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition">닫기</button>`;
document.getElementById('custom-modal').classList.remove('hidden');
}
function closeModal(){
document.getElementById('custom-modal').classList.add('hidden');
}
function switchTab(tabName,poSection){
if(tabName==='stock'){
openNDeliveryWithSubTab('stock');
return;
}
if(tabName==='sales'){
openNDeliveryWithSubTab('sales');
return;
}
currentTab=tabName;
window.mistRouteChanged?.();
document.querySelectorAll('.tab-view').forEach(el=>el.classList.add('hidden'));
const targetView=document.getElementById(`view-${tabName}`);
if(targetView)targetView.classList.remove('hidden');
const tabThemeClasses={
viewer:['bg-gradient-to-r','from-sky-600','to-cyan-600','text-white','shadow-md','shadow-sky-950/20','ring-2','ring-sky-300','border-b-4','border-amber-400','font-extrabold'],
manager:['bg-gradient-to-r','from-indigo-600','to-blue-600','text-white','shadow-md','shadow-indigo-950/20','ring-2','ring-indigo-300','border-b-4','border-amber-400','font-extrabold'],
compare:['bg-gradient-to-r','from-amber-500','to-orange-600','text-white','shadow-md','shadow-amber-950/20','ring-2','ring-amber-300','border-b-4','border-slate-900','font-extrabold'],
ndelivery:['bg-gradient-to-r','from-emerald-600','to-teal-600','text-white','shadow-md','shadow-emerald-950/20','ring-2','ring-emerald-300','border-b-4','border-amber-400','font-extrabold'],
po:['bg-gradient-to-r','from-violet-600','to-purple-600','text-white','shadow-md','shadow-violet-950/20','ring-2','ring-violet-300','border-b-4','border-amber-400','font-extrabold']
};
document.querySelectorAll('.tab-btn').forEach(btn=>{
const isPoBtn=btn.id==='tab-btn-po';
btn.className=`tab-btn w-full justify-center px-3 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white border border-slate-700 shadow-sm whitespace-nowrap ${isPoBtn?'col-span-2 lg:col-span-1':''}`;
});
document.querySelectorAll('.tab-btn').forEach(btn=>btn.removeAttribute('aria-current'));
 const activeBtn=document.getElementById(`tab-btn-${tabName}`);
 if(activeBtn)activeBtn.setAttribute('aria-current','page');
if(activeBtn&&tabThemeClasses[tabName]){
activeBtn.classList.remove('bg-slate-800','text-slate-200','hover:bg-slate-700','hover:text-white','border','border-slate-700','shadow-sm','font-bold');
activeBtn.classList.add(...tabThemeClasses[tabName]);
}
if(tabName==='viewer'){renderViewerCatalog();renderViewerDetail();}
if(tabName==='manager'){renderManagerList();}
if(tabName==='compare'){renderCompareMatrix();}
if(tabName==='ndelivery'){switchNDeliverySubTab(activeNDeliverySubTab);}
if(tabName==='po'){if(poSection){updatePoCostBasisButtons();switchPoSubTab(poSection)}else renderVendorPoTab();}
}
function openNDeliveryWithSubTab(subTab){
activeNDeliverySubTab=subTab;
switchTab('ndelivery');
}
function switchNDeliverySubTab(subTab){
window.mistRouteChanged?.();
activeNDeliverySubTab=subTab;
const subTabs=['delivery','stock','sales'];
const activeStyles={
delivery:'font-extrabold transition bg-naver-500 text-white shadow-2xs',
stock:'font-extrabold transition bg-emerald-600 text-white shadow-2xs',
sales:'font-extrabold transition bg-indigo-600 text-white shadow-2xs'
};
const inactiveStyle='font-extrabold transition text-slate-600 hover:text-slate-900';
subTabs.forEach(st=>{
const panel=document.getElementById(`ndelivery-sub-${st}`);
const btn=document.getElementById(`subtab-btn-${st}`);
if(panel){
if(st===subTab)panel.classList.remove('hidden');
else panel.classList.add('hidden');
}
if(btn){
btn.className=(st===subTab)?activeStyles[st]:inactiveStyle;
}
});
if(subTab==='delivery')renderNDeliveryCalculator();
if(subTab==='stock')renderAllStockTable();
if(subTab==='sales')renderSalesTab();
}
