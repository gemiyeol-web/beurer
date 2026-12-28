function onPalletInputChanged(prodId,palletVal){
const p=products.find(item=>item.id===prodId);
if(!p)return;
if(!p.nDelivery)p.nDelivery={};
const plt=Math.max(0,Number(palletVal)||0);
const perPallet=Math.max(1,Number(p.nDelivery.unitsPerPallet)||1);
const calculatedQty=Math.round(plt*perPallet);
p.nDelivery.orderPallets=plt;
p.nDelivery.confirmedOrderQty=calculatedQty;
saveToStorage();
renderNDeliveryCalculator();
showToast(`'${p.name}' ${plt} PLT 입력 ➡️ 확정 입고 수량 ${calculatedQty.toLocaleString()}개로 맞춤되었습니다!`);
}
function onConfirmedQtyChanged(prodId,qtyVal){
const p=products.find(item=>item.id===prodId);
if(!p)return;
if(!p.nDelivery)p.nDelivery={};
const qty=Math.max(0,Math.round(Number(qtyVal)||0));
const perPallet=Math.max(1,Number(p.nDelivery.unitsPerPallet)||1);
p.nDelivery.confirmedOrderQty=qty;
p.nDelivery.orderPallets=Number((qty/perPallet).toFixed(2));
saveToStorage();
renderNDeliveryCalculator();
showToast(`'${p.name}' 확정 입고 수량이 ${qty.toLocaleString()}개로 수정되었습니다.`);
}
function applyRecommendedToConfirmed(){
products.forEach(p=>{
if(!p.nDelivery)p.nDelivery={};
p.nDelivery.confirmedOrderQty=null;
p.nDelivery.orderPallets=null;
});
saveToStorage();
renderNDeliveryCalculator();
showToast('모든 품목의 확정 입고 수량이 파렛트(PLT) 단위 추천수량으로 일괄 맞춤되었습니다.');
}
// Original worksheet layouts and styles only. No order data is stored in the templates.
function buildNDeliveryFile(items, adjustment, date) {
  const template = nDeliveryForms[adjustment ? 1 : 0];
  const [year, month, day] = date.split('-');
  const rows = [];
  function addRow(values, styles, height = '') {
    const row = rows.length + 1;
    const cells = values.map((value,index) => {
      const address = (adjustment ? 'BCDEF' : 'ABCDEF')[index] + row;
      const cell = '<c r="' + address + '" s="' + styles[index] + '"';
      if (value === null) return cell + '/>';
      if (typeof value === 'number') return cell + '><v>' + value + '</v></c>';
      const plain = String(value).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'')
        .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      return cell + ' t="inlineStr"><is><t xml:space="preserve">' + plain + '</t></is></c>';
    });
    rows.push('<row r="' + row + '"' + height + '>' + cells.join('') + '</row>');
  }
  if (adjustment) {
    const title = `N배송 공급가 조정 요청건 ${year.slice(-2)}년 ${month}월 ${day}일`;
    addRow([title,null,null,null,null],[8,8,8,8,8],' ht="62.25" customHeight="1"');
    addRow(['품목코드','제품명','기존 공급가\n(VAT별도)','N배송 공급가\n(VAT별도)','수량'],
      [2,2,5,5,2],' ht="27"');
  } else {
    addRow(['순번','품목코드','제품명','바코드','입고 수량','파렛트 수량'],[2,2,2,2,2,2]);
  }
  items.forEach((item,index) => {
    if (adjustment) {
      const styles = index === items.length-1 ? [6,6,7,7,6] : [3,3,4,4,3];
      addRow([item.itemCode,item.name,item.basePrice,item.ndPrice,item.qty],styles);
    } else {
      addRow([index+1,item.itemCode,item.name,item.barcode,item.qty,item.pallets],[4,1,3,1,1,1]);
    }
  });

  // SheetJS supplies the package and relationships. Preserve Excel's original cell formats.
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet([[1]]),'N배송_발주서');
  const bytes = XLSX.write(book,{bookType:'xlsx',type:'array'});
  const zip = XLSX.CFB.read(new Uint8Array(bytes),{type:'buffer'});
  const sheet = template.sheet.replaceAll('{last}',rows.length).replace('{rows}',()=>rows.join(''));
  const encoder = new TextEncoder();
  for (const [path,xml] of [['xl/styles.xml',template.styles],['xl/worksheets/sheet1.xml',sheet]]) {
    const entry = XLSX.CFB.find(zip,'/'+path);
    if (!entry) throw Error('Missing '+path);
    entry.content = encoder.encode(xml);
    entry.size = entry.content.length;
  }
  return XLSX.CFB.write(zip,{fileType:'zip',type:'buffer',compression:false});
}

