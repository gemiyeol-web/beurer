function normalizeSalesRevenueRecords(records){
const rows=Array.isArray(records)?records:[];
const orderGroups=new Map();
rows.forEach((r,index)=>{
const prodOrderNo=String(r.prodOrderNo||'').trim();
const itemKey=String(r.sellerProductCode||r.itemCode||r.bom||r.itemName||'').trim();
const status=String(r.status||'').trim();
const shippingType=getShippingType(r);
const groupKey=prodOrderNo
?`${prodOrderNo}¦${itemKey}¦${status}¦${shippingType}`
:`__ROW__${r.no??index}¦${r.date||''}¦${r.time||''}¦${r.orderNo||''}¦${itemKey}¦${shippingType}`;
if(!orderGroups.has(groupKey))orderGroups.set(groupKey,[]);
orderGroups.get(groupKey).push(r);
});
let conflictGroups=0;
orderGroups.forEach(group=>{
const prices=group.map(r=>Math.max(0,Number(r.price)||0));
const distinctPrices=Array.from(new Set(prices));
if(distinctPrices.length>1&&group.length>1)conflictGroups++;
let primaryAssigned=false;
const seenAmounts=new Set();
group.forEach((r,idx)=>{
const amount=Math.max(0,Number(r.price)||0);
const amountKey=String(amount);
const isDuplicateAmount=seenAmounts.has(amountKey);
if(!isDuplicateAmount)seenAmounts.add(amountKey);
r.salesAmount=isDuplicateAmount?0:amount;
r.salesAmountDuplicate=isDuplicateAmount;
r.salesOrderPrimary=!primaryAssigned;
if(!primaryAssigned)primaryAssigned=true;
r.salesAmountConflict=distinctPrices.length>1&&group.length>1;
});
});
return{conflictGroups};
}
function getSalesAmount(record){
if(record&&record.salesAmount!== undefined &&record.salesAmount!==null){
return Math.max(0,Number(record.salesAmount)||0);
}
return Math.max(0,Number(record?.price)||0);
}
function isPrimarySalesRecord(record){
return record?.salesOrderPrimary!== undefined ?!!record.salesOrderPrimary:true;
}
function initSalesData(){
try{
const stored=localStorage.getItem(STORAGE_KEY_SALES);
if(stored){
salesRecords=JSON.parse(stored);
normalizeSalesRevenueRecords(salesRecords);
saveSalesDataToStorage();
}else{
salesRecords=JSON.parse(JSON.stringify(DEFAULT_N_SALES_RECORDS));
}
}catch(e){
salesRecords=JSON.parse(JSON.stringify(DEFAULT_N_SALES_RECORDS));
}
initSalesDateBounds();
}
function saveSalesDataToStorage(){
_salesDataVersion++;
try{
localStorage.setItem(STORAGE_KEY_SALES,JSON.stringify(salesRecords));
}catch(e){
console.warn('Sales data storage failed:',e);
showToast('브라우저 저장 용량(5MB) 초과로 매출 데이터가 저장되지 못했습니다. JSON 백업 후 오래된 월 자료를 정리해 주세요.','danger');
}
}
function getSalesViewDate(r){const value=salesDateBasis==='confirm'?(r?.date||r?.shippingDate):(r?.shippingDate||r?.date);return String(value||'').slice(0,10);}
function setSalesDateBasis(basis){if(!['confirm','dispatch'].includes(basis)||salesDateBasis===basis)return;salesDateBasis=basis;initSalesDateBounds();salesFilters.year='ALL';salesFilters.month='ALL';salesCurrentPage=1;renderSalesTab();}
function initSalesDateBounds(){
if(!salesRecords||salesRecords.length===0){
salesFilters.startDate='';
salesFilters.endDate='';
return;
}
const dates=salesRecords.map(getSalesViewDate).filter(Boolean).sort();
if(dates.length>0){
salesFilters.startDate=dates[0];
salesFilters.endDate=dates[dates.length-1];
}
}
function clearSalesData(){
salesRecords=[];
saveSalesDataToStorage();
resetSalesFilters();
refreshAllViews();
showToast('주문 매출 데이터가 비워졌습니다. 엑셀 업로드 또는 표 붙여넣기로 등록해 주세요.','info');
}
function getSalesImportReplacementRowKey(r){const order=String(r?.prodOrderNo||r?.orderNo||'').trim();const item=String(r?.sellerProductCode||r?.itemCode||r?.bom||r?.itemName||'').trim().toLowerCase();return order&&item?order+'¦'+item+'¦'+getShippingType(r):'';}
function processSalesRawRows(rawRows,sourceLabel='엑셀'){
if(!rawRows||rawRows.length<2){showToast('주문 데이터가 비어있거나 올바르지 않습니다.','warning');return false;}
const cleanHeader=h=>String(h||'').normalize('NFKC').replace(/[\s\u200B-\u200D\uFEFF]/g,'').toLowerCase();
let headerIdx=-1;
for(let i=0;i<Math.min(12,rawRows.length);i++){const hs=rawRows[i].map(cleanHeader);if(hs.some(h=>h.includes('주문일')||h.includes('구매확정일')||h.includes('발송처리일')||h==='결제일')&&hs.some(h=>h.includes('상품명')||h.includes('품목명'))){headerIdx=i;break;}}
if(headerIdx<0){showToast('주문일/구매확정일 또는 발송처리일과 상품명 열이 있는 표를 업로드해 주세요.','danger');return false;}
const headers=rawRows[headerIdx].map(cleanHeader),find=pred=>headers.findIndex(pred);
const confirmDateIndex=find(h=>h.includes('구매확정일'));
const shipDateIndex=[find(h=>h==='발송처리일'),find(h=>h==='배송완료일')].find(i=>i>=0)??-1;
const orderDateIndex=[find(h=>h.includes('주문일')),find(h=>h==='결제일')].find(i=>i>=0)??-1;
const dateIndex=[confirmDateIndex,shipDateIndex,orderDateIndex].find(i=>i>=0)??-1;
const ix={no:find(h=>['no.','번호','순번'].includes(h)),confirmDate:confirmDateIndex,orderDate:orderDateIndex,date:dateIndex,time:find(h=>h.includes('주문시간')),shippingDate:shipDateIndex,orderNo:find(h=>h==='주문번호'),status:find(h=>h==='주문상태'||h==='상태'),detailStatus:find(h=>h==='주문상세상태'),prodOrderNo:find(h=>h.includes('상품주문번호')),bom:find(h=>h==='bom'||h.includes('bom코드')),seller:find(h=>h.includes('판매자상품코드')),itemCode:find(h=>(h.includes('품목코드')||h.includes('상품코드'))&&!h.includes('판매자')),itemName:find(h=>h.includes('품목명')||h.includes('상품명')),orderQty:find(h=>h==='수량'||h==='주문수량'),shippedQty:find(h=>h==='출고수량'),finalAmount:find(h=>h.includes('최종상품별총주문금액')),price:find(h=>h==='금액'||h.includes('판매금액')||h.includes('결제금액')||h.includes('주문금액')||h.includes('총주문금액')),shipAttr:find(h=>h==='배송속성'||h==='배송타입'),deliveryType:find(h=>h.includes('상세배송유형')||h==='배송유형'||h==='배송구분'||h==='배송방법')};
const normalizeDate=v=>{if(v===null||v===undefined||v==='')return'';if(typeof v==='number'){const dt=new Date(Math.round((v-25569)*86400*1000));return dt.toISOString().slice(0,10);}const s=String(v).trim();const m=s.match(/(\d{4})[.\/\-년]\s*(\d{1,2})[.\/\-월]\s*(\d{1,2})/);if(m)return m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');const d=s.replace(/[^0-9]/g,'');return d.length>=8?d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6,8):s.slice(0,10);};
const amount=v=>{const n=Number(String(v??'').replace(/[₩원,\s]/g,'').replace(/[^0-9.-]/g,''));return Number.isFinite(n)?Math.max(0,n):0;};
const shippingClass=v=>{const s=String(v||'').trim();if(/N배송|내일배송|도착보장/i.test(s))return'N배송';if(/일반배송/i.test(s))return'일반배송';return'미분류';};
const parsed=[];
for(let i=headerIdx+1;i<rawRows.length;i++){
const row=rawRows[i]||[];if(!row.some(v=>String(v??'').trim()))continue;const get=n=>n>=0?row[n]:'';const rawConfirmDate=get(ix.confirmDate),rawShipDate=get(ix.shippingDate),rawOrderDate=get(ix.orderDate),confirmDate=normalizeDate(rawConfirmDate),shipDateNorm=normalizeDate(rawShipDate),orderDateNorm=normalizeDate(rawOrderDate),rawDate=rawConfirmDate||rawShipDate||rawOrderDate||get(ix.date),date=confirmDate||shipDateNorm||orderDateNorm||normalizeDate(get(ix.date)),shippingDate=shipDateNorm||date,name=String(get(ix.itemName)||'').trim(),seller=String(get(ix.seller)||'').trim();if(!date&&!name&&!seller)continue;
const rawTime=String(get(ix.time)||'').trim(),dateText=String(rawDate||''),orderQty=amount(get(ix.orderQty)),status=String(get(ix.status)||get(ix.detailStatus)||'').trim(),shippedCell=get(ix.shippedQty);
const inferredShipped=/취소|반품/.test(status)?0:((rawShipDate||/구매확정|교환|배송중|배송완료|배달완료|출고완료/.test(status))?orderQty:0);
const shipped=ix.shippedQty>=0&&String(shippedCell??'').trim()!==''?amount(shippedCell):inferredShipped;
const shipRaw=String(get(ix.shipAttr)||'').trim(),shipType=ix.shipAttr>=0?shippingClass(shipRaw):shippingClass(get(ix.deliveryType)||'N배송'),priceCol=ix.finalAmount>=0?ix.finalAmount:ix.price;
parsed.push({no:get(ix.no)||parsed.length+1,date,shippingDate,time:rawTime||((dateText.match(/\d{1,2}:\d{2}(?::\d{2})?/)||[])[0]||''),orderNo:String(get(ix.orderNo)||'').trim(),status,detailStatus:String(get(ix.detailStatus)||'').trim(),prodOrderNo:String(get(ix.prodOrderNo)||'').trim(),bom:String(get(ix.bom)||'').trim(),sellerProductCode:seller,itemCode:String(get(ix.itemCode)||'').trim()||seller,itemName:name,orderQty,shippedQty:shipped,price:amount(get(priceCol)),shippingType:shipType,deliveryType:String(get(ix.deliveryType)||'').trim()||shipRaw});
}
if(!parsed.length){showToast('유효한 주문 데이터 행을 찾을 수 없습니다.','warning');return false;}
const replacementKeys=new Set(parsed.map(r=>{const ym=String(r.date||'').slice(0,7);return /^\d{4}-\d{2}$/.test(ym)?(ym+'¦'+r.shippingType):'';}).filter(Boolean));
const incomingRowKeys=new Set(parsed.map(getSalesImportReplacementRowKey).filter(Boolean));
const kept=(salesRecords||[]).filter(r=>{
const ym=String(r.date||'').slice(0,7);
if(/^\d{4}-\d{2}$/.test(ym)&&replacementKeys.has(ym+'¦'+getShippingType(r)))return false;
const rowKey=getSalesImportReplacementRowKey(r);
return !(rowKey&&incomingRowKeys.has(rowKey));
});
const merged=[...kept,...parsed].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||''))||String(a.time||'').localeCompare(String(b.time||'')));merged.forEach((r,i)=>r.no=i+1);
const matchCount=parsed.filter(r=>resolveSalesRecordProductInfo(r).isProductMatched).length;const diagnostics=normalizeSalesRevenueRecords(merged);salesRecords=merged;saveSalesDataToStorage();resetSalesFilters();refreshAllViews();
const months=Array.from(new Set(parsed.map(r=>String(r.date||'').slice(0,7)).filter(m=>/^\d{4}-\d{2}$/.test(m)))).sort().join(', ')||'날짜미상',types=Array.from(new Set(parsed.map(r=>r.shippingType))).join(', ');
showToast(sourceLabel+' 반영 완료 · '+months+' · '+types+' · 등록상품 매칭 '+matchCount+'/'+parsed.length+'행 · 해당 월/배송구분만 교체'+(diagnostics.conflictGroups?' (금액 확인 필요 '+diagnostics.conflictGroups+'개 그룹)':''));
return true;
}
function handleSalesExcelUpload(event){const file=event.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=function(e){try{const workbook=XLSX.read(new Uint8Array(e.target.result),{type:'array'});const sheet=workbook.Sheets[workbook.SheetNames[0]];processSalesRawRows(XLSX.utils.sheet_to_json(sheet,{defval:'',header:1}),'엑셀');}catch(err){console.error(err);showToast('엑셀 파일 파싱 중 오류가 발생했습니다.','danger');}finally{event.target.value='';}};reader.readAsArrayBuffer(file);}

