function resetProductsOnly(){
products=JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
categories=[...DEFAULT_CATEGORIES];
categoryColors={...DEFAULT_CATEGORY_COLORS};
syncVendorDirectoryFromProducts();
activeViewerProductId=products[0]?.id||null;
activeManagerProductId=products[0]?.id||null;
saveToStorage();
refreshAllViews();
if(activeManagerProductId)loadProductIntoManager(activeManagerProductId);
showToast('상품 정보 및 단가 자료가 기본 상태로 초기화되었습니다.');
}
function resetNDeliverySimulation(){
const tDays=document.getElementById('sim-target-days');
const sDays=document.getElementById('sim-safety-days');
const dFactor=document.getElementById('sim-demand-factor');
const lBulk=document.getElementById('sim-leadtime-bulk');
if(tDays)tDays.value=21;
if(sDays)sDays.value=0;
if(dFactor)dFactor.value=100;
if(lBulk)lBulk.value=0;
alertThresholdDays=7;
try{localStorage.setItem(STORAGE_KEY_ALERT_DAYS,'7');}catch(e){}
syncAlertThresholdDaysUI();
const lLabel=document.getElementById('sim-leadtime-bulk-label');
if(lLabel)lLabel.textContent='0일 (일괄)';
selectedNDeliveryIds.clear();
products.forEach(p=>{
if(!p.nDelivery)p.nDelivery={};
p.nDelivery.confirmedOrderQty=null;
p.nDelivery.orderPallets=null;
p.nDelivery.leadTimeDays=0;
});
saveToStorage();
updateInventorySimulation();
showToast('N배송 납품 시뮬레이션 조건 및 선택 품목이 빈 상태로 초기화되었습니다.');
}
function resetStockValuesToDefault(){
products.forEach(p=>{
p.currentStock=0;
p.weeklySales=0;
delete p.ndChecks;

});
saveToStorage();
refreshAllViews();
showToast('전 품목의 N배송 현재고 및 주간 판매량 수치가 0으로 초기화되었습니다.');
}
function resetHistoryAndTemplates(){
specTemplates=JSON.parse(JSON.stringify(DEFAULT_SPEC_TEMPLATES));
orderHistory=[];
saveToStorage();
refreshAllViews();
showToast('발주 히스토리 및 상품등록 스펙 양식이 초기화되었습니다.');
}
function renderCategoryPillsAndSelects(){
const viewerBar=document.getElementById('viewer-category-bar');
const allCount=products.length;
let html=`
<button onclick="setViewerCategory('ALL')" class="ui-chip-btn font-bold transition ${viewerCategory==='ALL'?'bg-slate-900 text-white shadow-2xs':'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
전체 (${allCount})
</button>
`;
categories.forEach(cat=>{
const count=products.filter(p=>p.category===cat).length;
const isActive=viewerCategory===cat;
const style=getCategoryStyle(cat);
const btnInlineStyle=isActive?(style.activeBtnStyle||''):(style.pillStyle||'');
const dotInlineStyle=isActive?'':(style.dotStyle||'');
html+=`
<button onclick="setViewerCategory('${escJs(cat)}')" style="${btnInlineStyle}" class="ui-chip-btn font-bold border transition ${isActive?style.activeBtn+' border-transparent':style.pill+' hover:opacity-85'}">
<span class="w-1.5 h-1.5 rounded-full ${isActive?'bg-white':style.dot}" style="${dotInlineStyle}"></span>
<span>${esc(cat)} (${count})</span>
</button>
`;
});
if(viewerBar){
 const refocus=viewerBar.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
 const travel=window.beurerCatMotion?.capture();
 viewerBar.innerHTML=html;
 const index=viewerCategory==='ALL'?0:categories.indexOf(viewerCategory)+1;
 Array.from(viewerBar.children).forEach((btn,i)=>btn.setAttribute('aria-pressed',String(index===i)));
 window.beurerCatMotion?.render(travel,refocus);
}
['stock-category-filter','po-picker-cat','buy-po-picker-cat','ndelivery-picker-cat','compare-cat-filter'].forEach(selId=>{
const sel=document.getElementById(selId);
if(sel){
const cur=sel.value;
const allLabel=(selId==='po-picker-cat'||selId==='buy-po-picker-cat'||selId==='ndelivery-picker-cat')?'전체 구분':'전체 카테고리';
sel.innerHTML=`<option value="ALL">${allLabel}</option>` +categories.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');
sel.value=categories.includes(cur)?cur:'ALL';
}
});
const editCatSelect=document.getElementById('edit-category');
if(editCatSelect){
const cur=editCatSelect.value;
editCatSelect.innerHTML=categories.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');
if(categories.includes(cur))editCatSelect.value=cur;
}
}
function setViewerCategory(cat){
viewerCategory=cat;
renderCategoryPillsAndSelects();
renderViewerCatalog();
}
function syncNewCategoryRgbInputsFromPreset(val){
const parsed=parseColorValueToRgb(val);
const rEl=document.getElementById('new-cat-r');
const gEl=document.getElementById('new-cat-g');
const bEl=document.getElementById('new-cat-b');
const pickerEl=document.getElementById('new-cat-hex-picker');
if(rEl)rEl.value=parsed.r;
if(gEl)gEl.value=parsed.g;
if(bEl)bEl.value=parsed.b;
if(pickerEl)pickerEl.value=parsed.hex;
}
function syncNewCategoryFromHexPicker(hexVal){
const parsed=parseColorValueToRgb(hexVal);
const rEl=document.getElementById('new-cat-r');
const gEl=document.getElementById('new-cat-g');
const bEl=document.getElementById('new-cat-b');
const selEl=document.getElementById('new-category-color');
if(rEl)rEl.value=parsed.r;
if(gEl)gEl.value=parsed.g;
if(bEl)bEl.value=parsed.b;
if(selEl)selEl.value='custom';
}
function syncNewCategoryFromRgbInputs(){
const r=document.getElementById('new-cat-r')?.value||0;
const g=document.getElementById('new-cat-g')?.value||0;
const b=document.getElementById('new-cat-b')?.value||0;
const pickerEl=document.getElementById('new-cat-hex-picker');
const selEl=document.getElementById('new-category-color');
if(pickerEl)pickerEl.value=rgbToHex(r,g,b);
if(selEl)selEl.value='custom';
}
function onRowPresetColorChange(idx,val){
if(val==='custom')return;
const parsed=parseColorValueToRgb(val);
const rEl=document.getElementById(`cat-r-${idx}`);
const gEl=document.getElementById(`cat-g-${idx}`);
const bEl=document.getElementById(`cat-b-${idx}`);
const pEl=document.getElementById(`cat-hex-${idx}`);
if(rEl)rEl.value=parsed.r;
if(gEl)gEl.value=parsed.g;
if(bEl)bEl.value=parsed.b;
if(pEl)pEl.value=parsed.hex;
updateCategoryColor(idx,val);
}
function onRowHexPickerChange(idx,hexVal){
const parsed=parseColorValueToRgb(hexVal);
const rEl=document.getElementById(`cat-r-${idx}`);
const gEl=document.getElementById(`cat-g-${idx}`);
const bEl=document.getElementById(`cat-b-${idx}`);
const selEl=document.getElementById(`cat-color-select-${idx}`);
if(rEl)rEl.value=parsed.r;
if(gEl)gEl.value=parsed.g;
if(bEl)bEl.value=parsed.b;
if(selEl)selEl.value='custom';
updateCategoryColor(idx,`rgb(${parsed.r}, ${parsed.g}, ${parsed.b})`);
}
function onRowRgbInputChange(idx){
const r=Math.max(0,Math.min(255,Number(document.getElementById(`cat-r-${idx}`)?.value)||0));
const g=Math.max(0,Math.min(255,Number(document.getElementById(`cat-g-${idx}`)?.value)||0));
const b=Math.max(0,Math.min(255,Number(document.getElementById(`cat-b-${idx}`)?.value)||0));
const pEl=document.getElementById(`cat-hex-${idx}`);
const selEl=document.getElementById(`cat-color-select-${idx}`);
if(pEl)pEl.value=rgbToHex(r,g,b);
if(selEl)selEl.value='custom';
}
function moveCategoryOrder(idx,direction){
const targetIdx=idx+direction;
if(targetIdx<0||targetIdx >= categories.length)return;
const temp=categories[idx];
categories[idx]=categories[targetIdx];
categories[targetIdx]=temp;
saveToStorage();
refreshAllViews();
openCategoryModal();
showToast(`'${temp}' 카테고리 진열 순서가 변경되었습니다.`);
}
function openCategoryModal(){
const colorOptionsHtml=(selectedColor)=>{
const isCustom=!CATEGORY_COLOR_PALETTE[selectedColor];
return Object.entries(CATEGORY_COLOR_PALETTE).map(([k,v])=>
`<option value="${k}" ${selectedColor===k?'selected':''}>${v.label}</option>`
).join('')+`<option value="custom" ${isCustom?'selected':''}>RGB 직접 지정</option>`;
};
const listHtml=categories.map((c,idx)=>{
const curColor=categoryColors[c]||'sky';
const parsed=parseColorValueToRgb(curColor);
const style=getCategoryStyle(c);
return`
<div class="flex flex-col gap-2 py-3 px-3.5 bg-slate-50 rounded-xl border border-slate-200">
<div class="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
<div class="flex items-center gap-1">
<button type="button" onclick="moveCategoryOrder(${idx}, -1)" ${idx===0?'disabled':''} title="진열 순서 위로 이동" class="ui-icon-btn rounded-lg bg-white border border-slate-200 hover:bg-indigo-50 text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-bold">
<i class="fa-solid fa-arrow-up"></i>
</button>
<button type="button" onclick="moveCategoryOrder(${idx}, 1)" ${idx===categories.length-1?'disabled':''} title="진열 순서 아래로 이동" class="ui-icon-btn rounded-lg bg-white border border-slate-200 hover:bg-indigo-50 text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-bold">
<i class="fa-solid fa-arrow-down"></i>
</button>
<span class="text-[11px] font-mono text-slate-400 px-1">#${idx+1}</span>
</div>
<span class="ui-status-pill font-bold border ${style.pill} whitespace-nowrap" style="${style.pillStyle||''}">${esc(c)}</span>
<input type="text" id="cat-edit-input-${idx}" value="${esc(c)}" class="flex-1 min-w-[130px] bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-800">
<select id="cat-color-select-${idx}" onchange="onRowPresetColorChange(${idx}, this.value)" class="ui-toolbar-select bg-white border border-slate-200 font-bold text-slate-700">
${colorOptionsHtml(curColor)}
</select>
<div class="flex items-center gap-1">
<button type="button" onclick="renameCategory(${idx})" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold whitespace-nowrap">적용</button>
<button type="button" onclick="deleteCategory(${idx})" class="bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold whitespace-nowrap">삭제</button>
</div>
</div>
<div class="flex flex-wrap items-center justify-end gap-2 pt-1.5 border-t border-slate-200/70 text-[11px]">
<span class="text-slate-500 font-semibold">RGB / 컬러피커 상세 지정:</span>
<input type="color" id="cat-hex-${idx}" value="${parsed.hex}" onchange="onRowHexPickerChange(${idx}, this.value)" class="w-7 h-7 rounded cursor-pointer border border-slate-300 bg-white p-0.5" title="색상 피커로 선택">
<div class="inline-flex items-center gap-1 bg-white px-2 py-1 rounded-lg border border-slate-200">
<span class="font-mono font-bold text-rose-600">R</span>
<input type="number" id="cat-r-${idx}" min="0" max="255" value="${parsed.r}" oninput="onRowRgbInputChange(${idx})" class="w-12 text-center bg-slate-50 border border-slate-200 rounded px-1 py-0.5 font-mono font-bold !min-h-0 !h-6">
<span class="font-mono font-bold text-emerald-600 ml-1">G</span>
<input type="number" id="cat-g-${idx}" min="0" max="255" value="${parsed.g}" oninput="onRowRgbInputChange(${idx})" class="w-12 text-center bg-slate-50 border border-slate-200 rounded px-1 py-0.5 font-mono font-bold !min-h-0 !h-6">
<span class="font-mono font-bold text-sky-600 ml-1">B</span>
<input type="number" id="cat-b-${idx}" min="0" max="255" value="${parsed.b}" oninput="onRowRgbInputChange(${idx})" class="w-12 text-center bg-slate-50 border border-slate-200 rounded px-1 py-0.5 font-mono font-bold !min-h-0 !h-6">
</div>
<button type="button" onclick="applyRowRgbColor(${idx})" class="ui-micro-btn bg-slate-800 hover:bg-slate-700 text-white font-bold">RGB 색상 적용</button>
</div>
</div>
`;
}).join('');
const defNew=parseColorValueToRgb('teal');
const bodyHtml=`
<div class="space-y-4">
<p class="text-xs text-slate-600">카테고리 <strong>진열 순서(▲/▼)</strong>를 변경하거나, 프리셋 및 <strong>RGB(0~255) / 컬러피커</strong>로 카드칩 색상을 자유롭게 설정할 수 있습니다.</p>
<div class="bg-indigo-50/60 p-3.5 rounded-xl border border-indigo-200 space-y-2.5">
<div class="flex flex-wrap sm:flex-nowrap gap-2">
<input type="text" id="new-category-input" placeholder="새 카테고리명 입력 (예: 제습/공기청정기)" class="flex-1 px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold">
<select id="new-category-color" onchange="syncNewCategoryRgbInputsFromPreset(this.value)" class="ui-toolbar-select bg-white border border-slate-200 font-bold text-slate-700">
${colorOptionsHtml('teal')}
</select>
<button type="button" onclick="addNewCategory()" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold whitespace-nowrap">+ 카테고리 추가</button>
</div>
<div class="flex flex-wrap items-center gap-2 text-[11px] pt-1">
<span class="font-bold text-indigo-950">신규 카테고리 RGB 지정:</span>
<input type="color" id="new-cat-hex-picker" value="${defNew.hex}" oninput="syncNewCategoryFromHexPicker(this.value)" class="w-7 h-7 rounded cursor-pointer border border-indigo-300 bg-white p-0.5">
<div class="inline-flex items-center gap-1 bg-white px-2 py-1 rounded-lg border border-indigo-200">
<span class="font-mono font-bold text-rose-600">R</span>
<input type="number" id="new-cat-r" min="0" max="255" value="${defNew.r}" oninput="syncNewCategoryFromRgbInputs()" class="w-12 text-center bg-slate-50 border border-slate-200 rounded px-1 py-0.5 font-mono font-bold !min-h-0 !h-6">
<span class="font-mono font-bold text-emerald-600 ml-1">G</span>
<input type="number" id="new-cat-g" min="0" max="255" value="${defNew.g}" oninput="syncNewCategoryFromRgbInputs()" class="w-12 text-center bg-slate-50 border border-slate-200 rounded px-1 py-0.5 font-mono font-bold !min-h-0 !h-6">
<span class="font-mono font-bold text-sky-600 ml-1">B</span>
<input type="number" id="new-cat-b" min="0" max="255" value="${defNew.b}" oninput="syncNewCategoryFromRgbInputs()" class="w-12 text-center bg-slate-50 border border-slate-200 rounded px-1 py-0.5 font-mono font-bold !min-h-0 !h-6">
</div>
</div>
</div>
<div class="space-y-2 max-h-80 overflow-y-auto pr-1">${listHtml}</div>
</div>
`;
openModal('<i class="fa-solid fa-palette text-indigo-600 mr-1.5"></i> 카테고리 진열 순서 및 카드칩 색상(RGB) 설정',bodyHtml);
}
