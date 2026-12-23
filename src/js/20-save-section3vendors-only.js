function saveSection3VendorsOnly(){
const editId=document.getElementById('edit-product-id').value;
if(!editId){
saveProductFromManager();
return;
}
const p=products.find(item=>item.id===editId);
if(!p)return;
const oldById=new Map();
const oldNameCounts=new Map();
const oldByUniqueName=new Map();
(p.vendors||[]).forEach(v=>{
if(v.id)oldById.set(String(v.id),v);
const vn=String(v.name||'').trim();
if(vn){oldNameCounts.set(vn,(oldNameCounts.get(vn)||0)+1);oldByUniqueName.set(vn,v);}
});
const nowStr=nowDateTimeStr();
if(!p.priceHistory)p.priceHistory=[];
const newVendors=[];
document.querySelectorAll('.vendor-editor-row').forEach((row,idx)=>{
const vName=row.querySelector('.vendor-name-input').value.trim();
const vPrice=Number(row.querySelector('.vendor-price-input').value)||0;
const vNote=row.querySelector('.vendor-note-input').value.trim();
const rowId=row.dataset.vendorId||('v-'+Date.now()+'-'+idx);
if(vName){
newVendors.push({id:rowId,name:vName,supplyPrice:vPrice,note:vNote});
let prev=oldById.get(String(rowId));
if(!prev&&oldNameCounts.get(vName)===1)prev=oldByUniqueName.get(vName);
if(prev&&Number(prev.supplyPrice)!==vPrice){
p.priceHistory.unshift({
date:nowStr,
vendorName:vName,
oldPrice:Number(prev.supplyPrice)||0,
newPrice:vPrice,
note:vNote||'거래처별 공급가 저장 버튼으로 단가 변경'
});
}
}
});
p.vendors=newVendors;
currentEditorPriceHistory=JSON.parse(JSON.stringify(p.priceHistory));
syncVendorDirectoryFromProducts();
saveToStorage();
refreshAllViews();
markManagerDirty(false);
showToast(`'${p.name}'의 거래처별 공급가(${newVendors.length}곳)가 즉시 저장되었습니다!`);
}
const VDIR_UNDO_STORAGE_KEY="beurer_vdir_undo_stack_v1";
function getVdirUndoStack(){
  try{const raw=localStorage.getItem(VDIR_UNDO_STORAGE_KEY);const arr=raw?JSON.parse(raw):[];return Array.isArray(arr)?arr:[];}catch(e){return[];}
}
function directoryLink(){
  const price=Number(document.getElementById('new-vdir-price')?.value);
  const product=currentTab==='manager'&&products.find(p=>p.id===document.getElementById('edit-product-id')?.value);
  if(!product||!(price>0))return null;
  return {product,price,id:'v-'+Date.now()+'-'+Math.floor(Math.random()*100000)};
}
function saveDirectoryLink(link,name,note){
  if(!link)return;
  const {product,price,id}=link;
  (product.vendors??=[]).push({id,name,supplyPrice:price,note});
  addVendorRowInEditor(name,price,note,id);
}
function pushVdirUndoSnapshot(reason,oldName,newName,link=null){
  try{
    const stack=getVdirUndoStack();
    stack.push({
      ts:new Date().toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit",second:"2-digit"}),
      reason:String(reason||"변경"),
      selectedPoVendor,
      addedLink:link?{productId:link.product.id,id:link.id}:null,
      // Save only affected supplier rows. Product stock and unrelated prices stay untouched.
      oldName,newName,
      affected:oldName?products.flatMap(p=>{
        const rows=(p.vendors||[]).flatMap((v,i)=>v.name===oldName?[{i,v}]:[]);
        const renamed=!!newName&&oldName!==newName&&(p.priceHistory||[]).some(h=>h.vendorName===oldName);
        return rows.length||renamed?[{id:p.id,rows,renamed}]:[];
      }):[],
      vendorDirectory:JSON.parse(JSON.stringify(vendorDirectory||[])),
      buyPoEntries:JSON.parse(JSON.stringify(buyPoEntries||[])),
      selectedBuyPoManualVendors:Array.from(selectedBuyPoManualVendors||[]),
      buyPoVendorTypeFilter:buyPoVendorTypeFilter||"ALL"
    });
    while(stack.length>10)stack.shift();
    localStorage.setItem(VDIR_UNDO_STORAGE_KEY,JSON.stringify(stack));
  }catch(e){}
}
function restoreLastVdirSnapshot(){
  const stack=getVdirUndoStack();
  if(stack.length===0)return showToast("되돌릴 직전 변경 기록이 없습니다.","info");
  const snap=stack.pop();
  try{localStorage.setItem(VDIR_UNDO_STORAGE_KEY,JSON.stringify(stack));}catch(e){}
  vendorDirectory=Array.isArray(snap.vendorDirectory)?snap.vendorDirectory:[];
  if(snap.selectedPoVendor!==undefined)selectedPoVendor=snap.selectedPoVendor;
  const editId=document.getElementById('edit-product-id')?.value;
  const editor=document.getElementById('editor-vendors-list');
  if(snap.addedLink){
    const product=products.find(p=>p.id===snap.addedLink.productId);
    if(product)product.vendors=(product.vendors||[]).filter(v=>v.id!==snap.addedLink.id);
    if(product?.id===editId)Array.from(editor.children).find(el=>el.dataset.vendorId===snap.addedLink.id)?.remove();
  }
  for(const entry of snap.affected||[]){
    const p=products.find(p=>p.id===entry.id);
    if(!p)continue;
    if(entry.renamed){
      for(const h of p.priceHistory||[])if(h.vendorName===snap.newName)h.vendorName=snap.oldName;
      if(p.id===editId)currentEditorPriceHistory=JSON.parse(JSON.stringify(p.priceHistory||[]));
    }
    for(const {i,v} of entry.rows){
      if(!snap.newName){
        (p.vendors??=[]).splice(i,0,v);
        if(p.id===editId){
          addVendorRowInEditor(v.name,v.supplyPrice,v.note,v.id);
          editor.insertBefore(editor.lastElementChild,editor.children[i]||null);
        }
      }else{
        const row=(p.vendors||[]).find(r=>v.id&&r.id===v.id)||p.vendors?.[i];
        if(!row||row.name!==snap.newName)continue;
        row.name=v.name;row.note=v.note;
        if(p.id===editId){
          const el=Array.from(editor.children).find(el=>v.id&&el.dataset.vendorId===v.id)||editor.children[i];
          const input=el?.querySelector('.vendor-name-input');
          if(input&&input.value===snap.newName)input.value=v.name;
        }
      }
    }
  }
  if(Array.isArray(snap.buyPoEntries))buyPoEntries=snap.buyPoEntries;
  selectedBuyPoManualVendors=new Set(Array.isArray(snap.selectedBuyPoManualVendors)?snap.selectedBuyPoManualVendors:[]);
  if(snap.buyPoVendorTypeFilter)buyPoVendorTypeFilter=snap.buyPoVendorTypeFilter;
  saveCartStatesToStorage();
  saveToStorage();
  refreshAllViews();
  if(typeof populateBuyPoVendorFilterDropdown==="function")populateBuyPoVendorFilterDropdown();
  if(typeof renderBuyPoTab==="function")renderBuyPoTab();
  openVendorDirectoryModal();
  showToast(`직전 상태(${snap.ts} · ${snap.reason})로 안전하게 복원되었습니다!`);
}
function syncBuyPoSelectionAfterVendorChange(canonicalName,newType,oldType,aliases,oldName){
  const oldTrim=String(oldName||"").trim();
  const newTrim=String(canonicalName||"").trim();
  if(oldTrim&&newTrim&&oldTrim!==newTrim&&selectedBuyPoManualVendors.has(oldTrim)){
    selectedBuyPoManualVendors.delete(oldTrim);
    selectedBuyPoManualVendors.add(newTrim);
  }
  const aliasNorms=new Set((aliases||[]).map(a=>normalizeVendorForMatch(a)).filter(Boolean));
  if(newTrim&&aliasNorms.size>0&&selectedBuyPoManualVendors.size>0){
    const swapped=[];
    selectedBuyPoManualVendors.forEach(vn=>{if(aliasNorms.has(normalizeVendorForMatch(vn)))swapped.push(vn);});
    swapped.forEach(vn=>{selectedBuyPoManualVendors.delete(vn);selectedBuyPoManualVendors.add(newTrim);});
  }
  const groupTypes=["폐쇄몰","공동구매","N배송","일반거래처"];
  if(newTrim&&groupTypes.includes(buyPoVendorTypeFilter)){
    if(newType===buyPoVendorTypeFilter){
      selectedBuyPoManualVendors.add(newTrim);
    }else if(oldType===buyPoVendorTypeFilter&&newType!==buyPoVendorTypeFilter){
      selectedBuyPoManualVendors.delete(newTrim);
      if(oldTrim)selectedBuyPoManualVendors.delete(oldTrim);
    }
  }
  // refreshAllViews renders the active order list after the directory is saved.
}

