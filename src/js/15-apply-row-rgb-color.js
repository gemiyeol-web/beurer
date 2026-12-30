function applyRowRgbColor(idx){
const r=Math.max(0,Math.min(255,Number(document.getElementById(`cat-r-${idx}`)?.value)||0));
const g=Math.max(0,Math.min(255,Number(document.getElementById(`cat-g-${idx}`)?.value)||0));
const b=Math.max(0,Math.min(255,Number(document.getElementById(`cat-b-${idx}`)?.value)||0));
updateCategoryColor(idx,`rgb(${r}, ${g}, ${b})`);
}
function addNewCategory(){
const val=document.getElementById('new-category-input').value.trim();
const selKey=document.getElementById('new-category-color')?.value||'sky';
if(!val)return;
let finalColor=selKey;
if(selKey==='custom'){
const r=Math.max(0,Math.min(255,Number(document.getElementById('new-cat-r')?.value)||0));
const g=Math.max(0,Math.min(255,Number(document.getElementById('new-cat-g')?.value)||0));
const b=Math.max(0,Math.min(255,Number(document.getElementById('new-cat-b')?.value)||0));
finalColor=`rgb(${r}, ${g}, ${b})`;
}
if(!categories.includes(val)){
categories.push(val);
categoryColors[val]=finalColor;
saveToStorage();
refreshAllViews();
openCategoryModal();
showToast(`'${val}' 카테고리와 카드칩 색상이 추가되었습니다.`);
}else{
showToast('이미 존재하는 카테고리입니다.','warning');
}
}
function updateCategoryColor(idx,newColorKey){
const catName=categories[idx];
if(!catName)return;
categoryColors[catName]=newColorKey;
saveToStorage();
refreshAllViews();
openCategoryModal();
showToast(`'${catName}' 카드칩 색상이 변경되었습니다.`);
}
function renameCategory(idx){
const oldName=categories[idx];
const newName=document.getElementById(`cat-edit-input-${idx}`).value.trim();
const selColor=document.getElementById(`cat-color-select-${idx}`).value;
if(!newName)return;
let finalColor=selColor;
if(selColor==='custom'){
const r=Math.max(0,Math.min(255,Number(document.getElementById(`cat-r-${idx}`)?.value)||0));
const g=Math.max(0,Math.min(255,Number(document.getElementById(`cat-g-${idx}`)?.value)||0));
const b=Math.max(0,Math.min(255,Number(document.getElementById(`cat-b-${idx}`)?.value)||0));
finalColor=`rgb(${r}, ${g}, ${b})`;
}
const prevColor=categoryColors[oldName];
delete categoryColors[oldName];
categoryColors[newName]=finalColor||prevColor||'sky';
categories[idx]=newName;
products.forEach(p=>{if(p.category===oldName)p.category=newName;});
if(viewerCategory===oldName)viewerCategory=newName;
saveToStorage();
refreshAllViews();
openCategoryModal();
showToast(`'${newName}' 카테고리명 및 색상이 반영되었습니다.`);
}
function deleteCategory(idx){
if(categories.length<=1)return showToast('최소 1개의 카테고리는 유지되어야 합니다.','warning');
const removed=categories[idx];
const fallbackCat=categories[idx===0?1:0];
let moved=0;
products.forEach(p=>{if(p.category===removed){p.category=fallbackCat;moved++;}});
categories.splice(idx,1);
delete categoryColors[removed];
if(viewerCategory===removed)viewerCategory='ALL';
saveToStorage();
refreshAllViews();
openCategoryModal();
showToast(moved>0?`'${removed}' 카테고리가 삭제되어 소속 상품 ${moved}종이 '${fallbackCat}'(으)로 이동되었습니다.`:`'${removed}' 카테고리가 삭제되었습니다.`,'info');
}
function renderTemplateSelectInEditor(){
const sel=document.getElementById('editor-template-select');
if(!sel)return;
sel.innerHTML=Object.keys(specTemplates).map(tName=>`<option value="${esc(tName)}">${esc(tName)} (${specTemplates[tName].length}개 항목)</option>`).join('');
}
function applySelectedTemplateToEditor(){
const tName=document.getElementById('editor-template-select')?.value;
if(!tName||!specTemplates[tName])return;
const existingMap={};
document.querySelectorAll('.spec-editor-row').forEach(row=>{
const k=row.querySelector('.spec-key-input').value.trim();
const v=row.querySelector('.spec-val-input').value.trim();
if(k)existingMap[k]=v;
});
const container=document.getElementById('editor-specs-list');
container.innerHTML='';
specTemplates[tName].forEach(key=>addSpecRowInEditor(key,existingMap[key]||''));
markManagerDirty();
showToast(`'${tName}' 스펙 양식이 적용되었습니다!`);
}
function openSpecTemplateModal(){
const templateItemsHtml=Object.entries(specTemplates).map(([tName,keys])=>`
<div class="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
<div class="flex items-center justify-between gap-2">
<strong class="text-xs font-bold text-slate-800"><i class="fa-solid fa-layer-group text-indigo-600 mr-1"></i>${esc(tName)} <span class="text-[11px] text-slate-400 font-normal">(${keys.length}개 항목)</span></strong>
<div class="flex items-center gap-1.5">
<button type="button" onclick="loadSpecTemplateForEdit('${escJs(tName)}')" class="ui-micro-btn bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white font-bold transition">
<i class="fa-solid fa-pen"></i> 양식 수정
</button>
<button type="button" onclick="deleteSpecTemplate('${escJs(tName)}')" class="ui-micro-btn bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold transition">
삭제
</button>
</div>
</div>
<p class="text-[11px] text-slate-600 leading-relaxed">${keys.map(esc).join(' · ')}</p>
</div>
`).join('');
const bodyHtml=`
<div class="space-y-4">
<p class="text-xs text-slate-600">하단 목록에서 <strong>[양식 수정]</strong> 버튼을 누르면 등록된 양식의 이름과 스펙 항목들을 자유롭게 수정·저장할 수 있습니다.</p>
<div class="bg-indigo-50/60 p-3.5 rounded-xl border border-indigo-200 space-y-2.5">
<div class="flex items-center justify-between">
<h4 id="tmpl-form-mode-title" class="text-xs font-extrabold text-indigo-950">+ 새 상품등록 스펙 양식(템플릿) 추가 / 수정</h4>
<button data-desk-reset="form" title="입력창 초기화" type="button" onclick="resetSpecTemplateForm()" class="ui-micro-btn bg-white text-slate-500 hover:text-slate-800 font-semibold">입력 초기화</button>
</div>
<input type="hidden" id="editing-tmpl-original-name" value="">
<input type="text" id="new-tmpl-name" placeholder="양식 이름 (예: 스마트 체중계 양식)" class="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900">
<textarea id="new-tmpl-keys" rows="3" placeholder="쉼표(,) 또는 줄바꿈으로 스펙 항목명을 구분해 입력하세요." class="w-full p-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"></textarea>
<button type="button" id="btn-save-spec-tmpl" onclick="saveNewSpecTemplate()" class="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold shadow-2xs transition">
스펙 양식 저장하기
</button> </div> <div class="space-y-2 max-h-64 overflow-y-auto pr-1">${templateItemsHtml}</div> </div>
`;
openModal('<i class="fa-solid fa-clipboard-list text-indigo-600 mr-1.5"></i> 상품등록 양식(템플릿) 추가 및 수정 관리',bodyHtml);
}
function loadSpecTemplateForEdit(tName){
const keys=specTemplates[tName];
if(!keys)return;
const origInput=document.getElementById('editing-tmpl-original-name');
const nameInput=document.getElementById('new-tmpl-name');
const keysInput=document.getElementById('new-tmpl-keys');
const titleEl=document.getElementById('tmpl-form-mode-title');
const btnEl=document.getElementById('btn-save-spec-tmpl');
if(origInput)origInput.value=tName;
if(nameInput)nameInput.value=tName;
if(keysInput)keysInput.value=keys.join(', ');
if(titleEl)titleEl.innerHTML=`<span class="text-amber-700"><i class="fa-solid fa-pen-to-square mr-1"></i>기존 양식 수정 중: '${esc(tName)}'</span>`;
if(btnEl){
btnEl.textContent=`'${tName}' 양식 수정사항 저장하기`;
btnEl.className='w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold shadow-2xs transition';
}
if(keysInput)keysInput.focus();
}
function resetSpecTemplateForm(){
const origInput=document.getElementById('editing-tmpl-original-name');
const nameInput=document.getElementById('new-tmpl-name');
const keysInput=document.getElementById('new-tmpl-keys');
const titleEl=document.getElementById('tmpl-form-mode-title');
const btnEl=document.getElementById('btn-save-spec-tmpl');
if(origInput)origInput.value='';
if(nameInput)nameInput.value='';
if(keysInput)keysInput.value='';
if(titleEl)titleEl.textContent='+ 새 상품등록 스펙 양식(템플릿) 추가 / 수정';
if(btnEl){
btnEl.textContent='스펙 양식 저장하기';
btnEl.className='w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold shadow-2xs transition';
}
}
function saveNewSpecTemplate(){
const origName=document.getElementById('editing-tmpl-original-name')?.value.trim()||'';
const name=document.getElementById('new-tmpl-name').value.trim();
const rawKeys=document.getElementById('new-tmpl-keys').value.trim();
if(!name||!rawKeys)return showToast('양식 이름과 스펙 항목들을 모두 입력해 주세요.','warning');
const keys=rawKeys.split(/[,|\n]/).map(s=>s.trim()).filter(Boolean);
if(!keys.length)return;
if(origName&&origName!==name&&specTemplates[origName]){
const updatedObj={};
Object.keys(specTemplates).forEach(k=>{
if(k===origName)updatedObj[name]=keys;
else updatedObj[k]=specTemplates[k];
});
specTemplates=updatedObj;
}else{
specTemplates[name]=keys;
}
saveToStorage();
renderTemplateSelectInEditor();
openSpecTemplateModal();
showToast(origName?`'${name}' 양식이 성공적으로 수정되었습니다!` :`'${name}' 새 양식이 등록되었습니다!`);
}
function deleteSpecTemplate(tName){
if(Object.keys(specTemplates).length<=1)return showToast('최소 1개의 기본 양식은 유지해야 합니다.','warning');
delete specTemplates[tName];
saveToStorage();
renderTemplateSelectInEditor();
openSpecTemplateModal();
showToast(`'${tName}' 양식이 삭제되었습니다.`,'info');
}
function resetViewerFilters(){
viewerCategory='ALL';
const favEl=document.getElementById('viewer-filter-favorite');
const ndEl=document.getElementById('viewer-filter-ndelivery');
const sEl=document.getElementById('viewer-search-input');
if(favEl)favEl.checked=false;
if(ndEl)ndEl.checked=false;
if(sEl)sEl.value='';
hideSearchAutocomplete('viewer-autocomplete-list');
renderCategoryPillsAndSelects();
renderViewerCatalog();
renderViewerDetail();
showToast('뷰어 검색 및 필터가 초기화되었습니다.','info');
}
function hideSearchAutocomplete(dropdownId){
const el=document.getElementById(dropdownId);
if(el)el.classList.add('hidden');
}
let _dirtyCheckTimer=null;
function checkAndUpdateManagerDirtyState(){
if(_dirtyCheckTimer)clearTimeout(_dirtyCheckTimer);
_dirtyCheckTimer=setTimeout(()=>{
_dirtyCheckTimer=null;
markManagerDirty();
},90);
}
function setEditorEcommerceSpecialVal(inputId,textVal){
const el=document.getElementById(inputId);
if(!el)return;
el.value=textVal;
markManagerDirty();
}
function onEditorNDeliveryCheckboxChange(){
const cb=document.getElementById('edit-is-ndelivery');
const isChecked=cb?cb.checked:true;
toggleManagerNDeliveryDimming(isChecked);
markManagerDirty();
}
function getViewerFilteredProducts(){
const q=(document.getElementById('viewer-search-input')?.value||'').trim().toLowerCase();
const favOnly=document.getElementById('viewer-filter-favorite')?.checked||false;
const nOnly=document.getElementById('viewer-filter-ndelivery')?.checked||false;
return products.filter(p=>{
if(viewerCategory!=='ALL'&&p.category!==viewerCategory)return false;
if(favOnly&&!p.isFavorite)return false;
if(nOnly&&(!p.nDelivery||!p.nDelivery.enabled))return false;
if(q){
const bom=getProductBomCode(p);
const matchBasic=[p.name,p.subtitle,p.itemCode,bom,p.barcode,p.memo,p.category].some(f=>String(f||'').toLowerCase().includes(q));
const matchSpecs=Object.entries(p.specs||{}).some(([k,v])=>k.toLowerCase().includes(q)||String(v).toLowerCase().includes(q));
const matchVendors=(p.vendors||[]).some(v=>String(v.name||'').toLowerCase().includes(q)||String(v.note||'').toLowerCase().includes(q));
return matchBasic||matchSpecs||matchVendors;
}
return true;
});
}
