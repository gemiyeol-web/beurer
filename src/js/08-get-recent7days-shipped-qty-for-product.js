function getRecent7DaysShippedQtyForProduct(p){
if(!p)return 0;
const cacheKey=`${(salesRecords||[]).length}_${_salesDataVersion}_${_prodIndexVersion}`;
if(cacheKey!==_recent7CacheKey){
_recent7CacheKey=cacheKey;
_recent7QtyMap=new Map();
_recent7HasMatchSet=new Set();
const nRows=(salesRecords||[]).filter(r=>getShippingType(r)==='N배송'&&!isCancelledSalesRecord(r)&&(r.shippingDate||r.date));
if(nRows.length){
let maxDate='';
for(let i=0;i<nRows.length;i++){const dt=nRows[i].shippingDate||nRows[i].date;if(dt>maxDate)maxDate=dt;}
const d=new Date(maxDate+'T00:00:00');d.setDate(d.getDate()-6);const start7Date=d.toISOString().slice(0,10);
for(let i=0;i<nRows.length;i++){
const r=nRows[i];
const resolved=resolveSalesRecordProductInfo(r);
let pid=resolved.matchedProductId;
if(!pid){
const matched=products.find(prod=>salesRecordMatchesProduct(r,prod));
if(matched)pid=matched.id;
}
if(!pid)continue;
_recent7HasMatchSet.add(pid);
const shippedOn=r.shippingDate||r.date;
if(shippedOn>=start7Date&&shippedOn<=maxDate){
_recent7QtyMap.set(pid,(_recent7QtyMap.get(pid)||0)+(Number(r.shippedQty)||0));
}
}
}
}
if(!_recent7HasMatchSet.has(p.id))return Number(p.weeklySales)||0;
return _recent7QtyMap.get(p.id)||0;
}
function normalizeSkuForMatch(str){
return String(str||'').trim().toUpperCase().replace(/[\s\-_]/g,'');
}
function normalizeSkuLoose(str){
return String(str||'').trim().toUpperCase().replace(/[\s\-_\[\]\(\)\{\}\/·.,'"`]/g,'');
}
function stripBrandPrefix(normStr){
return String(normStr||'').replace(/^(보이러코리아|보이러|BEURER)+/i,'');
}
function findMatchingProductForBuyPo(rawCodes,rawNames){
const cleanCodes=(rawCodes||[]).map(c=>String(c||'').trim()).filter(Boolean);
const cleanNames=(rawNames||[]).map(n=>String(n||'').trim()).filter(Boolean);
for(const c of cleanCodes){
const nc=normalizeSkuForMatch(c);
if(!nc)continue;
const found=products.find(p=>
normalizeSkuForMatch(p.itemCode)===nc||
normalizeSkuForMatch(getProductBomCode(p))===nc||
normalizeSkuForMatch(p.barcode)===nc
);
if(found)return found;
}
for(const n of cleanNames){
const nn=normalizeSkuForMatch(n);
if(!nn)continue;
const found=products.find(p=>
normalizeSkuForMatch(p.name)===nn||
normalizeSkuForMatch(p.itemCode)===nn||
normalizeSkuForMatch(getProductBomCode(p))===nn
);
if(found)return found;
}
const allCandidates=[...cleanCodes,...cleanNames];
for(const cand of allCandidates){
const lc=normalizeSkuLoose(cand);
const lcNoBrand=stripBrandPrefix(lc);
if(!lc)continue;
const found=products.find(p=>{
const pCode=normalizeSkuLoose(p.itemCode);
const pBom=normalizeSkuLoose(getProductBomCode(p));
const pBc=normalizeSkuLoose(p.barcode);
const pName=normalizeSkuLoose(p.name);
return(
(pCode&&(pCode===lc||stripBrandPrefix(pCode)===lcNoBrand))||
(pBom&&pBom===lc)||
(pBc&&pBc===lc)||
(pName&&(pName===lc||stripBrandPrefix(pName)===lcNoBrand))
);
});
if(found)return found;
}
for(const cand of allCandidates){
const lcNoBrand=stripBrandPrefix(normalizeSkuLoose(cand));
if(lcNoBrand.length<4)continue;
const matches=products.filter(p=>{
const pCode=stripBrandPrefix(normalizeSkuLoose(p.itemCode));
const pName=stripBrandPrefix(normalizeSkuLoose(p.name));
return(pCode&&(pCode.includes(lcNoBrand)||lcNoBrand.includes(pCode)))||
(pName&&(pName.includes(lcNoBrand)||lcNoBrand.includes(pName)));
});
if(matches.length===1)return matches[0];
}
return null;
}
function normalizeCompareSubtitle(value){return String(value||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('ko-KR');}
function refreshCompareSubtitleFilterOptions(){
const select=document.getElementById('compare-subtitle-filter');
if(!select)return 'ALL';
const selected=select.value||'ALL';
const catFilter=document.getElementById('compare-cat-filter')?.value||'ALL';
const scopedProducts=(products||[]).filter(p=>catFilter==='ALL'||p.category===catFilter);
const subtitleMap=new Map();
scopedProducts.forEach(p=>{const label=String(p.subtitle||'').trim().replace(/\s+/g,' ');const key=normalizeCompareSubtitle(label);if(key&&!subtitleMap.has(key))subtitleMap.set(key,label);});
const subtitles=Array.from(subtitleMap.entries()).sort((a,b)=>a[1].localeCompare(b[1],'ko',{numeric:true}));
const hasNoSubtitle=scopedProducts.some(p=>!String(p.subtitle||'').trim());
select.innerHTML='<option value="ALL">전체 서브 타이틀</option>'+subtitles.map(([key,label])=>'<option value="'+esc(key)+'">'+esc(label)+'</option>').join('')+(hasNoSubtitle?'<option value="__NO_SUBTITLE__">서브 타이틀 미등록</option>':'');
if(selected==='__NO_SUBTITLE__'&&hasNoSubtitle)select.value=selected;
else if(selected==='ALL'||subtitleMap.has(selected))select.value=selected;
else select.value='ALL';
return select.value;
}
function showSearchAutocomplete(inputId,dropdownId,contextType){
const inputEl=document.getElementById(inputId);
const dropEl=document.getElementById(dropdownId);
if(!inputEl||!dropEl)return;
const q=(inputEl.value||'').trim().toLowerCase();
const catFilterEl=contextType==='compare'?document.getElementById('compare-cat-filter'):null;
const catFilter=catFilterEl?catFilterEl.value:'ALL';
const subtitleFilter=contextType==='compare'?refreshCompareSubtitleFilterOptions():'ALL';
if(!q&&!['compare','viewer','manager','po','ndelivery','stock'].includes(contextType)){
dropEl.classList.add('hidden');
return;
}
const candidates=[];
products.forEach(p=>{
if(contextType==='ndelivery'&&(!p.nDelivery||!p.nDelivery.enabled))return;
if(contextType==='po'&&!isProductRegisteredForSelectedPoVendor(p,selectedPoVendor))return;
if(catFilter!=='ALL'&&p.category!==catFilter)return;
if(contextType==='compare'&&subtitleFilter!=='ALL'){
const subtitle=normalizeCompareSubtitle(p.subtitle);
if(subtitleFilter==='__NO_SUBTITLE__'?!!subtitle:subtitle!==subtitleFilter)return;
}
const bom=getProductBomCode(p);
const vendorText=(p.vendors||[]).map(v=>v.name).join(' ');
const matchTarget=[p.name,p.subtitle,p.itemCode,bom,p.barcode,p.category,vendorText].join(' ').toLowerCase();
if(!q||matchTarget.includes(q)){
const subText=contextType==='compare'
?(p.subtitle||'')
:(p.subtitle||`${p.itemCode||''}${bom?' · BOM:'+bom:''}`);
candidates.push({
id:p.id,
name:p.name,
isSoldOut:Boolean(p.isSoldOut),
sub:subText,
category:p.category||'기타',
bom,
searchValue:p.name
});
}
});
if(contextType==='sales'&&typeof salesRecords!=='undefined'){
const seenNames=new Set(candidates.map(c=>c.name));
salesRecords.forEach(r=>{
const info=resolveSalesRecordProductInfo(r);
if(!seenNames.has(info.displayName)){
const mText=[info.displayName,info.originalFileName,r.itemCode].join(' ').toLowerCase();
if(mText.includes(q)){
seenNames.add(info.displayName);
candidates.push({
id:null,
name:info.displayName,
sub:'',
category:'매출품목',
bom:'',
searchValue:info.displayName
});
}
}
});
}
if(candidates.length===0){
dropEl.innerHTML=`<div class="px-3.5 py-2.5 text-xs text-slate-400">일치하는 연관 제품이 없습니다.</div>`;
dropEl.classList.remove('hidden');
return;
}
candidates.sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'ko',{numeric:true}));
const displayList=contextType==='compare'?candidates:candidates.slice(0,30);
dropEl.innerHTML=`
<div class="px-3 py-1.5 bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-500 flex items-center justify-between sticky top-0 z-10">
<span><i class="fa-solid fa-wand-magic-sparkles text-indigo-500 mr-1"></i>전체 연관 제품 (${candidates.length}건) — 클릭하여 바로 선택</span>
<button type="button" onclick="document.getElementById('${dropdownId}').classList.add('hidden')" class="ui-close-btn text-slate-400 hover:text-slate-600"><i class="fa-solid fa-xmark"></i></button>
</div>
${displayList.map(c=>{
const catStyle=getCategoryStyle(c.category);
const isAlreadyCompared=contextType==='compare'&&c.id&&compareIds.has(c.id);
return`
<div onmousedown="selectSearchAutocompleteItem('${inputId}', '${dropdownId}', '${contextType}', '${escJs(c.searchValue)}', '${escJs(c.id||'')}')"
class="px-3.5 py-2 hover:bg-indigo-50/80 cursor-pointer border-b border-slate-100 last:border-b-0 flex items-center justify-between gap-2 transition ${isAlreadyCompared?'bg-indigo-50/40':''}">
<div class="min-w-0">
<div class="text-xs font-bold ${getSoldOutNameClass(c)} truncate flex items-center gap-1.5">
<span>${esc(c.name)}</span>
${isAlreadyCompared?`<span class="text-[9px] font-extrabold px-1.5 py-0.2 rounded-full bg-indigo-600 text-white">비교중</span>`:''}
</div>
${c.sub?`<div class="text-[11px] text-slate-500 truncate mt-0.5">${esc(c.sub)}</div>` :''}
</div>
${contextType==='sales'?'':`<div class="flex items-center gap-1 flex-shrink-0">${getSoldOutBadgeHtml(c)}${window.renderSigCatBadge(c.category)}</div>`}
</div>
`;
}).join('')}
`;
dropEl.classList.remove('hidden');
}
function selectSearchAutocompleteItem(inputId,dropdownId,contextType,searchVal,prodId){
const inputEl=document.getElementById(inputId);
const dropEl=document.getElementById(dropdownId);
if(inputEl)inputEl.value=searchVal;
if(dropEl)dropEl.classList.add('hidden');
if(contextType==='viewer'){
if(prodId)activeViewerProductId=prodId;
renderViewerCatalog();
renderViewerDetail();
}else if(contextType==='manager'){
renderManagerList();
if(prodId)requestSwitchManagerProduct(prodId);
}else if(contextType==='ndelivery'){
renderNDeliveryCalculator();
}else if(contextType==='stock'){
renderAllStockTable();
}else if(contextType==='po'){
renderPoProductPicker();
}else if(contextType==='sales'){
const prodSel=document.getElementById('sales-filter-product');
if(prodSel){
const hasOpt=Array.from(prodSel.options).some(opt=>opt.value===searchVal);
prodSel.value=hasOpt?searchVal:'ALL';
salesFilters.product=prodSel.value;
}
applySalesFilters();
}else if(contextType==='compare'){
if(prodId){
addProductToCompareFromDropdown(prodId);
}
if(inputEl)inputEl.value='';
}
}
function clearSearchInputWithAc(inputId,dropdownId,callbackFn){
const inputEl=document.getElementById(inputId);
const dropEl=document.getElementById(dropdownId);
if(inputEl)inputEl.value='';
if(dropEl)dropEl.classList.add('hidden');
if(typeof callbackFn==='function')callbackFn();
}
document.addEventListener('click',function(e){
if(!e.target.closest('.relative')){
document.querySelectorAll('.autocomplete-dropdown:not(.hidden)').forEach(el=>el.classList.add('hidden'));
}
});
function syncVendorDirectoryFromProducts(){
const map=new Map();
(vendorDirectory||[]).forEach(v=>{
if(v.name)map.set(v.name,{defaultNote:v.defaultNote||'',vendorType:v.vendorType||'일반거래처',aliases:Array.isArray(v.aliases)?v.aliases:[]});
});
products.forEach(p=>{
(p.vendors||[]).forEach(v=>{
if(v.name&&!map.has(v.name)){
let guessedType='일반거래처';
const nLower=String(v.name+' '+(v.note||'')).toLowerCase();
if(nLower.includes('폐쇄')||nLower.includes('복지')||nLower.includes('이지웰')||nLower.includes('베네피아'))guessedType='폐쇄몰';
else if(nLower.includes('공구')||nLower.includes('공동구매'))guessedType='공동구매';
else if(nLower.includes('n배송')||nLower.includes('스마트스토어')||nLower.includes('도착보장'))guessedType='N배송';
map.set(v.name,{defaultNote:v.note||'',vendorType:guessedType,aliases:[]});
}
});
});
vendorDirectory=Array.from(map.entries()).map(([name,info])=>({
name,
defaultNote:info.defaultNote||'',
vendorType:info.vendorType||'일반거래처',
aliases:Array.from(new Set((info.aliases||[]).map(a=>String(a||'').trim()).filter(Boolean)))
}));
}
