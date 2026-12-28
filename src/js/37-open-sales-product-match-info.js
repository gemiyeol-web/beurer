function openSalesProductMatchInfo(productId,matchType=''){
const p=products.find(x=>x.id===productId);
if(!p)return showToast('등록된 상품 정보를 찾지 못했습니다.','warning');
const prices=p.ecommercePrices||{},nd=p.nDelivery||{};
const body='<div class="space-y-3"><div class="rounded-xl bg-indigo-50 border border-indigo-100 p-3"><div class="text-base font-extrabold text-slate-900">'+esc(p.name)+'</div><div class="text-xs text-indigo-700 mt-1">매칭 기준: '+esc(matchType||'등록상품')+'</div></div><div class="grid grid-cols-2 gap-2 text-xs"><div class="rounded-lg bg-slate-50 p-2"><div class="text-slate-500">품목코드</div><strong class="font-mono text-slate-900">'+esc(p.itemCode||'-')+'</strong></div><div class="rounded-lg bg-slate-50 p-2"><div class="text-slate-500">BOM 코드</div><strong class="font-mono text-slate-900">'+esc(getProductBomCode(p)||'-')+'</strong></div><div class="rounded-lg bg-slate-50 p-2"><div class="text-slate-500">카테고리</div><strong class="text-slate-900">'+esc(p.category||'-')+'</strong></div><div class="rounded-lg bg-slate-50 p-2"><div class="text-slate-500">바코드</div><strong class="font-mono text-slate-900">'+esc(p.barcode||'-')+'</strong></div><div class="rounded-lg bg-slate-50 p-2"><div class="text-slate-500">일반 매입가</div><strong class="text-slate-900">₩'+(Number(p.purchasePrice)||0).toLocaleString()+'</strong></div><div class="rounded-lg bg-slate-50 p-2"><div class="text-slate-500">판매가</div><strong class="text-slate-900">₩'+(Number(prices.regular)||0).toLocaleString()+'</strong></div><div class="col-span-2 rounded-lg bg-slate-50 p-2"><div class="text-slate-500">서브타이틀</div><strong class="text-slate-900">'+esc(p.subtitle||'-')+'</strong></div></div>'+(p.salesUrl?'<a href="'+esc(p.salesUrl)+'" target="_blank" rel="noopener" class="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:underline"><i class="fa-solid fa-arrow-up-right-from-square"></i> 판매 페이지 열기</a>':'')+'<div class="text-[11px] text-slate-500">N배송 재고 연동: '+(nd.enabled?'사용':'미사용')+'</div></div>';
const footer='<button onclick="closeModal()" class="bg-slate-100 text-slate-700 font-bold">닫기</button><button onclick="closeModal();switchTab(\'manager\');requestSwitchManagerProduct(\''+escJs(p.id)+'\')" class="bg-indigo-600 text-white font-bold"><i class="fa-solid fa-pen"></i> 상품 정보 관리</button>';
openModal('등록 상품 정보',body,footer);
}
function openSalesUnmatchedProductRegistration(pivotKey){
const item=window._salesProductPivotItems?.[pivotKey];
if(!item)return showToast('매출 품목 정보를 찾지 못했습니다. 다시 눌러 주세요.','warning');
const categoryOptions=(categories.length?categories:['기타']).map(cat=>'<option value="'+esc(cat)+'">'+esc(cat)+'</option>').join('');
const checked=(item.shippingTypes||[]).includes('N배송')?' checked':'';
const body='<div class="space-y-3"><div class="rounded-xl bg-amber-50 border border-amber-200 p-3"><div class="font-extrabold text-slate-900">'+esc(item.originalFileName||item.displayName)+'</div><div class="text-xs text-slate-600 mt-1">매출 자료에서 등록상품을 찾지 못했습니다. 상품을 등록하면 판매자 상품코드로 다음부터 자동 매칭됩니다.</div></div><label class="block text-xs font-bold text-slate-700">상품명 <span class="text-rose-600">*</span><input id="sales-register-name" class="mt-1 w-full px-3 py-1.5 border border-slate-300 rounded-lg" value="'+esc(item.originalFileName||item.displayName)+'"></label><label class="block text-xs font-bold text-slate-700">품목코드 (판매자 상품코드)<input id="sales-register-code" class="mt-1 w-full px-3 py-1.5 border border-slate-300 rounded-lg font-mono" value="'+esc(item.rawSellerProductCode||item.itemCode||'')+'"></label><div class="grid grid-cols-2 gap-2"><label class="block text-xs font-bold text-slate-700">카테고리<select id="sales-register-category" class="ui-toolbar-select mt-1 w-full border border-slate-300">'+categoryOptions+'</select></label><label class="block text-xs font-bold text-slate-700">BOM 코드 (선택)<input id="sales-register-bom" class="mt-1 w-full px-3 py-1.5 border border-slate-300 rounded-lg font-mono" value="'+esc(item.bom==='-'?'':item.bom)+'"></label></div><label class="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-100 p-2 text-xs font-bold text-emerald-800"><input id="sales-register-ndelivery" type="checkbox"'+checked+'> N배송 재고·발주 관리에 포함</label><p class="text-[11px] text-slate-500">매입가, 판매가, 규격은 상품 정보 관리에서 나중에 보완할 수 있습니다.</p></div>';
const footer='<button onclick="closeModal()" class="bg-slate-100 text-slate-700 font-bold">취소</button><button onclick="saveUnmatchedSalesProduct(\''+escJs(pivotKey)+'\')" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold"><i class="fa-solid fa-plus"></i> 상품 등록</button>';
openModal('미등록 상품 추가',body,footer);
const category=document.getElementById('sales-register-category');if(category&&categories.includes(item.category))category.value=item.category;
}
function saveUnmatchedSalesProduct(pivotKey){
const item=window._salesProductPivotItems?.[pivotKey];
const name=document.getElementById('sales-register-name')?.value.trim()||'';
const itemCode=document.getElementById('sales-register-code')?.value.trim()||'';
if(!name)return showToast('상품명을 입력해 주세요.','warning');
const normalizedCode=normalizeSalesMatchCode(itemCode);
const duplicate=normalizedCode?products.find(p=>normalizeSalesMatchCode(p.itemCode)===normalizedCode):null;
if(duplicate){closeModal();openSalesProductMatchInfo(duplicate.id,'품목코드 중복');return showToast('같은 품목코드의 상품이 이미 등록되어 있습니다. 기존 상품 정보를 열었습니다.','warning');}
const bomCode=document.getElementById('sales-register-bom')?.value.trim()||'';
const category=document.getElementById('sales-register-category')?.value||categories[0]||'기타';
const nEnabled=!!document.getElementById('sales-register-ndelivery')?.checked;
const id='prod-'+Date.now();
const product={id,name,subtitle:'',itemCode:itemCode||name,bomCode,barcode:'',category,isFavorite:false,salesUrl:'',thumbImg:createProductSvgDataUri(name,'','#f8fafc','#4f46e5','NEW'),purchasePrice:0,groupBuyPurchasePrice:0,closedMallPurchasePrice:0,ecommercePrices:{consumer:0,regular:0,event:0,special:0},useStock:nEnabled,currentStock:0,weeklySales:0,memo:'',nDelivery:{enabled:nEnabled,bomCode,purchasePrice:0,unitsPerBox:6,unitsPerPallet:144,boxWidthCm:0,boxLengthCm:0,boxHeightCm:0,boxCbm:0,boxWeightG:0,leadTimeDays:0,confirmedOrderQty:null,orderPallets:null},vendors:[],priceHistory:[],specs:{}};
products.unshift(product);invalidateProductIndex();syncVendorDirectoryFromProducts();saveToStorage();closeModal();refreshAllViews();renderSalesTab();showToast('상품을 등록했고 매출 품목을 등록상품과 연결했습니다.');
}
function renderSalesProductRegistrationCell(it){
const matched=Boolean(it.isProductMatched&&it.matchedProductId);
const cls=matched?'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-800':'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800';
const label=matched?'매칭':'비매칭';
const action=matched?'openSalesProductMatchInfo(\''+escJs(it.matchedProductId)+'\',\''+escJs(it.matchType)+'\')':'openSalesUnmatchedProductRegistration(\''+escJs(it.key)+'\')';
return '<td class="py-2 px-3 text-center whitespace-nowrap" onclick="event.stopPropagation()"><button type="button" onclick="'+action+'" class="ui-chip-btn border font-extrabold '+cls+'">'+label+'</button></td>';
}
function renderSalesProductPivot(baseFiltered){
const tbody=document.getElementById('sales-product-table-body');
const tfoot=document.getElementById('sales-product-table-foot');
if(!tbody)return;
const productMap={};
baseFiltered.forEach(r=>{
const resolved=resolveSalesRecordProductInfo(r);
const key=getSalesProductGroupKey(r,resolved);
if(!key)return;
if(!productMap[key]){
productMap[key]={
key,
bom:r.bom||'-',
itemCode:resolved.itemCode,
displayName:resolved.displayName,
originalFileName:resolved.originalFileName,
isProductMatched:resolved.isProductMatched,
matchedProductId:resolved.matchedProductId,
matchType:resolved.matchType,
rawSellerProductCode:String(r.sellerProductCode||r.itemCode||'').trim(),
shippingTypes:new Set(),
validOrders:0,
shippedQty:0,
salesVatInc:0,
cancelledOrders:0,
cancelledAmt:0
};
}
productMap[key].shippingTypes.add(getShippingType(r));
if(isCancelledSalesRecord(r)){
if(isPrimarySalesRecord(r))productMap[key].cancelledOrders+=1;
productMap[key].cancelledAmt+=getSalesAmount(r);
}else{
if(isPrimarySalesRecord(r))productMap[key].validOrders+=1;
productMap[key].shippedQty+=(Number(r.shippedQty)||0);
productMap[key].salesVatInc+=getSalesAmount(r);
}
});
const prodSortIcon=document.getElementById('sales-product-sort-icon');
const qtySortIcon=document.getElementById('sales-product-qty-sort-icon');
const salesSortBtn=document.getElementById('sales-product-sort-sales-btn');
const qtySortBtn=document.getElementById('sales-product-sort-qty-btn');
const sortIcon=(field)=>salesProductSortField===field?(salesProductSortOrder==='asc'?'<i class="fa-solid fa-sort-up"></i>':'<i class="fa-solid fa-sort-down"></i>'):'<i class="fa-solid fa-sort"></i>';
if(prodSortIcon){prodSortIcon.className='text-indigo-600 font-extrabold';prodSortIcon.innerHTML=sortIcon('sales');}
if(qtySortIcon){qtySortIcon.className='text-emerald-600 font-extrabold';qtySortIcon.innerHTML=sortIcon('qty');}
if(salesSortBtn&&qtySortBtn){const active='font-bold border bg-indigo-600 text-white border-indigo-600';const inactive='font-bold border bg-white text-slate-600 border-slate-200';salesSortBtn.className=salesProductSortField==='sales'?active:inactive;qtySortBtn.className=salesProductSortField==='qty'?'font-bold border bg-emerald-600 text-white border-emerald-600':inactive;}
const items=Object.values(productMap).sort((a,b)=>{
const diff=salesProductSortField==='qty'?a.shippedQty-b.shippedQty:a.salesVatInc-b.salesVatInc;
if(diff!==0)return salesProductSortOrder==='asc'?diff:-diff;
return salesProductSortField==='qty'?b.salesVatInc-a.salesVatInc:b.shippedQty-a.shippedQty;
});
window._salesProductPivotItems={};items.forEach(it=>{it.shippingTypes=Array.from(it.shippingTypes||[]);window._salesProductPivotItems[it.key]=it;});
document.getElementById('sales-product-count-label').textContent=`총 ${items.length}개 품목 (${salesProductSortField==='sales'?'매출액':'출고수량'} ${salesProductSortOrder==='desc'?'높은순':'낮은순'})`;
if(items.length===0){
deskRows.clear(tbody);
tbody.innerHTML='<tr><td colspan="10" class="py-12 text-center text-slate-400">조건에 일치하는 품목 매출 데이터가 없습니다.</td></tr>';
if(tfoot)tfoot.innerHTML='';
return;
}
const totalSales=items.reduce((acc,it)=>acc+it.salesVatInc,0);
const totalOrders=items.reduce((acc,it)=>acc+it.validOrders,0);
const totalQty=items.reduce((acc,it)=>acc+it.shippedQty,0);
const totalCancelOrd=items.reduce((acc,it)=>acc+it.cancelledOrders,0);
const totalCancelAmt=items.reduce((acc,it)=>acc+it.cancelledAmt,0);
const maxSales=Math.max(...items.map(it=>it.salesVatInc),1);
deskRows.render(tbody,items,(it,idx)=>{
const sharePercent=totalSales>0?((it.salesVatInc/totalSales)*100).toFixed(1):'0.0';
const barWidth=Math.min(100,Math.round((it.salesVatInc/maxSales)*100));
const exVatAmt=Math.round(it.salesVatInc/1.1);
let rankBadge='';
if(idx===0)rankBadge='<span class="w-6 h-6 rounded-full bg-amber-400 text-slate-950 font-black flex items-center justify-center text-xs shadow-sm mx-auto">1</span>';
else if(idx===1)rankBadge='<span class="w-6 h-6 rounded-full bg-slate-300 text-slate-900 font-bold flex items-center justify-center text-xs shadow-sm mx-auto">2</span>';
else if(idx===2)rankBadge='<span class="w-6 h-6 rounded-full bg-amber-700/60 text-white font-bold flex items-center justify-center text-xs shadow-sm mx-auto">3</span>';
else rankBadge=`<span class="text-xs font-bold text-slate-500 mx-auto block text-center">${idx+1}</span>`;
return`
<tr class="hover:bg-indigo-50/30 transition cursor-pointer" onclick="filterBySpecificProduct('${escJs(it.bom!=='-'?it.bom:it.itemCode)}')"> <td class="py-2.5 px-3 text-center">${rankBadge}</td> <td class="py-2.5 px-4"> <div class="flex items-center gap-1.5 flex-wrap"><strong class="text-slate-900 text-xs sm:text-sm">${esc(it.displayName)}</strong></div>
${it.originalFileName&&it.originalFileName!==it.displayName?`<span class="text-[10px] text-slate-400 block mt-0.5">파일원본명: ${esc(it.originalFileName)}</span>` :''}
</td> <td class="py-2.5 px-3 font-mono text-xs font-bold text-indigo-900">${esc(it.itemCode)}</td> <td class="py-2.5 px-3 font-mono text-xs font-extrabold text-emerald-800 bg-emerald-50/50 px-2 py-1 rounded-lg">${esc(it.bom)}</td> <td class="py-2.5 px-3 text-right text-xs font-semibold text-slate-700">${it.validOrders.toLocaleString()}건</td> <td class="py-2.5 px-3 text-right text-xs sm:text-sm font-bold text-slate-900">${it.shippedQty.toLocaleString()}개</td> <td class="py-2.5 px-4 text-right bg-indigo-50/50 border-l border-indigo-100"> <strong class="text-xs sm:text-sm font-black text-indigo-900 block">₩${Math.round(it.salesVatInc).toLocaleString()}</strong> <span class="text-[10px] text-slate-500">VAT미포함 ₩${exVatAmt.toLocaleString()}</span> </td>  <td class="py-2.5 px-4"> <div class="flex items-center gap-2"> <div class="v3-sales-bar-track"><div class="v3-sales-bar-fill" style="width: ${barWidth}%"></div></div> <span class="text-xs font-extrabold text-slate-700 w-12 text-right">${sharePercent}%</span> </div> </td> <td class="py-2.5 px-3 text-center" onclick="event.stopPropagation()"> <button type="button" onclick="filterBySpecificProduct('${escJs(it.bom!=='-'?it.bom:it.itemCode)}')"
class="ui-micro-btn bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white font-bold transition">
추이보기
</button> </td> ${renderSalesProductRegistrationCell(it)} </tr>
`;
},54);
if(tfoot){
tfoot.innerHTML=`
<tr class="bg-slate-100 border-t-2 border-slate-300"> <td colspan="4" class="py-3 px-4 font-extrabold text-slate-900">전체 품목 합계 (${items.length}종)</td> <td class="py-3 px-3 text-right font-extrabold text-slate-900">${totalOrders.toLocaleString()}건</td> <td class="py-3 px-3 text-right font-extrabold text-slate-900">${totalQty.toLocaleString()}개</td> <td class="py-3 px-4 text-right font-black text-indigo-950 bg-indigo-100/60 border-l border-indigo-200">
₩${Math.round(totalSales).toLocaleString()}
<span class="block text-[10px] font-bold text-indigo-800">VAT미포함 ₩${Math.round(totalSales/1.1).toLocaleString()}</span> </td> <td colspan="3" class="py-3 px-4 font-extrabold text-slate-900">100.0%</td> </tr>
`;
}
}