function openSalesPasteModal(){
  openModal('매출 표 붙여넣기',`
    <label for="sales-paste-area">엑셀에서 열 제목을 포함한 주문 내역을 복사한 뒤 여기에 붙여넣으세요.</label>
    <textarea id="sales-paste-area" rows="16" spellcheck="false" wrap="off" aria-describedby="sales-paste-help" placeholder="주문일시    상품주문번호    판매자 상품코드    상품명    수량    최종 상품별 총 주문금액    배송속성"></textarea>
    <div class="paste-info">
      <span id="sales-paste-help">같은 연월과 배송 구분의 매출은 새 자료로 교체됩니다. N배송 재고와 주간 판매량은 유지됩니다.</span>
      <output id="sales-paste-count" for="sales-paste-area"></output>
    </div>`,
    `<button type="button" onclick="closeModal()">취소</button><button type="button" class="vd-primary" onclick="importSalesPaste()">매출 자료 반영</button>`);
  const area=document.getElementById('sales-paste-area'),counter=document.getElementById('sales-paste-count');
  area.oninput=()=>{
    const lines=area.value.split('\n').filter(l=>l.trim());
    const cols=lines.reduce((max,line)=>Math.max(max,line.split('\t').length),0);
    counter.textContent=lines.length?`${lines.length.toLocaleString()}행 · ${cols}열 (제목 포함)`:'';
  };
  area.focus({preventScroll:true});
}
