function isProductEligibleForBuyPo(p){
if(!p)return false;
if(buyPoChannelType==='CLOSED'||buyPoVendorTypeFilter==='폐쇄몰'){
return(Number(p.closedMallPurchasePrice)||0)>0||(buyPoCustomPrices[p.id]!== undefined &&Number(buyPoCustomPrices[p.id])>0);
}
if(buyPoChannelType==='GROUP'||buyPoVendorTypeFilter==='공동구매'){
return(Number(p.groupBuyPurchasePrice)||0)>0||(buyPoCustomPrices[p.id]!== undefined &&Number(buyPoCustomPrices[p.id])>0);
}
if(buyPoChannelType==='NDELIVERY'||buyPoVendorTypeFilter==='N배송'){
return(Number(p.nDelivery?.purchasePrice??p.nDeliveryPurchasePrice)||0)>0||Boolean(p.nDelivery?.enabled)||(buyPoCustomPrices[p.id]!== undefined &&Number(buyPoCustomPrices[p.id])>0);
}
return true;
}
function isProductRegisteredForSelectedPoVendor(p,vendorName=selectedPoVendor){
const vTrim=String(vendorName||'').trim();
if(!vTrim||vTrim==='미지정거래처')return true;
return(p.vendors||[]).some(v=>isVendorNameMatch(v.name,vTrim)&&(Number(v.supplyPrice)||0)>0);
}
function renderPoProductPicker(){
const listEl=document.getElementById('po-product-picker-list');
if(!listEl)return;
const catFilter=document.getElementById('po-picker-cat')?.value||'ALL';
const q=(document.getElementById('po-picker-search')?.value||'').trim().toLowerCase();
const filtered=products.filter(p=>{
if(!isProductRegisteredForSelectedPoVendor(p,selectedPoVendor))return false;
if(catFilter!=='ALL'&&p.category!==catFilter)return false;
if(q){
const bom=getProductBomCode(p);
return[p.name,p.subtitle,p.itemCode,bom,p.barcode,p.category].some(f=>String(f||'').toLowerCase().includes(q));
}
return true;
});
if(filtered.length===0){
const vendorNotice=(selectedPoVendor&&selectedPoVendor!=='미지정거래처')
?`<div class="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">선택하신 <strong>[${esc(selectedPoVendor)}]</strong> 거래처의 공급가가 등록된 상품이 없습니다.<br><span class="text-[11px] text-slate-400 mt-1 block">상품 정보 관리 탭에서 거래처 공급가를 등록하거나 STEP 1에서 다른 거래처를 선택해 주세요.</span></div>`
:`<div class="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">표시할 상품이 없습니다.</div>`;
listEl.innerHTML=vendorNotice;
return;
}
listEl.innerHTML=filtered.map(p=>{
const isSelected=poCart[p.id]!== undefined;
const catStyle=getCategoryStyle(p.category);
const costInfo=getPoProductPurchaseInfo(p);
const supplyInfo=getPoProductSupplyInfo(p,selectedPoVendor);
const unitMargin=supplyInfo.price-costInfo.incVat;
const marginRate=supplyInfo.price>0?((unitMargin/supplyInfo.price)*100).toFixed(1):'0.0';
const hasMultiSupply=supplyInfo.matchedVendors&&supplyInfo.matchedVendors.length>1;
return`
<div onclick="togglePoProduct('${p.id}')" data-selected-card="${isSelected?'1':'0'}" class="v3-product-card p-2.5 rounded-xl border transition cursor-pointer space-y-2">
<div class="flex items-start justify-between gap-2">
<div class="flex items-center gap-2 min-w-0">
<div class="w-4 h-4 rounded flex items-center justify-center flex-shrink-0 border ${isSelected?'bg-violet-600 border-violet-600 text-white':'border-slate-300 bg-white'}">
${isSelected?'<i class="fa-solid fa-check text-[10px]"></i>':''}
</div>
<img ${productSaleAttrs(p)} data-beurer-thumb decoding="async" src="${esc(p.thumbImg)||'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2280%22%20height%3D%2280%22%20viewBox%3D%220%200%2080%2080%22%3E%3Cpath%20fill%3D%22%238594a0%22%20d%3D%22M22%2032l18-10%2018%2010v19L40%2061%2022%2051z%22%2F%3E%3Cpath%20fill%3D%22%23b2c0cb%22%20d%3D%22M22%2032l18-10%2018%2010-18%2010z%22%2F%3E%3Cpath%20fill%3D%22%236b7b8a%22%20d%3D%22M40%2042l18-10v19L40%2061z%22%2F%3E%3Cpath%20fill%3D%22%23e7eef4%22%20d%3D%22M30%2027l4-2%2018%2010v8l-4%202v-8z%22%2F%3E%3C%2Fsvg%3E' }" class="v3-img-self-white w-9 h-9 rounded-lg border border-slate-200 object-contain bg-white flex-shrink-0">
<div class="min-w-0">
<div class="flex items-center gap-1 flex-wrap">
${getSoldOutBadgeHtml(p)}${window.renderSigCatBadge(p.category)}
${hasMultiSupply?`<span class="ui-status-pill font-extrabold bg-indigo-100 text-indigo-800 border border-indigo-200">비고단가 ${supplyInfo.matchedVendors.length}종</span>` :''}
</div>
<h4 class="text-xs font-bold text-slate-900 truncate mt-0.5">${esc(p.name)}</h4>
<p class="text-[10px] text-slate-500 truncate">${esc(p.subtitle||'-')}</p>
</div>
</div>
<div class="text-right flex-shrink-0">
<span class="text-[10px] font-bold ${isSelected?'text-violet-700':'text-slate-400'}">${isSelected?'담김 ('+poCart[p.id]+'개)':'+ 담기'}</span>
</div>
</div>
${hasMultiSupply?`
<div onclick="event.stopPropagation()" class="pt-1">
<select onchange="selectPoVendorPriceOption('${p.id}', this.value, event)" class="w-full px-2 py-1 bg-indigo-50/80 border border-indigo-300 rounded-lg text-[11px] font-extrabold text-indigo-950 focus:outline-none">
${supplyInfo.matchedVendors.map((mv,mIdx)=>{
const noteLabel=String(mv.note||'').trim()||`단가옵션 ${mIdx+1}`;
const vPrefix=(!selectedPoVendor||selectedPoVendor==='미지정거래처')?`[${mv.name}] ` :'';
return`<option value="${mIdx}" ${supplyInfo.selectedIdx===mIdx?'selected':''}>${esc(vPrefix+noteLabel)} — ₩${(Number(mv.supplyPrice)||0).toLocaleString()}</option>`;
}).join('')}
${supplyInfo.selectedIdx===-1?`<option value="CUSTOM" selected>✏️ 직접입력 단가 (₩${supplyInfo.price.toLocaleString()})</option>` :''}
</select>
</div>
` :''}
<div class="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-slate-100 text-[11px]">
<div class="bg-slate-50 px-2 py-1 rounded-lg border border-slate-200">
<span class="text-[10px] text-slate-500 block">① 일반매입(VAT포함)</span>
<strong class="text-slate-900">₩${Math.round((Number(p.purchasePrice)||0)*1.1).toLocaleString()}</strong>
</div>
<div class="bg-indigo-50/50 px-2 py-1 rounded-lg border border-indigo-100 vendor-note-tooltip-wrap">
<span class="text-[10px] text-indigo-700 block truncate">${esc(supplyInfo.note||supplyInfo.sourceLabel)}</span>
<strong class="text-indigo-950">₩${supplyInfo.price.toLocaleString()}</strong>
<div class="vendor-note-tooltip">${esc(supplyInfo.sourceLabel)} · ${esc(supplyInfo.note)}</div>
</div>
<div class="bg-emerald-50/50 px-2 py-1 rounded-lg border border-emerald-100">
<span class="text-[10px] text-emerald-700 block">마진 (${marginRate}%)</span>
<strong class="${unitMargin >= 0?'text-emerald-800':'text-rose-600'}">₩${unitMargin.toLocaleString()}</strong>
</div>
</div>
</div>
`;
}).join('');
}
function onPoItemCustomPurchaseInput(prodId,val){
const num=Math.max(0,Number(val)||0);
poCustomPurchasePrice[prodId]=num;
poItemCostBasis[prodId]='CUSTOM';
saveCartStatesToStorage();
renderPoCartTable();
renderPoProductPicker();
showToast('임의 지정한 적용 매입가(VAT별도)가 반영되었습니다.');
}
let poQuoteRoundUnit=100;
function roundQuotePrice(v,u=poQuoteRoundUnit){const n=Math.max(0,Number(v)||0),r=Math.max(1,Number(u)||1);return Math.round(n/r)*r;}
function onPoQuoteVendorInput(val){
  const s=String(val||"");
  const t=document.getElementById("po-custom-vendor-input");
  if(t&&t.value!==s)t.value=s;
  if(typeof onCustomVendorNameInput==="function")onCustomVendorNameInput(s);
  else{selectedPoVendor=s.trim();saveCartStatesToStorage();renderPoCartTable();}
}
function onPoRowTargetMarginInput(prodId,pctStr){
  const p=products.find(x=>x.id===prodId);if(!p)return;
  const pct=Number(pctStr);
  if(isNaN(pct)||pct<=-50||pct>=95)return showToast("목표 마진율은 -50% ~ 94% 사이로 입력해 주세요.","warning");
  const ci=getPoProductPurchaseInfo(p);
  if(ci.incVat<=0)return showToast("적용 매입가가 0원이라 마진율 역산이 불가합니다.","warning");
  const u=Number(document.getElementById("po-quote-round-unit")?.value)||poQuoteRoundUnit;
  const calc=roundQuotePrice(ci.incVat/(1-pct/100),u);
  poCustomSupplyPrice[prodId]=calc;poSelectedVendorOptionIdx[prodId]=-1;
  saveCartStatesToStorage();renderPoCartTable();renderPoProductPicker();
  showToast(`"${p.name}" 목표 마진 ${pct}% 기준 견적가 ₩${calc.toLocaleString()} 적용`);
}
function applyBulkTargetMarginToPo(preset=null){
  const inp=document.getElementById("po-bulk-margin-input");
  const pct=preset!==null?Number(preset):Number(inp?.value);
  if(preset!==null&&inp)inp.value=String(preset);
  if(isNaN(pct)||pct<=-50||pct>=95)return showToast("목표 마진율(%)을 정확히 입력해 주세요.","warning");
  const list=supplyCartItems();
  if(!list.length)return showToast("먼저 STEP 2에서 상품을 담아주세요.","warning");
  poQuoteRoundUnit=Number(document.getElementById("po-quote-round-unit")?.value)||100;
  let ok=0,skip=0;
  list.forEach(p=>{const ci=getPoProductPurchaseInfo(p);if(ci.incVat<=0){skip++;return;}poCustomSupplyPrice[p.id]=roundQuotePrice(ci.incVat/(1-pct/100),poQuoteRoundUnit);poSelectedVendorOptionIdx[p.id]=-1;ok++;});
  saveCartStatesToStorage();renderPoCartTable();renderPoProductPicker();
  showToast(`담긴 상품 ${ok}종에 목표 마진 ${pct}% 기준 견적가 일괄 적용 완료!${skip>0?` (매입가 0원 ${skip}종 제외)`: ""}`);
}
function applyBulkDiscountRateToPo(){
  const pct=Number(document.getElementById("po-bulk-discount-input")?.value);
  if(isNaN(pct)||pct<0||pct>=95)return showToast("상시가 할인율(0~94%)을 입력해 주세요.","warning");
  const list=supplyCartItems();
  if(!list.length)return showToast("먼저 STEP 2에서 상품을 담아주세요.","warning");
  poQuoteRoundUnit=Number(document.getElementById("po-quote-round-unit")?.value)||100;
  let ok=0,skip=0;
  list.forEach(p=>{const rp=Number(p.ecommercePrices?.regular)||Number(p.ecommercePrices?.consumer)||0;if(rp<=0){skip++;return;}poCustomSupplyPrice[p.id]=roundQuotePrice(rp*(1-pct/100),poQuoteRoundUnit);poSelectedVendorOptionIdx[p.id]=-1;ok++;});
  saveCartStatesToStorage();renderPoCartTable();renderPoProductPicker();
  showToast(`담긴 상품 ${ok}종에 상시가 대비 ${pct}% 할인 견적가 일괄 적용 완료!${skip>0?` (상시가 미등록 ${skip}종 제외)`: ""}`);
}
function copyVendorQuoteToClipboard(){
  const list=supplyCartItems();
  if(!list.length)return showToast("복사할 견적 품목이 없습니다.","warning");
  let sq=0,si=0;
  const rows=[`[보이러 공급 견적 안내 — ${selectedPoVendor||"신규 거래처"} (${todayStr()})]`,"품목코드\t품목명\t상시가(VAT포함)\t견적단가(VAT별도)\t견적단가(VAT포함)\t수량\t합계금액(VAT포함)"];
  list.forEach(p=>{const q=Number(poCart[p.id])||0,rp=Number(p.ecommercePrices?.regular)||Number(p.ecommercePrices?.consumer)||0,ui=Number(getPoProductSupplyInfo(p,selectedPoVendor).price)||0,ue=Math.round(ui/1.1),li=ui*q;sq+=q;si+=li;rows.push(`${p.itemCode||""}\t${p.name||""}\t${rp>0?rp.toLocaleString():"-"}\t${ue.toLocaleString()}\t${ui.toLocaleString()}\t${q}\t${li.toLocaleString()}`);});
  const se=Math.round(si/1.1);
  rows.push(`합계\t총 ${list.length}종\t\t공급가액 ${se.toLocaleString()}원\t부가세 ${(si-se).toLocaleString()}원\t${sq.toLocaleString()}개\t${si.toLocaleString()}원 (VAT포함)`);
  copyTextToClipboard(rows.join("\n"),"고객 전달용 견적서 표(매입가·마진 제외)가 복사되었습니다!");
}