async function exportNDeliveryOrderToExcel(adjustment = false) {
  const nonZeroOnly = document.getElementById('ndelivery-export-nonzero-only')?.checked ?? true;
  const list = products.filter(p=>p.nDelivery?.enabled && selectedNDeliveryIds.has(p.id));
  list.sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'ko',{numeric:true}));
  const items = [];
  for (const p of list) {
    const nd = p.nDelivery;
    const qty = Number(nd.confirmedOrderQty ?? getRecommendedOrderStats(p).recPalletQty);
    if (nonZeroOnly && qty <= 0) continue;
    const perPallet = Math.max(1,Number(nd.unitsPerPallet)||1);
    items.push({
      prodId:p.id, itemCode:String(p.itemCode||''), name:String(p.name||''),
      barcode:String(p.barcode??''), qty,
      pallets:Number(nd.orderPallets ?? (qty/perPallet).toFixed(2)),
      basePrice:Number(p.purchasePrice)||0,
      ndPrice:Number(nd.purchasePrice??p.nDeliveryPurchasePrice)||0
    });
  }
  if (!items.length) return showToast('다운로드할 입고 대상 품목이 없습니다.','warning');
  const date = todayStr();
  const fileName = adjustment
    ? date.slice(2).replaceAll('-','') + '_보이러_N배송_단가조정 요청건.xlsx'
    : '보이러_N배송_발주서_' + date + '.xlsx';
  try {
    const bytes = buildNDeliveryFile(items,adjustment,date);
    const result = await saveExcelBytes(bytes,fileName,fileName+' 저장 완료');
    if (!adjustment && result !== 'cancelled') {
      const history = items.map(({prodId,itemCode,name,qty})=>({prodId,itemCode,name,qty}));
      recordOrderHistory('N배송발주','N배송 풀필먼트 센터',history,items.reduce((sum,p)=>sum+p.qty,0));
    }
  } catch (error) {
    console.error(error);
    showToast('N배송 엑셀 파일을 만들지 못했습니다.','error');
  }
}
function getAllUniqueVendorNames(){
const vSet=new Set();
(vendorDirectory||[]).forEach(vd=>{if(vd.name&&vd.name.trim())vSet.add(vd.name.trim());});
products.forEach(p=>(p.vendors||[]).forEach(v=>{if(v.name&&v.name.trim())vSet.add(v.name.trim());}));
return Array.from(vSet);
}
function supplyCartItems(){
 return products.filter(p=>Object.prototype.hasOwnProperty.call(poCart,p.id)&&Number(poCart[p.id])>0);
}
function updatePoBadge(){
 const supplyCount=supplyCartItems().length;
 const buyCount=new Set(getFilteredBuyPoEntries().map(e=>e.prodId)).size;
 const put=(id,value)=>{
   const n=document.getElementById(id);
   if(n&&n.textContent!==String(value))n.textContent=value;
 };
 put('po-count-badge',supplyCount);
 put('buy-po-count-badge',buyCount);
 put('z-rw-po-val',(supplyCount+buyCount)+'건');
 put('unmatched-stash-badge',unmatchedSkuStash.length);
 const count=document.getElementById('po-count-badge');
 if(count)count.title='공급 발주서에 담긴 품목 '+supplyCount+'종';
 window.__LG_V33_SYNC_ACTIVE__?.();
}
function switchPoSubTab(subTab){
activePoSubTab=subTab;
window.mistRouteChanged?.();
const supplyPanel=document.getElementById('po-sub-supply');
const purchasePanel=document.getElementById('po-sub-purchase');
const btnSupply=document.getElementById('po-subtab-btn-supply');
const btnPurchase=document.getElementById('po-subtab-btn-purchase');
if(subTab==='purchase'){
if(supplyPanel)supplyPanel.classList.add('hidden');
if(purchasePanel)purchasePanel.classList.remove('hidden');
if(btnPurchase)btnPurchase.className='font-extrabold transition bg-teal-600 text-white shadow-2xs';
if(btnSupply)btnSupply.className='font-extrabold transition text-slate-600 hover:text-slate-900';
renderBuyPoTab();
}else{
if(purchasePanel)purchasePanel.classList.add('hidden');
if(supplyPanel)supplyPanel.classList.remove('hidden');
if(btnSupply)btnSupply.className='font-extrabold transition bg-violet-600 text-white shadow-2xs';
if(btnPurchase)btnPurchase.className='font-extrabold transition text-slate-600 hover:text-slate-900';
renderPoVendorChips();
renderPoProductPicker();
renderPoCartTable();
}
updatePoBadge();
}
function setPoGlobalCostBasis(basis){
poGlobalCostBasis=basis;
products.forEach(p=>{
poItemCostBasis[p.id]=basis;
});
saveCartStatesToStorage();
updatePoCostBasisButtons();
renderVendorPoTab();
const labelMap={
GENERAL:'① 일반 매입가 (VAT포함 환산)',
GROUP:'② 공동구매 매입가 (VAT포함 환산)',
CLOSED:'③ 폐쇄몰 매입가 (VAT포함 환산)'
};
showToast(`발주서 마진 계산 기준이 '${labelMap[basis]||labelMap.GENERAL}'로 일괄 변경되었습니다.`);
}
function setPoItemCostBasis(prodId,basis){
poItemCostBasis[prodId]=basis;
if(basis!=='CUSTOM'){
delete poCustomPurchasePrice[prodId];
}
saveCartStatesToStorage();
renderVendorPoTab();
}
function updatePoCostBasisButtons(){
const btnGen=document.getElementById('po-cost-btn-general');
const btnGrp=document.getElementById('po-cost-btn-group');
const btnCls=document.getElementById('po-cost-btn-closed');
if(!btnGen||!btnGrp)return;
const inactiveClass='font-bold transition text-slate-600 hover:text-slate-900';
btnGen.className=poGlobalCostBasis==='GENERAL'?'font-bold transition bg-sky-600 text-white shadow-2xs':inactiveClass;
btnGrp.className=poGlobalCostBasis==='GROUP'?'font-bold transition bg-violet-600 text-white shadow-2xs':inactiveClass;
if(btnCls){
btnCls.className=poGlobalCostBasis==='CLOSED'?'font-bold transition bg-teal-600 text-white shadow-2xs':inactiveClass;
}
}
function onPoItemSupplyPriceSelect(prodId,val){
if(val==='AUTO'||val===''){
delete poCustomSupplyPrice[prodId];
}else{
poCustomSupplyPrice[prodId]=Math.max(0,Number(val)||0);
}
saveCartStatesToStorage();
renderPoCartTable();
renderPoProductPicker();
}
function jumpToVendorPoWithProduct(prodId){
const p=products.find(item=>item.id===prodId);
if(p){
if(p.vendors&&p.vendors.length>0&&!selectedPoVendor){
selectedPoVendor=p.vendors[0].name;
}
if(!poCart[prodId]){
const boxQty=Math.max(1,Number(p.nDelivery?.unitsPerBox)||6);
poCart[prodId]=boxQty*5;
}
}
saveCartStatesToStorage();
updatePoBadge();
switchTab('po');
showToast(`'${p?.name||'선택 상품'}'이(가) 거래처 발주서에 추가되었습니다!`);
}
function selectPoVendor(vendorName){
if(selectedPoVendor===vendorName){
selectedPoVendor='';
poActiveVendorNoteFilter='';
const customInput=document.getElementById('po-custom-vendor-input');
if(customInput)customInput.value='';
saveCartStatesToStorage();
renderVendorPoTab();
showToast('거래처 선택이 해제되어 전체 상품이 표시됩니다.','info');
return;
}
const currentCount=Object.keys(poCart).length;
if(currentCount>0&&selectedPoVendor!==vendorName){
const recCount=products.filter(p=>(p.vendors||[]).some(v=>v.name===vendorName)).length;
const bodyHtml=`
<div class="space-y-3 text-xs sm:text-sm text-slate-700"> <p>현재 발주서에 작성 중인 품목이 <strong>${currentCount}종</strong> 있습니다. <strong>'${esc(vendorName)}'</strong>(추천 납품품목 ${recCount}종) 거래처로 변경할 때 기존 품목과 수량을 어떻게 처리할까요?</p> <div class="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5 text-xs text-slate-600"> <div>• <strong>기존 품목/수량 유지</strong>: 담아둔 품목과 수량은 그대로 두고 지정 거래처 공급가만 '${esc(vendorName)}' 기준으로 변경합니다.</div> <div>• <strong>추천 품목 추가 병합</strong>: 기존 품목과 수량을 유지하면서 '${esc(vendorName)}' 전용 납품 품목을 추가로 담습니다.</div> <div>• <strong>새로 교체</strong>: 기존 목록을 비우고 '${esc(vendorName)}' 납품 품목(${recCount}종)으로 새로 채웁니다.</div> </div> </div>
`;
const footerHtml=`
<button onclick="closeModal()" class="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">취소</button> <button onclick="closeModal(); applyVendorSwitchKeepCart('${escJs(vendorName)}')" class="bg-sky-600 hover:bg-sky-700 text-white font-bold">기존 품목/수량 유지</button> <button onclick="closeModal(); applyVendorSwitchMergeCart('${escJs(vendorName)}')" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">추천 품목 추가 병합</button> <button onclick="closeModal(); applyVendorSwitchReplaceCart('${escJs(vendorName)}')" class="bg-violet-600 hover:bg-violet-700 text-white font-bold">추천 품목으로 새로 교체</button>
`;
openModal('<i class="fa-solid fa-building-circle-check text-violet-600 mr-1.5"></i> 거래처 변경 시 기존 발주 목록 보호',bodyHtml,footerHtml);
return;
}
applyVendorSwitchKeepCart(vendorName);
}
function applyVendorSwitchKeepCart(vendorName){
selectedPoVendor=vendorName;
poActiveVendorNoteFilter='';
poCustomSupplyPrice={};
poSelectedVendorOptionIdx={};
const customInput=document.getElementById('po-custom-vendor-input');
if(customInput)customInput.value=vendorName;
saveCartStatesToStorage();
renderVendorPoTab();
showToast(`지정 거래처가 '${vendorName}'(으)로 선택되었습니다. 좌측 STEP 2에서 필요한 제품을 담아주세요.`);
}
function applyVendorSwitchMergeCart(vendorName){
selectedPoVendor=vendorName;
poActiveVendorNoteFilter='';
poCustomSupplyPrice={};
poSelectedVendorOptionIdx={};
const customInput=document.getElementById('po-custom-vendor-input');
if(customInput)customInput.value=vendorName;
let added=0;
products.forEach(p=>{
if((p.vendors||[]).some(v=>v.name===vendorName)&&poCart[p.id]=== undefined){
const boxQty=Math.max(1,Number(p.nDelivery?.unitsPerBox)||6);
poCart[p.id]=boxQty*5;
added++;
}
});
saveCartStatesToStorage();
updatePoBadge();
renderVendorPoTab();
showToast(`기존 수량을 유지하고 '${vendorName}' 추천 품목 ${added}종을 추가로 병합했습니다.`);
}
function applyVendorSwitchReplaceCart(vendorName){
selectedPoVendor=vendorName;
poActiveVendorNoteFilter='';
poCart={};
poCustomSupplyPrice={};
poSelectedVendorOptionIdx={};
const customInput=document.getElementById('po-custom-vendor-input');
if(customInput)customInput.value=vendorName;
let addedCount=0;
products.forEach(p=>{
if((p.vendors||[]).some(v=>v.name===vendorName)){
const boxQty=Math.max(1,Number(p.nDelivery?.unitsPerBox)||6);
poCart[p.id]=boxQty*5;
addedCount++;
}
});
saveCartStatesToStorage();
updatePoBadge();
renderVendorPoTab();
showToast(`'${vendorName}' 거래처 납품 등록 품목 ${addedCount}종이 발주서에 세팅되었습니다!`);
}