const directoryChannels=['일반거래처','공동구매','폐쇄몰','N배송'];
function openVendorDirectoryModal(state={}){
  syncVendorDirectoryFromProducts();
  const undo=getVdirUndoStack().at(-1);
  const channelOf=v=>v.vendorType||'일반거래처';
  const lookup=vendorDirectory.map(v=>[v.name,...v.aliases,v.defaultNote].join(' ').toLowerCase());
  const counts=new Map();
  for(const p of products)for(const name of new Set((p.vendors||[]).map(v=>v.name)))counts.set(name,(counts.get(name)||0)+1);
  const filters=['전체',...directoryChannels].map(c=>{
    const n=c==='전체'?vendorDirectory.length:vendorDirectory.filter(v=>channelOf(v)===c).length;
    return `<button type="button" data-channel="${c}" aria-pressed="${(state.channel||'전체')===c}">${c} <small>${n}</small></button>`;
  }).join('');
  const rows=vendorDirectory.map((v,i)=>{
    const aliases=v.aliases.join(', ');
    return `<button type="button" class="vd-row" data-index="${i}" aria-label="${esc(v.name)} 편집">
      <span class="vd-names"><strong>${esc(v.name)}</strong><small title="${esc(aliases)}">${esc(aliases||'연결된 거래처명 없음')}</small></span>
      <span class="vd-channel" data-kind="${directoryChannels.indexOf(channelOf(v))}">${esc(channelOf(v))}</span>
      <span class="vd-count">${counts.get(v.name)||0}품목</span><span class="vd-arrow" aria-hidden="true"></span>
    </button>`;
  }).join('');
  const list=`<section id="vd-list" aria-label="거래처 목록">
    <div class="vd-tools"><input type="search" id="vd-find" aria-label="판매처명, 거래처명, 비고 검색" placeholder="판매처명, 엑셀 거래처명, 비고 검색" value="${esc(state.search||'')}">
    <button type="button" id="vd-new" class="vd-primary">＋ 판매처 등록</button></div>
    <div class="vd-filters" role="group" aria-label="채널 필터">${filters}</div>
    <div class="vd-labels"><span>대표 판매처 · 엑셀 거래처명</span><span>채널</span><span>연결 상품</span><span></span></div>
    <div class="vd-rows">${rows}<p id="vd-empty" hidden>조건에 맞는 판매처가 없습니다.</p></div>
  </section>`;
  openModal('거래처 및 채널 관리',list,`<span id="vd-result" role="status"></span>
    ${undo?`<button type="button" title="${esc(undo.reason)}" onclick="restoreLastVdirSnapshot()">↶ 직전 변경 되돌리기</button>`:''}
    <button type="button" onclick="closeModal()">닫기</button>`);
  const root=document.getElementById('vd-list');
  const input=root.querySelector('#vd-find'),scroll=root.querySelector('.vd-rows');
  const entries=root.querySelectorAll('.vd-row');
  let channel=state.channel||'전체';
  function filter(){
    const words=input.value.toLowerCase().trim().split(/\s+/);
    let n=0;
    entries.forEach((row,i)=>{
      row.hidden=!(channel==='전체'||channel===channelOf(vendorDirectory[i]))||!words.every(w=>lookup[i].includes(w));
      if(!row.hidden)n++;
    });
    root.querySelector('#vd-empty').hidden=n!==0;
    document.getElementById('vd-result').textContent=`판매처 ${n}곳`;
    scroll.scrollTop=0;
  }
  input.addEventListener('input',filter);
  root.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    if(btn.dataset.channel){
      channel=btn.dataset.channel;
      root.querySelectorAll('[data-channel]').forEach(el=>el.setAttribute('aria-pressed',String(el===btn)));
      filter();
      return;
    }
    openDirectoryEditor(btn.id==='vd-new'?-1:Number(btn.dataset.index),{channel,search:input.value,top:scroll.scrollTop});
  });
  filter();
  scroll.scrollTop=state.top||0;
  const anchor=state.name&&Array.from(entries).find((el,i)=>vendorDirectory[i].name===state.name);
  if(anchor&&!anchor.hidden)anchor.focus({preventScroll:state.top!==undefined});
  else input.focus({preventScroll:true});
}
