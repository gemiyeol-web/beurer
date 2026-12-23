function normalizeVendorForMatch(str){
return String(str||'')
.trim()
.replace(/\(주\)|㈜|주식회사|\(유\)|유한회사/gi,'')
.replace(/[\s\-_\[\]\(\)\{\}\/·.,'"`]/g,'')
.toLowerCase();
}
function findRegisteredVendor(vendorName){
const vName=String(vendorName||'').trim();
if(!vName)return null;
const normTarget=normalizeVendorForMatch(vName);
if(!normTarget)return null;
const matches=(vendorDirectory||[]).filter(v=>{
const names=[v.name,...(Array.isArray(v.aliases)?v.aliases:[])];
return names.some(n=>normalizeVendorForMatch(n)===normTarget);
});
if(matches.length===1)return matches[0];
if(matches.length>1){
  const _sc=(v)=>{let s=0;if(v.defaultNote!=="주문서 업로드 자동인식")s+=4;if(v.vendorType&&v.vendorType!=="일반거래처")s+=3;if(typeof buyPoVendorTypeFilter!=="undefined"&&buyPoVendorTypeFilter&&buyPoVendorTypeFilter!=="ALL"&&!String(buyPoVendorTypeFilter).startsWith("VENDOR:")&&v.vendorType===buyPoVendorTypeFilter)s+=5;return s;};
  return matches.slice().sort((a,b)=>_sc(b)-_sc(a))[0];
}
for(let i=0;i<products.length;i++){
const p=products[i];
const pv=(p.vendors||[]).find(v=>normalizeVendorForMatch(v.name)===normTarget);
if(pv){
syncVendorDirectoryFromProducts();
return(vendorDirectory||[]).find(v=>normalizeVendorForMatch(v.name)===normTarget)||{name:pv.name,defaultNote:pv.note||'',vendorType:'일반거래처',aliases:[]};
}
}
return null;
}
function getVendorAliasCandidates(vendorName){
const target=normalizeVendorForMatch(vendorName);
if(!target||target.length<3)return[];
return(vendorDirectory||[]).filter(v=>{
const canonical=normalizeVendorForMatch(v.name);
if(!canonical||canonical===target)return false;
return Math.min(canonical.length,target.length) >= 3&&(canonical.includes(target)||target.includes(canonical));
});
}
function applyVendorAlias(aliasName,canonicalName){
const alias=String(aliasName||'').trim();
const canonical=(vendorDirectory||[]).find(v=>normalizeVendorForMatch(v.name)===normalizeVendorForMatch(canonicalName));
if(!alias||!canonical)return false;
const normAlias=normalizeVendorForMatch(alias);
const normCanonical=normalizeVendorForMatch(canonical.name);
if(!normAlias||normAlias===normCanonical)return false;
const owner=(vendorDirectory||[]).find(v=>normalizeVendorForMatch(v.name)===normAlias||(v.aliases||[]).some(a=>normalizeVendorForMatch(a)===normAlias));
if(owner===canonical)return false;
let mergedOwnerAliases=[];
if(owner&&owner!==canonical){
mergedOwnerAliases=[owner.name,...(owner.aliases||[])];
const ownerIdx=vendorDirectory.indexOf(owner);
if(ownerIdx>=0){
if(!canonical.defaultNote&&owner.defaultNote)canonical.defaultNote=owner.defaultNote;
vendorDirectory.splice(ownerIdx,1);
}
}
canonical.aliases=Array.from(new Set([...(canonical.aliases||[]),alias,...mergedOwnerAliases].map(a=>String(a||'').trim()).filter(a=>a&&normalizeVendorForMatch(a)!==normCanonical)));
if(selectedPoVendor&&normalizeVendorForMatch(selectedPoVendor)===normAlias)selectedPoVendor=canonical.name;
if(selectedBuyPoManualVendors.size>0){const nextM=new Set();selectedBuyPoManualVendors.forEach(vn=>nextM.add(normalizeVendorForMatch(vn)===normAlias?canonical.name:vn));selectedBuyPoManualVendors=nextM;}
const entryMap=new Map();
(buyPoEntries||[]).forEach(entry=>{
const vendor=normalizeVendorForMatch(entry.vendorName)===normAlias?canonical.name:entry.vendorName;
const key=`${normalizeVendorForMatch(vendor)}__${entry.prodId}`;
const prior=entryMap.get(key);
if(prior)prior.qty=(Number(prior.qty)||0)+(Number(entry.qty)||0);
else entryMap.set(key,{...entry,vendorName:vendor,qty:Number(entry.qty)||0});
});
buyPoEntries=Array.from(entryMap.values());
(products||[]).forEach(product=>{
const rows=(product.vendors||[]).map(row=>({...row,
name:normalizeVendorForMatch(row.name)===normAlias?canonical.name:row.name
}));
const seen=new Set();
product.vendors=rows.filter(row=>{
const key=`${normalizeVendorForMatch(row.name)}__${String(row.note||'').trim()}__${Number(row.supplyPrice)||0}`;
if(seen.has(key))return false;
seen.add(key);
return true;
});
});
return true;
}
function validateVendorIdentity(name,aliases,excludeIndex=-1){
const proposedName=String(name||'').trim();
const proposedAliases=Array.from(new Set((aliases||[]).map(a=>String(a||'').trim()).filter(a=>a&&normalizeVendorForMatch(a)!==normalizeVendorForMatch(proposedName))));
const proposed=[proposedName,...proposedAliases].map(value=>({value,norm:normalizeVendorForMatch(value)})).filter(x=>x.norm);
const localSeen=new Set();
for(const item of proposed){
if(localSeen.has(item.norm))return`대표 판매처명 또는 거래처 '${item.value}'이(가) 중복 입력되었습니다.`;
localSeen.add(item.norm);
}
for(let i=0;i<(vendorDirectory||[]).length;i++){
if(i===excludeIndex)continue;
const other=vendorDirectory[i];
const identities=[other.name,...(other.aliases||[])];
for(const value of identities){
const norm=normalizeVendorForMatch(value);
if(norm&&localSeen.has(norm))return`'${value}'은(는) 이미 '${other.name}' 거래처에 등록되어 있습니다.`;
}
}
return'';
}
function openVendorAliasSuggestionModal(proposals){
const rows=proposals.map((item,idx)=>{
const options=(item.candidates||[]).map(v=>`<option value="${esc(v.name)}" ${v.name===item.candidate?'selected':''}>${esc(v.name)}</option>`).join('');
return`<div class="p-3 rounded-xl border border-amber-200 bg-amber-50/60 space-y-2" data-alias="${esc(item.alias)}">
<div class="text-xs"><span class="font-bold text-slate-500">엑셀 거래처명</span> <strong class="text-slate-900">${esc(item.alias)}</strong> <span class="text-slate-400">(${item.count}건)</span></div>
<div class="flex flex-col sm:flex-row gap-2 items-center"><span class="text-xs font-bold text-indigo-700 shrink-0">연결할 대표 판매처명</span><select id="vendor-alias-target-${idx}" class="flex-1 w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs">${options}</select>
<button type="button" onclick="confirmOneVendorAlias(${idx})" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">거래처 추가</button></div>
</div>`;
}).join('');
window.pendingVendorAliasProposals=proposals;
openModal('<i class="fa-solid fa-wand-magic-sparkles text-amber-600 mr-1.5"></i> 유사 거래처명 발견',`<div class="space-y-3"><p class="text-xs text-slate-600">엑셀 거래처명과 비슷한 등록 거래처를 찾았습니다. 동일 거래처가 맞는지 확인한 뒤 별칭으로 연결해 주세요. 연결하면 발주 수량은 다시 합산되고 기존 공급가와 비고는 보존됩니다.</p>${rows}<p class="text-[10px] text-slate-500">별칭을 등록하지 않으면 기존 거래처명과 별도로 유지됩니다. 유사 후보가 여러 개면 반드시 직접 확인해 선택해 주세요.</p></div>`);
}
function confirmOneVendorAlias(idx){
const item=(window.pendingVendorAliasProposals||[])[idx];
const target=document.getElementById(`vendor-alias-target-${idx}`)?.value;
if(!item||!target)return;
if(!applyVendorAlias(item.alias,target))return showToast('별칭을 등록하지 못했습니다. 이미 다른 거래처에 등록되어 있는지 확인해 주세요.','warning');
saveToStorage();
refreshAllViews();
showToast(`'${item.alias}'을(를) '${target}'의 별칭으로 등록했습니다.`);
const card=document.querySelector(`[data-alias="${CSS.escape(item.alias)}"]`);
if(card)card.remove();
if(!document.querySelector('#modal-body [data-alias]'))closeModal();
}
function getVendorTypeByName(vendorName){
const vName=String(vendorName||'').trim();
if(!vName)return'미지정';
const found=findRegisteredVendor(vName);
if(found&&found.vendorType)return found.vendorType;
const nLower=vName.toLowerCase();
if(nLower.includes('폐쇄')||nLower.includes('복지')||nLower.includes('이지웰')||nLower.includes('베네피아'))return'폐쇄몰';
if(nLower.includes('공구')||nLower.includes('공동구매'))return'공동구매';
if(nLower.includes('n배송')||nLower.includes('스마트스토어')||nLower.includes('도착보장'))return'N배송';
return'일반거래처';
}
function isVendorNameMatch(vNameA,vNameB){
const regA=findRegisteredVendor(vNameA);
const regB=findRegisteredVendor(vNameB);
const a=normalizeVendorForMatch(regA?regA.name:vNameA);
const b=normalizeVendorForMatch(regB?regB.name:vNameB);
if(!a||!b)return false;
return a===b;
}
function isVendorAllowedByBuyPoSelection(vendorName){
const vTrim=String(vendorName||'').trim();
const regVendor=findRegisteredVendor(vTrim);
const canonicalName=regVendor?regVendor.name:vTrim;
const resolvedType=regVendor?(regVendor.vendorType||'일반거래처'):getVendorTypeByName(vTrim);
if(selectedBuyPoManualVendors.size>0){
if(!vTrim)return false;
for(const selV of selectedBuyPoManualVendors){
if(isVendorNameMatch(canonicalName,selV)||isVendorNameMatch(vTrim,selV)){
return true;
}
}
return false;
}
if(String(buyPoVendorTypeFilter||'').startsWith('VENDOR:')){
if(!vTrim)return false;
const targetVendor=buyPoVendorTypeFilter.slice(7).trim();
return isVendorNameMatch(canonicalName,targetVendor)||isVendorNameMatch(vTrim,targetVendor);
}
if(buyPoVendorTypeFilter&&buyPoVendorTypeFilter!=='ALL'){
if(!vTrim)return false;
if(buyPoVendorTypeFilter==="폐쇄몰"){return Boolean((regVendor&&regVendor.vendorType==="폐쇄몰")||resolvedType==="폐쇄몰");}
return resolvedType===buyPoVendorTypeFilter;
}
return true;
}
const QUICK_NAV_ITEMS=[
{title:"상품 정보 뷰어",description:"상품 조회, 코드 복사, 즐겨찾기",section:"상품",icon:"fa-eye",focusId:"viewer-search-input",action:()=>switchTab("viewer")},
{title:"상품 정보 관리",description:"상품 등록, 단가, 거래처 관리",section:"상품",icon:"fa-pen-ruler",focusId:"manager-search-input",action:()=>switchTab("manager")},
{title:"제품 비교",description:"상품 사양과 가격 비교",section:"상품",icon:"fa-table-columns",focusId:"compare-search-input",action:()=>switchTab("compare")},
{title:"N배송 납품 관리",description:"파렛트 수량 계산과 발주서",section:"N배송",icon:"fa-truck-ramp-box",focusId:"ndelivery-step1-search",action:()=>{openNDeliveryWithSubTab("delivery");window.uxDeliveryPicker?.(true)}},
{title:"N배송 재고 관리",description:"안전재고와 품절 위험 확인",section:"N배송",icon:"fa-boxes-stacked",focusId:"stock-search-input",action:()=>openNDeliveryWithSubTab("stock")},
{title:"보이러 매출 분석",description:"주문 데이터와 기간별 매출",section:"N배송",icon:"fa-chart-line",focusId:"sales-filter-search",action:()=>openNDeliveryWithSubTab("sales")},
{title:"공급 발주서",description:"거래처별 공급 발주 작성",section:"발주",icon:"fa-file-invoice",focusId:"po-picker-search",action:()=>{switchTab("po");switchPoSubTab("supply")}},
{title:"매입 발주서",description:"주문서 업로드와 거래처별 취합",section:"발주",icon:"fa-file-excel",focusId:"buy-po-picker-search",action:()=>{switchTab("po");switchPoSubTab("purchase")}}
];
let quickNavVisibleItems=[];
let quickNavActiveIndex=0;
function renderQuickNav(){
 const input=document.getElementById("quick-nav-input");
 const results=document.getElementById("quick-nav-results");
 if(!input||!results)return;
 const query=input.value.trim().toLocaleLowerCase();
 quickNavVisibleItems=QUICK_NAV_ITEMS.filter(item=>(item.title+" "+item.description+" "+item.section).toLocaleLowerCase().includes(query));
 quickNavActiveIndex=0;
 results.replaceChildren();
 if(quickNavVisibleItems.length===0){
  const empty=document.createElement("div");empty.className="p-8 text-center text-sm text-slate-500";empty.textContent="일치하는 화면이 없습니다.";results.appendChild(empty);return;
 }
 quickNavVisibleItems.forEach((item,index)=>{
  const button=document.createElement("button");button.type="button";button.className="quick-nav-option";button.setAttribute("role","option");button.setAttribute("aria-selected",index===0?"true":"false");
  const icon=document.createElement("span");icon.className="quick-nav-icon";const iconEl=document.createElement("i");iconEl.className="fa-solid "+item.icon;icon.appendChild(iconEl);
  const textWrap=document.createElement("span");textWrap.className="min-w-0";const title=document.createElement("span");title.className="block text-sm font-extrabold text-slate-800";title.textContent=item.title;const description=document.createElement("span");description.className="block truncate text-xs text-slate-500 mt-0.5";description.textContent=item.description;textWrap.append(title,description);
  const meta=document.createElement("span");meta.className="quick-nav-meta";meta.textContent=item.section;
  button.append(icon,textWrap,meta);button.addEventListener("click",()=>runQuickNavAction(index));results.appendChild(button);
 });
}
