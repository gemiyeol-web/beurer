function openDirectoryEditor(idx,state){
  const v=vendorDirectory[idx],create=idx===-1;
  if(!create&&!v)return;
  const curProd=currentTab==='manager'&&products.find(p=>p.id===document.getElementById('edit-product-id')?.value);
  const linked=curProd&&v&&curProd.vendors?.find(row=>row.name===v.name);
  const type=v?.vendorType||(!v&&state.channel!=='전체'?state.channel:'일반거래처');
  const opts=directoryChannels.map(c=>`<option ${c===type?'selected':''}>${c}</option>`).join('');
  const nameId=create?'new-vdir-name':`vdir-name-${idx}`,aliasId=create?'new-vdir-aliases':`vdir-alias-${idx}`;
  const lock=create?'':'readonly';
  const form=`<section id="vd-editor">
    <div class="vd-tools"><button type="button" id="vd-back">‹ 목록으로</button>
    ${create?'':`<button type="button" id="vd-unlock" aria-pressed="false">이름 잠금 해제</button>`}</div>
    <div class="vd-fields">
      <label>대표 판매처명<input type="text" id="${nameId}" value="${esc(v?.name)}" ${lock} placeholder="발주서에 표시할 이름"></label>
      <label>판매 채널<select id="${create?'new-vdir-type':`vdir-type-${idx}`}">${opts}</select></label>
    </div>
    <label>엑셀 거래처명<textarea rows="3" id="${aliasId}" ${lock} placeholder="${create?'여러 이름은 쉼표로 구분하세요':'연결된 거래처명 없음'}">${esc(v?.aliases.join(', '))}</textarea></label>
    <p>엑셀의 거래처명이 위 이름 중 하나와 일치하면 이 판매처로 취합합니다.</p>
    ${create?'':`<label>거래처명 추가<input id="vd-append" type="text" placeholder="기존 이름은 유지됩니다. 여러 이름은 쉼표로 구분하세요."></label>`}
    <label>기본 단가 비고<input id="${create?'new-vdir-note':`vdir-note-${idx}`}" type="text" value="${esc(v?.defaultNote)}" placeholder="예) 복지몰 특가"></label>
    ${curProd?`<div class="vd-product"><span>현재 상품 · ${esc(curProd.name)}</span>${linked?`<strong>연결됨 · ${Number(linked.supplyPrice||0).toLocaleString()}원</strong>`:`<label>공급가 (VAT 포함, 원) · 선택<input id="new-vdir-price" type="number" min="1" step="1" placeholder="금액 입력 후 저장하면 연결"></label>`}</div>`:''}
  </section>`;
  openModal(create?'판매처 등록':'판매처 편집',form,
    `${create?'':'<button type="button" id="vd-delete">판매처 삭제</button>'}
    <button type="button" id="vd-cancel">취소</button>
    <button type="button" class="vd-primary" id="vd-save">${create?'판매처 등록':'변경 저장'}</button>`);
  const by=id=>document.getElementById(id);
  const name=by(nameId),alias=by(aliasId);
  const back=()=>openVendorDirectoryModal({...state,name:v?.name});
  by('vd-back').onclick=by('vd-cancel').onclick=back;
  if(!create){
    by('vd-unlock').onclick=e=>{
      const btn=e.currentTarget;
      name.readOnly=alias.readOnly=!name.readOnly;
      btn.setAttribute('aria-pressed',String(!name.readOnly));
      btn.textContent=name.readOnly?'이름 잠금 해제':'이름 다시 잠그기';
      if(!name.readOnly)name.focus();
    };
    by('vd-delete').onclick=()=>deleteVendorFromDirectory(idx);
  }
  by('vd-save').onclick=()=>{
    const price=by('new-vdir-price');
    if(price&&!price.reportValidity())return;
    if(price?.value&&curProd){
      const canonical=normalizeVendorForMatch(name.value);
      if((curProd.vendors||[]).some(row=>normalizeVendorForMatch(row.name)===canonical)||
          Array.from(document.querySelectorAll('.vendor-name-input')).some(input=>normalizeVendorForMatch(input.value)===canonical)){
        return showToast('이 상품에 이미 연결된 판매처입니다. 공급가는 상품 관리에서 수정해 주세요.','warning');
      }
    }
    if(create)return addNewVendorToDirectory();
    const extra=by('vd-append').value.trim();
    const next=by(`vdir-type-${idx}`).value;
    updateVendorInDirectory(idx,extra,{...state,channel:next===type?state.channel:next,name:name.value.trim()});
  };
  (create?name:by(`vdir-type-${idx}`)).focus({preventScroll:true});
}
function addNewVendorToDirectory(){
  const name=document.getElementById("new-vdir-name")?.value.trim();
  const vType=document.getElementById("new-vdir-type")?.value||"일반거래처";
  const note=document.getElementById("new-vdir-note")?.value.trim()||"";
  const aliases=(document.getElementById("new-vdir-aliases")?.value||"").split(",").map(x=>x.trim()).filter(Boolean);
  if(!name)return showToast("추가할 대표 판매처명을 입력해 주세요.","warning");
  const existing=vendorDirectory.find(v=>normalizeVendorForMatch(v.name)===normalizeVendorForMatch(name));
  if(existing&&!window.confirm('이미 등록된 판매처입니다. 기존 거래처명은 유지하고 채널과 입력한 비고를 반영할까요?'))return;
  const existingIdx=existing?vendorDirectory.indexOf(existing):-1;
  const prevType=existing?(existing.vendorType||"일반거래처"):"";
  const finalName=existing?existing.name:name;
  const mergedAliases=Array.from(new Set([...(existing?.aliases||[]),...aliases]));
  const identityError=validateVendorIdentity(finalName,mergedAliases,existingIdx);
  if(identityError)return showToast(identityError,"warning");
  const link=directoryLink();
  pushVdirUndoSnapshot(`${finalName} 추가`,null,finalName,link);
  if(existing){
    existing.vendorType=vType;
    if(note)existing.defaultNote=note;
    existing.aliases=mergedAliases;
  }else{
    vendorDirectory.push({name,defaultNote:note,vendorType:vType,aliases});
  }
  syncBuyPoSelectionAfterVendorChange(finalName,vType,prevType,mergedAliases);
  saveDirectoryLink(link,finalName,note);
  saveToStorage();
  refreshAllViews();
  openVendorDirectoryModal({name:finalName,search:finalName});
  showToast(`"${finalName}" (${vType}) 판매처가 등록 및 저장되었습니다!`);
}
function updateVendorInDirectory(idx,extra="",listState={}){
  const oldItem=vendorDirectory[idx];
  if(!oldItem)return;
  const oldName=oldItem.name;
  const oldType=oldItem.vendorType||"일반거래처";
  const oldAliases=Array.isArray(oldItem.aliases)?oldItem.aliases:[];
  const newName=document.getElementById(`vdir-name-${idx}`)?.value.trim();
  const newType=document.getElementById(`vdir-type-${idx}`)?.value||"일반거래처";
  const newNote=document.getElementById(`vdir-note-${idx}`)?.value.trim()||"";
  const newAliases=Array.from(new Set((document.getElementById(`vdir-alias-${idx}`)?.value||"").split(",").map(x=>x.trim()).filter(Boolean)));
  const known=new Set([newName,...newAliases].map(normalizeVendorForMatch));
  for(const value of extra.split(',').map(s=>s.trim()).filter(Boolean)){
    const key=normalizeVendorForMatch(value);
    if(key&&!known.has(key)){known.add(key);newAliases.push(value);}
  }
  if(!newName)return showToast("대표 판매처명을 비울 수 없습니다.","warning");
  const identityError=validateVendorIdentity(newName,newAliases,idx);
  if(identityError)return showToast(identityError,"warning");
  const newNormSet=new Set([newName,...newAliases].map(x=>normalizeVendorForMatch(x)).filter(Boolean));
  const removedVendors=oldAliases.filter(a=>!newNormSet.has(normalizeVendorForMatch(a)));
  const nameChanged=normalizeVendorForMatch(oldName)!==normalizeVendorForMatch(newName);
  if(nameChanged||removedVendors.length>0){
    const warnLines=[];
    if(nameChanged)warnLines.push(`• 대표 판매처명 변경: "${oldName}" → "${newName}"`);
    if(removedVendors.length>0)warnLines.push(`• 삭제/변경된 거래처: ${removedVendors.join(", ")}`);
    const msg=`[취합 누락 방지 확인]\n아래 기존 이름이 변경되거나 목록에서 사라집니다:\n\n${warnLines.join("\n")}\n\n엑셀 [거래처] 열에 위 이름이 포함되어 있으면 매입 발주서 취합에서 누락될 수 있습니다.\n정말 이대로 저장하시겠습니까?`;
    if(!window.confirm(msg))return;
  }
  const link=directoryLink();
  pushVdirUndoSnapshot(`${oldName} 수정`,oldName,newName,link);
  vendorDirectory[idx]={name:newName,defaultNote:newNote,vendorType:newType,aliases:newAliases};
  products.forEach(p=>{(p.vendors||[]).forEach(v=>{if(v.name===oldName){v.name=newName;if(newNote&&!v.note)v.note=newNote;}});});
  products.forEach(p=>{(p.priceHistory||[]).forEach(h=>{if(h.vendorName===oldName)h.vendorName=newName;});});
  const _aliasNorms=new Set([newName,...newAliases].map(x=>normalizeVendorForMatch(x)).filter(Boolean));
  const _eMap=new Map();
  (buyPoEntries||[]).forEach(e=>{
    const vn=(e.vendorName===oldName||_aliasNorms.has(normalizeVendorForMatch(e.vendorName)))?newName:e.vendorName;
    const k=normalizeVendorForMatch(vn)+"__"+e.prodId;
    const prev=_eMap.get(k);
    if(prev)prev.qty=(Number(prev.qty)||0)+(Number(e.qty)||0);
    else _eMap.set(k,{...e,vendorName:vn,qty:Number(e.qty)||0});
  });
  buyPoEntries=Array.from(_eMap.values());
  if(buyPoVendorTypeFilter===`VENDOR:${oldName}`)buyPoVendorTypeFilter=`VENDOR:${newName}`;
  if(selectedPoVendor===oldName)selectedPoVendor=newName;
  syncBuyPoSelectionAfterVendorChange(newName,newType,oldType,newAliases,oldName);
  document.querySelectorAll(".vendor-editor-row").forEach(row=>{const nInput=row.querySelector(".vendor-name-input");if(nInput&&nInput.value.trim()===oldName)nInput.value=newName;});
  saveDirectoryLink(link,newName,newNote);
  saveToStorage();
  refreshAllViews();
  if(listState.search&&![newName,...newAliases,newNote].join(' ').toLowerCase().includes(listState.search.trim().toLowerCase()))listState.search='';
  openVendorDirectoryModal(listState);
  showToast(`"${newName}" (${newType}) 수정 및 취합 목록 동기화가 완료되었습니다.`);
}
function deleteVendorFromDirectory(idx){
const vd=vendorDirectory[idx];
if(!vd)return;
const linkedCount=products.filter(p=>(p.vendors||[]).some(v=>v.name===vd.name)).length;
openModal('<i class="fa-solid fa-trash-can text-rose-600 mr-1.5"></i> 거래처 삭제 확인',`<div class="p-4 rounded-2xl bg-rose-50 border-2 border-rose-200 text-xs sm:text-sm space-y-1.5"><p class="font-bold text-rose-950"><strong>'${esc(vd.name)}'</strong> 거래처를 삭제하시겠습니까?</p><p class="text-xs text-rose-700">연결된 <strong>${linkedCount}개 상품</strong>의 해당 거래처 공급가 행도 함께 삭제됩니다.</p></div>`,`<button type="button" onclick="openVendorDirectoryModal()" class="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">취소</button><button type="button" onclick="executeDeleteVendorFromDirectory(${idx})" class="bg-rose-600 hover:bg-rose-700 text-white font-extrabold">삭제 실행</button>`);
}
function executeDeleteVendorFromDirectory(idx){
const vd=vendorDirectory[idx];
if(!vd)return;
pushVdirUndoSnapshot(`${vd.name} 삭제`,vd.name,null);
vendorDirectory.splice(idx,1);
products.forEach(p=>{p.vendors=(p.vendors||[]).filter(v=>v.name!==vd.name);});
buyPoEntries=(buyPoEntries||[]).filter(e=>e.vendorName!==vd.name);
selectedBuyPoManualVendors.delete(vd.name);
if(selectedPoVendor===vd.name)selectedPoVendor='';
if(buyPoVendorTypeFilter===`VENDOR:${vd.name}`)buyPoVendorTypeFilter='ALL';
document.querySelectorAll('.vendor-editor-row').forEach(row=>{
const nInput=row.querySelector('.vendor-name-input');
if(nInput&&nInput.value.trim()===vd.name)row.remove();
});
saveCartStatesToStorage();
saveToStorage();
refreshAllViews();
if(typeof populateBuyPoVendorFilterDropdown==="function")populateBuyPoVendorFilterDropdown();
if(typeof renderBuyPoTab==="function")renderBuyPoTab();
openVendorDirectoryModal();
showToast(`'${vd.name}' 거래처가 삭제되었습니다.`,'info');
}
