function confirmDeleteProductFromManager(){
const editId=document.getElementById('edit-product-id').value;
const p=products.find(item=>item.id===editId);
if(!p)return;
const bodyHtml=`<p class="text-sm text-slate-700">정말 <strong>'${esc(p.name)}'</strong> 상품을 삭제하시겠습니까?</p>`;
const footerHtml=`
<button onclick="closeModal()" class="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">취소</button> <button onclick="executeDeleteProduct('${p.id}')" class="bg-rose-600 hover:bg-rose-700 text-white font-bold">삭제 실행</button>
`;
openModal('상품 삭제 확인',bodyHtml,footerHtml);
}
function executeDeleteProduct(prodId){
products=products.filter(p=>p.id!==prodId);
compareIds.delete(prodId);
selectedNDeliveryIds.delete(prodId);
delete poCart[prodId];
buyPoEntries=buyPoEntries.filter(e=>e.prodId!==prodId);
if(activeViewerProductId===prodId)activeViewerProductId=products[0]?.id||null;
if(activeManagerProductId===prodId)activeManagerProductId=products[0]?.id||null;
saveToStorage();
closeModal();
refreshAllViews();
if(activeManagerProductId)loadProductIntoManager(activeManagerProductId);
else startNewProductInManager();
markManagerDirty(false);
showToast('상품이 삭제되었습니다.','info');
}
async function exportProductMasterExcel(){
const rows=products.map((p,idx)=>({
'순번':idx+1,
'품목코드':p.itemCode||'',
'BOM코드':getProductBomCode(p),
'바코드':p.barcode||'',
'상품명':p.name||'',
'서브타이틀':p.subtitle||'',
'구분':p.category||'',
'즐겨찾기':p.isFavorite?'Y':'N',
'품절여부':p.isSoldOut?'Y':'N',
'일반매입가(VAT별도)':p.purchasePrice||0,
'공동구매매입가(VAT별도)':p.groupBuyPurchasePrice||0,
'폐쇄몰매입가(VAT별도)':p.closedMallPurchasePrice||0,
'N배송매입가(VAT별도)':Number(p.nDelivery?.purchasePrice??p.nDeliveryPurchasePrice??0),
'소비자가(VAT포함)':p.ecommercePrices?.consumer??0,
'상시가(VAT포함)':p.ecommercePrices?.regular??0,
'행사가(VAT포함)':p.ecommercePrices?.event??0,
'특별행사가(VAT포함)':p.ecommercePrices?.special??0,
'N배송운영':p.nDelivery?.enabled?'Y':'N',
'현재고':p.currentStock||0,
'주간평균판매량':p.weeklySales||0,
'파렛트당수량':p.nDelivery?.unitsPerPallet||144,
'박스당입수량':p.nDelivery?.unitsPerBox||6,
'박스가로(cm)':p.nDelivery?.boxWidthCm||0,
'박스세로(cm)':p.nDelivery?.boxLengthCm||0,
'박스높이(cm)':p.nDelivery?.boxHeightCm||0,
'박스부피(CBM)':p.nDelivery?.boxCbm||0,
'박스중량(g)':p.nDelivery?.boxWeightG||0,
'리드타임(일)':p.nDelivery?.leadTimeDays??0,
'비고':p.memo||''
}));
await downloadExcelFile(rows,'보이러_상품마스터',`보이러_상품마스터_일괄관리_${todayStr()}.xlsx`,[6,28,18,16,24,22,16,10,10,16,18,18,18,15,15,15,16,10,10,14,14,14,12,12,12,14,12,12,30],'전체 상품 마스터 엑셀 파일이 저장되었습니다!');
}
function handleProductMasterExcelUpload(event){
const file=event.target.files?.[0];
if(!file)return;
const reader=new FileReader();
reader.onload=function(e){
try{
const wb=XLSX.read(new Uint8Array(e.target.result),{ type:'array'});
const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''});
let updated=0,added=0;
const batchStamp=Date.now();
rows.forEach((r,rowIdx)=>{
const bc=String(r['바코드']||'').trim();
const code=String(r['품목코드']||'').trim();
const bom=String(r['BOM코드']||r['BOM']||'').trim();
const name=String(r['상품명']||'').trim();
if(!name&&!code)return;
let target=products.find(p=>(bc&&p.barcode===bc)||(code&&p.itemCode===code)||(bom&&getProductBomCode(p)===bom));
const isNew=!target;
if(isNew){
target={
id:`prod-${batchStamp}-${rowIdx}-${Math.floor(Math.random()*10000)}`,
thumbImg:createProductSvgDataUri(name||code,'','#f8fafc','#4f46e5','NEW'),
purchasePrice:0,groupBuyPurchasePrice:0,closedMallPurchasePrice:0,nDeliveryPurchasePrice:0,
ecommercePrices:{consumer:0,regular:0,event:0,special:0},
currentStock:0,weeklySales:0,nDelivery:{},vendors:[],priceHistory:[],specs:{'모델명':name||code}
};
}
if(name)target.name=name;
if(r['서브타이틀']!=='')target.subtitle=String(r['서브타이틀']);
if(code)target.itemCode=code;
if(bom)target.bomCode=bom;
if(bc)target.barcode=bc;
if(r['즐겨찾기']!=='')target.isFavorite=String(r['즐겨찾기']).toUpperCase()==='Y';
if(r['품절여부']!== undefined &&r['품절여부']!=='')target.isSoldOut=String(r['품절여부']).toUpperCase()==='Y';
if(r['구분']){
const cat=String(r['구분']).trim();
target.category=cat;
if(!categories.includes(cat))categories.push(cat);
}
if(r['일반매입가(VAT별도)']!=='')target.purchasePrice=parseExcelNumber(r['일반매입가(VAT별도)'],0);
if(r['공동구매매입가(VAT별도)']!=='')target.groupBuyPurchasePrice=parseExcelNumber(r['공동구매매입가(VAT별도)'],0);
if(r['폐쇄몰매입가(VAT별도)']!== undefined &&r['폐쇄몰매입가(VAT별도)']!==''){
target.closedMallPurchasePrice=parseExcelNumber(r['폐쇄몰매입가(VAT별도)'],0);
}
if(r['N배송매입가(VAT별도)']!== undefined &&r['N배송매입가(VAT별도)']!==''){
const ndPrice=Math.max(0,parseExcelNumber(r['N배송매입가(VAT별도)'],0));
target.nDeliveryPurchasePrice=ndPrice;
if(!target.nDelivery)target.nDelivery={};
target.nDelivery.purchasePrice=ndPrice;
}
if(!target.ecommercePrices)target.ecommercePrices={};
if(r['소비자가(VAT포함)']!=='')target.ecommercePrices.consumer=parseExcelNumber(r['소비자가(VAT포함)'],0);
const regVal=r['상시가(VAT포함)']!== undefined &&r['상시가(VAT포함)']!==''?r['상시가(VAT포함)']:r['상사가(VAT포함)'];
if(regVal!== undefined &&regVal!=='')target.ecommercePrices.regular=parseExcelNumber(regVal,0);
if(r['행사가(VAT포함)']!=='')target.ecommercePrices.event=parseEcommercePriceValue(r['행사가(VAT포함)']);
if(r['특별행사가(VAT포함)']!=='')target.ecommercePrices.special=parseEcommercePriceValue(r['특별행사가(VAT포함)']);
if(!target.nDelivery)target.nDelivery={};
if(r['N배송운영']!=='')target.nDelivery.enabled=String(r['N배송운영']).toUpperCase()!=='N';
else if(target.nDelivery.enabled=== undefined)target.nDelivery.enabled=true;
if(r['현재고']!==''&&target.nDelivery.enabled)target.currentStock=Math.max(0,Math.round(parseExcelNumber(r['현재고'],0)));
if(r['주간평균판매량']!==''&&target.nDelivery.enabled)target.weeklySales=Math.max(0,Math.round(parseExcelNumber(r['주간평균판매량'],0)));
if(r['비고']!=='')target.memo=String(r['비고']);
target.useStock=Boolean(target.nDelivery.enabled);
if(bom)target.nDelivery.bomCode=bom;
if(r['파렛트당수량']!=='')target.nDelivery.unitsPerPallet=Math.max(1,Number(r['파렛트당수량'])||144);
if(r['박스당입수량']!=='')target.nDelivery.unitsPerBox=Math.max(1,Number(r['박스당입수량'])||6);
if(r['박스가로(cm)']!=='')target.nDelivery.boxWidthCm=Number(r['박스가로(cm)'])||0;
if(r['박스세로(cm)']!=='')target.nDelivery.boxLengthCm=Number(r['박스세로(cm)'])||0;
if(r['박스높이(cm)']!=='')target.nDelivery.boxHeightCm=Number(r['박스높이(cm)'])||0;
if(r['박스부피(CBM)']!==''){
const rawCbm=Number(r['박스부피(CBM)'])||0;
target.nDelivery.boxCbm=rawCbm>10?Number((rawCbm/1000000).toFixed(4)):Number(rawCbm.toFixed(4));
}else{
target.nDelivery.boxCbm=calcBoxCbm(target.nDelivery.boxWidthCm,target.nDelivery.boxLengthCm,target.nDelivery.boxHeightCm);
}
if(r['박스중량(g)']!=='')target.nDelivery.boxWeightG=Number(r['박스중량(g)'])||0;
if(r['리드타임(일)']!=='')target.nDelivery.leadTimeDays=Math.max(0,Number(r['리드타임(일)'])||0);
if(isNew){products.push(target);added++;}
else updated++;
});
saveToStorage();
refreshAllViews();
if(activeManagerProductId)loadProductIntoManager(activeManagerProductId);
showToast(`마스터 엑셀 반영 완료! (기존 수정 ${updated}건 / 신규 추가 ${added}건 · 기존 담아둔 발주 목록 유지)`);
}catch(err){
showToast('마스터 엑셀 업로드 중 오류가 발생했습니다.','danger');
}
event.target.value='';
};
reader.readAsArrayBuffer(file);
}
function toggleCompareItem(prodId){
if(compareIds.has(prodId))compareIds.delete(prodId);
else compareIds.add(prodId);
updateCompareBadge();
renderViewerCatalog();
renderCompareMatrix();
}
function addProductToCompareFromDropdown(prodId){
if(!prodId)return;
const p=products.find(item=>item.id===prodId);
if(!p)return;
if(compareIds.has(prodId)){
showToast(`'${p.name}' 상품은 이미 비교표에 포함되어 있습니다.`,'info');
}else{
compareIds.add(prodId);
updateCompareBadge();
renderViewerCatalog();
renderCompareMatrix();
showToast(`'${p.name}' 상품이 비교표에 추가되었습니다!`);
}
}
function renderCompareDropdownOptions(){}
function updateCompareBadge(){window.uxCompareCount?.();
const badge=document.getElementById('compare-count-badge');
if(badge)badge.textContent=compareIds.size;
}
function selectAllForCompare(){
getViewerFilteredProducts().forEach(p=>compareIds.add(p.id));
updateCompareBadge();
renderViewerCatalog();
renderCompareMatrix();
showToast(`현재 목록의 상품이 비교함에 추가되었습니다. (총 ${compareIds.size}종)`);
}
function selectAllProductsToCompare(){
products.forEach(p=>compareIds.add(p.id));
updateCompareBadge();
renderViewerCatalog();
renderCompareMatrix();
showToast(`전체 ${products.length}종 상품이 비교표에 추가되었습니다.`);
}
function clearCompareSelection(){
compareIds.clear();
updateCompareBadge();
renderViewerCatalog();
renderCompareMatrix();
}
async function exportCompareMatrixToExcel(){
const selectedProducts=products.filter(p=>compareIds.has(p.id));
if(!selectedProducts.length)return showToast('비교할 상품을 먼저 선택해 주세요.','warning');
const allSpecKeys=[];
selectedProducts.forEach(p=>Object.keys(p.specs||{}).forEach(k=>{if(!allSpecKeys.includes(k))allSpecKeys.push(k);}));
const buildRow=(label,fn)=>{
const row={'비교 항목':label};
selectedProducts.forEach(p=>{row[p.name]=fn(p);});
return row;
};
const rows=[
buildRow('서브타이틀',p=>p.subtitle||'-'),
buildRow('품목코드(ERP)',p=>p.itemCode||'-'),
buildRow('N배송 BOM코드',p=>getProductBomCode(p)||'-'),
buildRow('바코드',p=>p.barcode||'-'),
buildRow('구분(카테고리)',p=>p.category||'-'),
buildRow('일반 매입가 (VAT별도 / VAT포함)',p=>{const g=getPurchaseVatIncluded(p.purchasePrice);return`₩${g.exVat.toLocaleString()} (VAT포함 ₩${g.incVat.toLocaleString()})`;}),
buildRow('공동구매 매입가 (VAT별도 / VAT포함)',p=>{const g=getPurchaseVatIncluded(p.groupBuyPurchasePrice);return`₩${g.exVat.toLocaleString()} (VAT포함 ₩${g.incVat.toLocaleString()})`;}),
buildRow('폐쇄몰 매입가 (VAT별도 / VAT포함)',p=>{const g=getPurchaseVatIncluded(p.closedMallPurchasePrice);return`₩${g.exVat.toLocaleString()} (VAT포함 ₩${g.incVat.toLocaleString()})`;}),
buildRow('N배송 매입가 (VAT별도 / VAT포함)',p=>{const g=getPurchaseVatIncluded(p.nDelivery?.purchasePrice??p.nDeliveryPurchasePrice);return`₩${g.exVat.toLocaleString()} (VAT포함 ₩${g.incVat.toLocaleString()})`;}),
buildRow('소비자가 (VAT포함)',p=>formatEcommercePriceDisplay(p.ecommercePrices?.consumer)),
buildRow('상시가 (VAT포함)',p=>formatEcommercePriceDisplay(p.ecommercePrices?.regular)),
buildRow('행사가 (VAT포함)',p=>formatEcommercePriceDisplay(p.ecommercePrices?.event)),
buildRow('특별행사가 (VAT포함)',p=>formatEcommercePriceDisplay(p.ecommercePrices?.special)),
buildRow('N배송 재고 (주간판매량)',p=>!p.nDelivery?.enabled?'N배송미운영':`${p.currentStock}개 (주간 ${p.weeklySales}개)`),
...allSpecKeys.map(k=>buildRow(k,p=>p.specs?.[k]||'-'))
];
await downloadExcelFile(rows,'다중스펙비교표',`보이러_다중스펙비교표_${todayStr()}.xlsx`,[24,...selectedProducts.map(()=>28)],`선택된 ${selectedProducts.length}종 상품의 제품 비교표가 엑셀로 저장되었습니다!`);
}
function renderCompareMatrix(){
window.uxCompareCount?.();
renderCompareDropdownOptions();
const chipsContainer=document.getElementById('compare-selector-chips');
const matrixContainer=document.getElementById('compare-matrix-container');
const highlightDiff=document.getElementById('toggle-diff-highlight')?.checked??true;
const selectedProducts=products.filter(p=>compareIds.has(p.id));
if(chipsContainer){
chipsContainer.innerHTML=selectedProducts.length===0
?`<span class="text-xs text-slate-400">검색창에서 비교할 상품을 선택하세요.</span>`
:selectedProducts.map(p=>{
const catStyle=getCategoryStyle(p.category);
return`
<span class="v3-compare-chip">${window.renderSigCatBadge(p.category,'chip')}<span class="v3-compare-chip-name">${esc(p.name)}</span><button type="button" onclick="toggleCompareItem('${p.id}')" class="v3-compare-chip-close" title="비교에서 제외"><i class="fa-solid fa-xmark"></i></button></span>
`;
}).join('');
}
if(selectedProducts.length===0){
matrixContainer.innerHTML=`<div class="p-12 text-center space-y-3"><i class="fa-solid fa-table-columns text-4xl text-slate-300"></i><p class="text-base font-bold text-slate-700">상단 검색창을 클릭하여 비교할 제품을 선택해 주세요.</p><button onclick="selectAllProductsToCompare()" class="bg-indigo-600 text-white font-bold">전체 상품 한 번에 비교하기</button></div>`;
return;
}
const allSpecKeys=[];
selectedProducts.forEach(p=>Object.keys(p.specs||{}).forEach(k=>{if(!allSpecKeys.includes(k))allSpecKeys.push(k);}));
const isRowDifferent=(getterFn)=>{
if(selectedProducts.length<2)return false;
return new Set(selectedProducts.map(p=>String(getterFn(p)??'-').trim())).size>1;
};
const renderComparisonRow=(label,getterFn,allowDiffHighlight=label.includes('매입가')||label.includes('VAT포함')||label==='N배송 재고 현황')=>{
const diff=allowDiffHighlight&&highlightDiff&&isRowDifferent(getterFn);
return`
<tr class="border-b border-slate-200 hover:bg-slate-50/70 transition ${diff?'diff-highlight':''}"> <th class="${diff?'diff-highlight-sticky':'sticky-col'} py-3 px-4 text-xs font-bold text-slate-700 border-r border-slate-200 min-w-[165px] max-w-[200px]"> <div class="flex items-center justify-between gap-1"> <span>${esc(label)}</span>
${diff?`<span class="text-[10px] bg-amber-500 text-white px-1.5 py-0.2 rounded-full font-bold">차이</span>`:''}
</div> </th>
${selectedProducts.map(p=>`<td class="py-3 px-4 text-xs sm:text-sm text-slate-800 min-w-[230px] border-r border-slate-100 align-top">${getterFn(p)||'<span class="text-slate-300">-</span>'}</td>`).join('')}
</tr>
`;
};
matrixContainer.innerHTML=`
<table class="w-full text-left border-collapse"> <thead> <tr class="border-b-2 border-slate-200 bg-slate-50"> <th class="sticky-col py-4 px-4 text-xs font-bold text-slate-600 uppercase border-r border-slate-200 min-w-[165px]">
비교 항목 \\ 제품 (${selectedProducts.length}종)
</th>
${selectedProducts.map(p=>{
const catStyle=getCategoryStyle(p.category);
return`
<th class="py-4 px-4 min-w-[230px] border-r border-slate-200 bg-white align-top"> <div class="flex flex-col items-center text-center space-y-2"> <div data-z-lg-img-frame="1" class="v3-img-white-box v3-img-large w-28 h-24 rounded-xl bg-slate-50 border border-slate-100 p-1.5 flex items-center justify-center"> <img ${productSaleAttrs(p)} data-beurer-thumb decoding="async" src="${esc(p.thumbImg)||'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2280%22%20height%3D%2280%22%20viewBox%3D%220%200%2080%2080%22%3E%3Cpath%20fill%3D%22%238594a0%22%20d%3D%22M22%2032l18-10%2018%2010v19L40%2061%2022%2051z%22%2F%3E%3Cpath%20fill%3D%22%23b2c0cb%22%20d%3D%22M22%2032l18-10%2018%2010-18%2010z%22%2F%3E%3Cpath%20fill%3D%22%236b7b8a%22%20d%3D%22M40%2042l18-10v19L40%2061z%22%2F%3E%3Cpath%20fill%3D%22%23e7eef4%22%20d%3D%22M30%2027l4-2%2018%2010v8l-4%202v-8z%22%2F%3E%3C%2Fsvg%3E' }" alt="${esc(p.name)}" class="max-h-full max-w-full object-contain"> </div> <div> ${window.renderSigCatBadge(p.category)} <h4 class="text-sm font-bold text-slate-900 mt-1">${esc(p.name)}</h4> <p class="text-[11px] text-slate-500 mt-0.5">${esc(p.subtitle||'-')}</p> </div> <div class="compare-actions flex items-center gap-1 pt-1"> <a href="${esc(p.salesUrl||'#')}" target="_blank" class="ui-micro-btn bg-naver-500 text-white font-bold hover:bg-naver-600">판매페이지</a> <button data-v37-role="neutral" onclick="openProductInManager('${p.id}')" class="ui-micro-btn bg-indigo-50 text-indigo-700 font-bold hover:bg-indigo-100">편집</button> <button data-v37-role="danger" onclick="toggleCompareItem('${p.id}')" class="ui-micro-btn bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-500 font-semibold">제외</button> </div> </div> </th>
`}).join('')}
</tr> </thead> <tbody> <tr class="bg-indigo-50/80 border-b border-indigo-100"> <td colspan="${selectedProducts.length+1}" class="py-2 px-4 text-xs font-bold text-indigo-950"> <i class="fa-solid fa-coins mr-1"></i> 품목코드 · BOM코드 · 매입가(VAT포함 환산) · 이커머스 Price 비교
</td> </tr>
${renderComparisonRow('서브 타이틀',p=>esc(p.subtitle||'-'))}
${renderComparisonRow('품목코드 / BOM / 바코드',p=>{
const bom=getProductBomCode(p);
return`<div class="font-bold text-indigo-900 font-mono">${esc(p.itemCode||'-')}</div>${bom?`<div class="text-xs font-mono font-bold text-teal-800">BOM: ${esc(bom)}</div>` :''}<div class="text-xs font-mono text-emerald-700"><i class="fa-solid fa-barcode mr-1"></i>${esc(p.barcode||'-')}</div>`;
})}
${renderComparisonRow('4대 매입가 (일반/공구/폐쇄몰/N배송)',p=>{
const g=getPurchaseVatIncluded(p.purchasePrice);
const grp=getPurchaseVatIncluded(p.groupBuyPurchasePrice);
const cls=getPurchaseVatIncluded(p.closedMallPurchasePrice);
const ndp=getPurchaseVatIncluded(p.nDelivery?.purchasePrice??p.nDeliveryPurchasePrice);
return`<div>일반: <strong>₩${g.exVat.toLocaleString()}</strong> (VAT포함 ₩${g.incVat.toLocaleString()})</div><div class="text-violet-700">공구: <strong>₩${grp.exVat.toLocaleString()}</strong> (VAT포함 ₩${grp.incVat.toLocaleString()})</div><div class="text-teal-700">폐쇄몰: <strong>₩${cls.exVat.toLocaleString()}</strong> (VAT포함 ₩${cls.incVat.toLocaleString()})</div><div class="text-emerald-700">N배송: <strong>₩${ndp.exVat.toLocaleString()}</strong> (VAT포함 ₩${ndp.incVat.toLocaleString()})</div>`;
})}
${renderComparisonRow('소비자가 (VAT포함)',p=>esc(formatEcommercePriceDisplay(p.ecommercePrices?.consumer)))}
${renderComparisonRow('상시가 (VAT포함)',p=>`<strong class="text-sky-700">${esc(formatEcommercePriceDisplay(p.ecommercePrices?.regular))}</strong>`)}
${renderComparisonRow('행사가 (VAT포함)',p=>`<strong class="text-amber-700">${esc(formatEcommercePriceDisplay(p.ecommercePrices?.event))}</strong>`)}
${renderComparisonRow('특별행사가 (VAT포함)',p=>`<strong class="text-rose-700">${esc(formatEcommercePriceDisplay(p.ecommercePrices?.special))}</strong>`)}
${renderComparisonRow('N배송 재고 현황',p=>!p.nDelivery?.enabled?'<span class="text-slate-400">N배송 미운영</span>':`<strong class="text-indigo-700">${Number(p.currentStock).toLocaleString()}개</strong> (주간: ${p.weeklySales}개 / 일간: 약 ${Math.round((Number(p.weeklySales)||0)/7)}개)`)}
${renderComparisonRow('비고 (특이사항)',p=>esc(p.memo||'-'))}
<tr class="bg-slate-100 border-b border-slate-200"> <td colspan="${selectedProducts.length+1}" class="py-2 px-4 text-xs font-bold text-slate-800"> <i class="fa-solid fa-list-check mr-1"></i> 상세 스펙 항목 전체 비교 (${allSpecKeys.length}개 항목)
</td> </tr>
${allSpecKeys.map(key=>renderComparisonRow(key,p=>esc(p.specs?.[key]||''),true)).join('')}
</tbody> </table>
`;
}
