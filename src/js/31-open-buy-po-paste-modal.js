function openBuyPoPasteModal(){
 openModal('매입 주문서 표 붙여넣기',
 '<p class="text-sm mb-3">엑셀에서 열 제목과 주문 행을 함께 복사하고 아래에 붙여넣으세요.</p>'+
 '<label for="buy-po-paste-area" class="block text-xs font-bold mb-2">품목코드 또는 품명과 수량이 필요합니다. 거래처는 선택 사항입니다.</label>'+
 '<textarea id="buy-po-paste-area" rows="10" spellcheck="false" wrap="off" class="w-full p-3 border border-slate-300 rounded-xl font-mono text-xs" placeholder="거래처&#9;품목코드&#9;품명&#9;수량"></textarea>'+
 '<p class="text-xs mt-2">거래처별로 같은 품목의 수량을 합산합니다. 매칭된 품목이 있으면 기존 매입 발주 목록을 교체하고, 미매칭 품목은 보관함에 저장합니다.</p>'+
 '<p id="buy-po-paste-error" role="alert" class="text-sm font-bold mt-2 text-rose-600"></p>',
 '<button type="button" onclick="closeModal()" class="bg-slate-100 text-slate-700 font-bold">취소</button><button type="button" onclick="importBuyPoPaste()" class="bg-emerald-600 text-white font-bold">주문서 반영</button>');
 const area=document.getElementById('buy-po-paste-area');
 area.oninput=()=>document.getElementById('buy-po-paste-error').textContent='';
 area.focus();
}
function importBuyPoPaste(){
 const area=document.getElementById('buy-po-paste-area');
 const fail=msg=>{document.getElementById('buy-po-paste-error').textContent=msg;area.focus()};
 const value=area.value.replace(/^\uFEFF/,'');
 if(!value.trim())return fail('먼저 엑셀 표를 붙여넣어 주세요.');
 let rows;
 try{
  const wb=XLSX.read(value,{type:'string',raw:true,FS:value.includes('\t')?'\t':','});
  rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''});
 }catch(err){return fail('표를 읽지 못했습니다. 엑셀에서 셀 범위를 다시 복사해 주세요.')}
 if(rows.length<2)return fail('열 제목과 주문 데이터를 함께 붙여넣어 주세요.');
 processBuyPoOrders([],rows,fail);
}
function handleBuyPoOrderExcelUpload(event){
 const files=Array.from(event.target.files||[]);
 if(!files.length)return;
 event.target.value='';
 processBuyPoOrders(files);
}
function processBuyPoOrders(files,pastedRows,fail){
syncVendorDirectoryFromProducts();
let processedFiles=0;
let matchedRowsCount=0;
let skippedNegativeOrZeroCount=0;
let unmatchedRowsCount=0;
const newEntriesMap=new Map();
const newlyUnmatchedList=[];
const detectedVendorsSet=new Set();
const rawVendorCounts=new Map();
function collectSheet(rawRows){
if(!rawRows||rawRows.length<2)return;
let headerIdx=-1;
for(let i=0;i<Math.min(25,rawRows.length);i++){
const line=(rawRows[i]||[]).map(c=>String(c||'').replace(/\s+/g,'').toLowerCase());
const hasProductHeader=line.some(c=>
c.includes('품목코드')||c.includes('상품코드')||c.includes('품번')||
c.includes('모델명')||c.includes('품목명')||c.includes('상품명')||
c==='품명'||c.includes('제품명')||c==='skuid'||c==='sku_id'||
c==='bom'||c.includes('bom코드')||c.includes('바코드')
);
if(hasProductHeader){
headerIdx=i;
break;
}
}
if(headerIdx===-1)headerIdx=0;
const headers=(rawRows[headerIdx]||[]).map(h=>String(h||'').replace(/\s+/g,'').toLowerCase());
const codeCols=[];
const nameCols=[];
const vendorCols=[];
const qtyCols=[];
const _vPri1=["거래처명","거래처","매출처명","매출처","납품처명","납품처","발주처명","발주처","업체명","고객사명","상호명","상호"];
const _vPri2=["판매처명","판매처","쇼핑몰명","쇼핑몰","판매채널","채널","몰명","업체","고객사","출고처"];
headers.forEach((h,idx)=>{if(!h||h.includes("코드")||h.includes("번호"))return;if(_vPri1.includes(h))vendorCols.push(idx);});
headers.forEach((h,idx)=>{if(!h||vendorCols.includes(idx)||h.includes("코드")||h.includes("번호"))return;if(_vPri2.includes(h))vendorCols.push(idx);});
headers.forEach((h,idx)=>{if(!h||vendorCols.includes(idx)||h.includes("코드")||h.includes("번호"))return;if(h.includes("거래처")||h.includes("매출처")||h.includes("납품처")||h.includes("발주처"))vendorCols.push(idx);});
headers.forEach((h,idx)=>{if(!h||vendorCols.includes(idx)||h.includes("코드")||h.includes("번호"))return;if(h.includes("쇼핑몰")||h.includes("판매처")||h.includes("채널")||h.includes("업체")||h.includes("몰명")||h.includes("고객사")||h.includes("출고처"))vendorCols.push(idx);});
headers.forEach((h,idx)=>{if(!h||vendorCols.includes(idx))return;if(h.includes("거래처")||h.includes("매출처")||h.includes("쇼핑몰"))vendorCols.push(idx);});
headers.forEach((h,idx)=>{
if(!h)return;
if(!h.includes('거래처')&&!h.includes('매출처')&&(
h.includes('품목코드')||h.includes('상품코드')||h.includes('품번')||
h.includes('자체상품코드')||h.includes('관리코드')||h==='skuid'||
h==='sku_id'||h==='sku'||h==='bom'||h.includes('bom코드')||
h.includes('바코드')||h==='barcode'
)){
codeCols.push(idx);
}
if(h.includes('품목명')||h.includes('상품명')||h==='품명'||h.includes('제품명')||h.includes('모델명')||h.includes('아이템명')||h.includes('교환품명')){
nameCols.push(idx);
}
if(!h.includes('금액')&&!h.includes('단가')&&!h.includes('원가')&&!h.includes('공급가')&&(
h==='수량'||h.includes('주문수량')||h.includes('출고수량')||h.includes('발주수량')||
h.includes('납품수량')||h.includes('입고수량')||h.includes('요청수량')||
h.includes('총수량')||h==='qty'||h.includes('수량')
)){
qtyCols.push(idx);
}
});
if(pastedRows){
 if(!codeCols.length&&!nameCols.length)return fail('품목코드 또는 품명 열을 확인해 주세요.');
 if(!qtyCols.length)return fail('수량 열을 포함해 주세요.');
}
if(codeCols.length===0&&nameCols.length===0&&headers.length >= 2){
codeCols.push(0);
nameCols.push(1);
if(qtyCols.length===0&&headers.length >= 3)qtyCols.push(headers.length-1);
}
for(let rIdx=headerIdx+1;rIdx<rawRows.length;rIdx++){
const row=rawRows[rIdx];
if(!row||row.length===0)continue;
const rowCodes=codeCols.map(cIdx=>String(row[cIdx]??'').trim()).filter(Boolean);
const rowNames=nameCols.map(nIdx=>String(row[nIdx]??'').trim()).filter(Boolean);
if(rowCodes.length===0&&rowNames.length===0)continue;
const firstCode=rowCodes[0]||'';
const firstName=rowNames[0]||'';
if(firstCode.toUpperCase()==='SUM'||firstCode==='합계'||firstCode==='총계'||firstCode==='소계'||firstName==='합계'||firstName==='총계'||firstName==='소계'||firstName.toUpperCase()==='TOTAL')continue;
let rawVendorName="";
let observedVendorName="";
let regVendor=null;
const _vCands=[];
for(let vIdx=0;vIdx<vendorCols.length;vIdx++){
  const cellStr=String(row[vendorCols[vIdx]]??"").trim();
  if(!cellStr)continue;
  if(!rawVendorName)rawVendorName=cellStr;
  if(!observedVendorName)observedVendorName=cellStr;
  const foundReg=findRegisteredVendor(cellStr);
  _vCands.push({cellStr,vIdx,foundReg});
}
const _scoreCand=(c)=>{
  const rv=c.foundReg;
  const vType=rv?(rv.vendorType||"일반거래처"):getVendorTypeByName(c.cellStr);
  let sc=0;
  if(rv)sc+=25;
  if(rv&&rv.defaultNote!=="주문서 업로드 자동인식")sc+=35;
  if(vType&&vType!=="일반거래처"&&vType!=="미지정")sc+=20;
  if(selectedBuyPoManualVendors.size>0){
    for(const sv of selectedBuyPoManualVendors){
      if((rv&&isVendorNameMatch(rv.name,sv))||isVendorNameMatch(c.cellStr,sv)){sc+=120;break;}
    }
  }
  if(String(buyPoVendorTypeFilter||"").startsWith("VENDOR:")){
    const tv=buyPoVendorTypeFilter.slice(7).trim();
    if((rv&&isVendorNameMatch(rv.name,tv))||isVendorNameMatch(c.cellStr,tv))sc+=120;
  }else if(buyPoVendorTypeFilter&&buyPoVendorTypeFilter!=="ALL"&&vType===buyPoVendorTypeFilter){
    sc+=70;
  }
  sc+=Math.max(0,10-c.vIdx);
  return sc;
};
if(_vCands.length>0){
  _vCands.sort((a,b)=>_scoreCand(b)-_scoreCand(a));
  const best=_vCands[0];
  if(best.foundReg){
    regVendor=best.foundReg;
    rawVendorName=best.foundReg.name;
    observedVendorName=best.cellStr;
  }else{
    rawVendorName=best.cellStr;
    observedVendorName=best.cellStr;
  }
}
if(!regVendor){
  for(let cIdx=0;cIdx<row.length;cIdx++){
    if(codeCols.includes(cIdx)||nameCols.includes(cIdx)||qtyCols.includes(cIdx)||vendorCols.includes(cIdx))continue;
    const cellVal=String(row[cIdx]??"").trim();
    if(!cellVal||/^\d+$/.test(cellVal))continue;
    const foundReg=findRegisteredVendor(cellVal);
    if(foundReg){regVendor=foundReg;rawVendorName=foundReg.name;break;}
  }
}
if(observedVendorName&&(!regVendor||normalizeVendorForMatch(observedVendorName)===normalizeVendorForMatch(regVendor.name))){
  rawVendorCounts.set(observedVendorName,(rawVendorCounts.get(observedVendorName)||0)+1);
}
let rawQtyNum=1;
if(qtyCols.length>0){
let foundValidQty=false;
for(let qIdx=0;qIdx<qtyCols.length;qIdx++){
const rawCellVal=String(row[qtyCols[qIdx]]??'').replace(/[,개박스EAea\s]/g,'').trim();
if(rawCellVal==='')continue;
const parsedQ=Number(rawCellVal);
if(!isNaN(parsedQ)){
rawQtyNum=Math.round(parsedQ);
foundValidQty=true;
break;
}
}
if(!foundValidQty)continue;
}
if(rawQtyNum<=0){
skippedNegativeOrZeroCount++;
continue;
}
const matchedProd=findMatchingProductForBuyPo(rowCodes,rowNames);
if(matchedProd){
matchedRowsCount++;
let canonicalVendor=regVendor?regVendor.name:rawVendorName;
if(!canonicalVendor&&selectedBuyPoManualVendors.size===1){
canonicalVendor=Array.from(selectedBuyPoManualVendors)[0];
}
if(canonicalVendor)detectedVendorsSet.add(canonicalVendor);
const key=`${canonicalVendor}__${matchedProd.id}`;
newEntriesMap.set(key,{
vendorName:canonicalVendor,
prodId:matchedProd.id,
qty:(newEntriesMap.get(key)?.qty||0)+rawQtyNum
});
if(canonicalVendor&&!regVendor&&!vendorDirectory.some(v=>normalizeVendorForMatch(v.name)===normalizeVendorForMatch(canonicalVendor))){
vendorDirectory.push({
name:canonicalVendor,
defaultNote:'주문서 업로드 자동인식',
vendorType:getVendorTypeByName(canonicalVendor)
});
}
}else{
unmatchedRowsCount++;
const stashItem={
code:firstCode||firstName,
name:firstName||firstCode,
vendorName:(regVendor?regVendor.name:rawVendorName)||(selectedBuyPoManualVendors.size===1?Array.from(selectedBuyPoManualVendors)[0]:'미지정'),
qty:rawQtyNum,
date:todayStr()
};
unmatchedSkuStash.unshift(stashItem);
newlyUnmatchedList.push(stashItem);
}
}
}
function finishOrders(){
if(newEntriesMap.size>0){
buyPoEntries=[];
newEntriesMap.forEach(val=>{
buyPoEntries.push({
id:'bpo-'+Date.now()+'-'+Math.floor(Math.random()*100000),
vendorName:val.vendorName||'',
prodId:val.prodId,
qty:val.qty
});
});
}
if(unmatchedSkuStash.length>100)unmatchedSkuStash=unmatchedSkuStash.slice(0,100);
const aliasProposals=[];
rawVendorCounts.forEach((count,alias)=>{
const candidates=getVendorAliasCandidates(alias);
if(candidates.length>0)aliasProposals.push({alias,candidate:candidates.length===1?candidates[0].name:'',candidates,count});
});
const _countZeroPriceExcluded=()=>buyPoEntries.filter(e=>{
  if((Number(e.qty)||0)<=0)return false;
  const p=products.find(prod=>prod.id===e.prodId);
  if(!p)return false;
  const vTrim=String(e.vendorName||"").trim();
  if(vTrim&&!isVendorAllowedByBuyPoSelection(vTrim))return false;
  return !isProductEligibleForBuyPo(p);
}).length;
let visibleEntries=getFilteredBuyPoEntries();
let skippedZeroPriceCount=_countZeroPriceExcluded();
if(matchedRowsCount>0&&visibleEntries.length===0&&skippedZeroPriceCount===0){
  if(selectedBuyPoManualVendors.size>0)selectedBuyPoManualVendors.clear();
  if(String(buyPoVendorTypeFilter).startsWith("VENDOR:"))buyPoVendorTypeFilter="ALL";
  visibleEntries=getFilteredBuyPoEntries();
  skippedZeroPriceCount=_countZeroPriceExcluded();
  if(visibleEntries.length===0&&skippedZeroPriceCount===0&&buyPoVendorTypeFilter!=="ALL"){
    const prevFilter=buyPoVendorTypeFilter;
    buyPoVendorTypeFilter="ALL";
    visibleEntries=getFilteredBuyPoEntries();
    skippedZeroPriceCount=_countZeroPriceExcluded();
    showToast(`업로드한 엑셀 내 거래처(${Array.from(detectedVendorsSet).join(", ")||"미지정"}) 중 [${prevFilter}] 조건에 해당하는 건이 없어 전체 거래처 모드로 표시합니다.`,"warning");
  }
}
saveToStorage();
renderBuyPoTab();
updatePoBadge();
const visibleQtySum=visibleEntries.reduce((s,x)=>s+(Number(x.qty)||0),0);
const vendorCount=detectedVendorsSet.size;
const extraNotes=[];
if(skippedZeroPriceCount>0)extraNotes.push(`${getBuyPoChannelConfig().shortLabel} 매입가 0원 ${skippedZeroPriceCount}건 제외`);
if(skippedNegativeOrZeroCount>0)extraNotes.push(`음수/0수량 ${skippedNegativeOrZeroCount}건 제외`);
if(unmatchedRowsCount>0)extraNotes.push(`미매칭 품목 ${unmatchedRowsCount}건 보관함 저장`);
const noteStr=extraNotes.length>0?` (${extraNotes.join(" · ")})`: "";
if(pastedRows&&!matchedRowsCount){
 openUnmatchedStashModal();
 showToast('매칭된 품목이 없어 기존 발주 목록은 유지했습니다. 미매칭 '+unmatchedRowsCount+'건을 보관함에 저장했습니다.','warning');
}else if(visibleEntries.length>0){
  showToast(`엑셀 거래처 매칭 취합 완료! (인식 거래처 ${vendorCount}곳 · 취합 ${visibleEntries.length}건 / 총 ${visibleQtySum.toLocaleString()}개)${noteStr}`);
}else if(skippedZeroPriceCount>0){
  showToast(`선택한 거래처의 매칭 품목 ${skippedZeroPriceCount}건이 모두 [${getBuyPoChannelConfig().shortLabel} 매입가 0원(미등록)] 상태라 취합에서 제외되었습니다.`,"warning");
}else if(unmatchedRowsCount>0){
  openUnmatchedStashModal();
  showToast(`일치하는 마스터 상품이 없어 ${unmatchedRowsCount}건을 미매칭 보관함으로 이동했습니다.`,"warning");
}else{
  showToast(`조건에 부합하는 취합 품목이 없습니다.${noteStr}`,"warning");
}
if(aliasProposals.length>0)openVendorAliasSuggestionModal(aliasProposals);
}
if(pastedRows){
 collectSheet(pastedRows);
 if(!matchedRowsCount&&!unmatchedRowsCount){
  if(!document.getElementById('buy-po-paste-error').textContent)fail('품목과 1개 이상의 유효한 수량이 있는 주문 행을 확인해 주세요.');
  return;
 }
 closeModal();
 finishOrders();
 return;
}
files.forEach(file=>{
const reader=new FileReader();
reader.onload=function(e){
try{
const wb=XLSX.read(new Uint8Array(e.target.result),{ type:'array'});
wb.SheetNames.forEach(sheetName=>{
const sheet=wb.Sheets[sheetName];
const rawRows=XLSX.utils.sheet_to_json(sheet,{defval:'',header:1});
collectSheet(rawRows);
});
}catch(err){
console.error(err);
}
processedFiles++;
if(processedFiles===files.length)finishOrders();
};
reader.readAsArrayBuffer(file);
});
}
