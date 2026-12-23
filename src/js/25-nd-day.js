function ndDay(raw){
 const parts=String(raw||'').match(/(20\d{2})\D{0,3}(\d{1,2})\D{0,3}(\d{1,2})/);
 if(!parts)return '';
 const key=parts[1]+'-'+parts[2].padStart(2,'0')+'-'+parts[3].padStart(2,'0');
 return Number.isFinite(Date.parse(key))&&new Date(key).toISOString().slice(0,10)===key?key:'';
}
function stockForecast(entry,date,mode,received){
 const history=entry.target.ndChecks||{};
 const points=Object.keys(history).sort();
 const old=points.at(-1)>date;
 const point={stock:entry.stockSum,inbound:received,centers:[...entry.centers].sort().join('|')};
 const result={point,old,weekly:null,note:'기존 판매량 유지'};
 if(!entry.hasStock){
 if(entry.hasWeekly&&!old){result.weekly=entry.weeklyVal;result.note='파일 판매량'}
 return result;
 }
 if(old){result.note='과거 자료 · 현재고 유지';return result}
 if(mode==='file'){if(entry.hasWeekly){result.weekly=entry.weeklyVal;result.note='파일 판매량'}return result}
 const prior=points.filter(k=>k<date);
 if(!prior.length){
 if(entry.hasWeekly){result.weekly=entry.weeklyVal;result.note='첫 기준 · 파일 판매량'}
 else result.note='첫 기준 · 기존 판매량 유지';
 return result;
 }
 const day=k=>Date.parse(k)/86400000;
 let previous=point,end=date,qty=0,days=0;
 for(const start of prior.reverse()){
 const first=history[start],span=day(end)-day(start);
 if(!(span>0)||first.centers!==previous.centers){if(!days)result.note='센터 변경 · 기존 판매량 유지';break}
 const movement=first.stock+previous.inbound-previous.stock;
 if(movement<0){if(!days)result.note='입고 확인 필요 · 기존 판매량 유지';break}
 const used=Math.min(7-days,span);
 qty+=movement*used/span;days+=used;
 if(days===7)break;
 end=start;previous=first;
 }
 if(days){result.weekly=Math.round(qty*7/days);result.note=days+'일 재고 변동 · 주간 추정'}
 return result;
}
function confirmStockChecks(entries,stamp,apply){
 const list=[...entries.values()].filter(e=>e.target.nDelivery?.enabled&&(e.hasStock||e.hasWeekly));
 const date=ndDay(stamp)||todayStr();
 const body=`<div id="nd-checks"><div class="nd-check-tools"><label>재고 기준일 <input id="nd-asof" type="date" value="${date}" max="${todayStr()}"></label>
 <select id="nd-mode" aria-label="주간 판매량 산정"><option value="auto">재고로 주간 판매량 추정</option><option value="file">파일 판매량 사용 · 없으면 유지</option></select></div>
 <p>직전 재고에 실제 입고를 더한 뒤 현재고를 뺍니다. 최근 7일을 일할 계산하며, 기록이 짧으면 7일로 환산합니다. 반품·재고 조정은 실제 판매와 차이가 날 수 있습니다.</p>
 <p>비교 이력은 품목당 최근 90건을 보관합니다. 입고는 직전 기준일 이후 실제 입고된 수량만 입력하세요. 같은 날은 덮어쓰며 과거 날짜는 이력만 저장합니다.</p>
 <div class="nd-check-list">${list.map((e,i)=>`<div><span><strong>${esc(e.target.name)}</strong><small></small></span><label>입고 <input type="number" min="0" step="1" aria-label="${esc(e.target.name)} 실제 입고" ${e.hasStock?'':'disabled'}></label><output></output></div>`).join('')}</div>
 ${list.length?'':'<p>일치하는 운영 상품이 없습니다. 적용하면 미매칭 목록을 확인할 수 있습니다.</p>'}</div>`;
 openModal('N배송 재고 확인',body,`<button onclick="closeModal()">취소</button><button id="nd-apply" class="font-bold">재고 적용</button>`);
 const get=id=>document.getElementById(id),asof=get('nd-asof'),mode=get('nd-mode'),rows=[...get('nd-checks').querySelectorAll('.nd-check-list>div')];
 function preview(reset){
 const key=asof.value;
 let valid=!!key&&asof.checkValidity();
 rows.forEach((row,i)=>{
 const e=list[i],input=row.querySelector('input'),p=e.target;
 if(reset)input.value=e.hasInbound?e.inbound:p.ndChecks?.[key]?.inbound??0;
 const received=Number(input.value);
 if(!input.checkValidity()||!Number.isSafeInteger(received)||received<0)valid=false;
 const result=stockForecast(e,key,mode.value,received);
 e.plan=result;
 const prev=Object.keys(p.ndChecks||{}).filter(d=>d<key).sort().at(-1);
 row.querySelector('small').textContent=e.hasStock?(prev?prev.slice(5)+' 재고 '+p.ndChecks[prev].stock+' → ':'')+'현재고 '+e.stockSum+'개':'재고 변경 없음';
 row.querySelector('output').textContent=(result.weekly??p.weeklySales??0)+'개/주';
 row.querySelector('output').append(Object.assign(document.createElement('small'),{textContent:result.note}));
 });
 get('nd-apply').disabled=!valid;
 return valid;
 }
 asof.required=true;
 asof.onchange=()=>preview(true);
 get('nd-checks').oninput=e=>preview(e.target===asof);
 get('nd-apply').onclick=()=>{if(preview(false)){get('nd-apply').disabled=true;apply(asof.value)}};
 preview(true);
}

function handleStockExcelUpload(event){
const file=event.target.files?.[0];
if(!file)return;
const reader=new FileReader();
reader.onload=function(e){
try{
const workbook=XLSX.read(new Uint8Array(e.target.result),{ type:'array'});
const sheet=workbook.Sheets[workbook.SheetNames[0]];
const rawRows=XLSX.utils.sheet_to_json(sheet,{defval:'',header:1});
if(!rawRows||rawRows.length===0){
showToast('엑셀 파일에 데이터가 없습니다.','warning');
event.target.value='';
return;
}
let refTimestamp='';
for(let i=0;i<Math.min(5,rawRows.length);i++){
const rowLine=(rawRows[i]||[]).join(' ').trim();
if(rowLine.includes('기준일시')){
if(!ndDay(refTimestamp)){const serial=rawRows[i].find(v=>typeof v==='number'&&v>35000&&v<80000);if(serial)refTimestamp=new Date((Math.floor(serial)-25569)*86400000).toISOString().slice(0,10)}
refTimestamp=rowLine.replace(/^\(|\)$/g,'').trim();
break;
}
}
let headerIdx=-1;
for(let i=0;i<Math.min(15,rawRows.length);i++){
const normCells=(rawRows[i]||[]).map(c=>String(c||'').replace(/\s+/g,'').toLowerCase());
const hasKeyCol=normCells.some(c=>
c==='바코드'||c==='barcode'||c==='skuid'||c==='sku_id'||
c==='bom코드'||c==='bom'||c==='품목코드'
);
const hasStockOrNameCol=normCells.some(c=>
c.includes('재고')||c==='현재고'||c==='stock'||
c==='sku명'||c==='상품명'||c==='품목명'
);
if(hasKeyCol&&hasStockOrNameCol){
headerIdx=i;
break;
}
}
if(headerIdx===-1)headerIdx=0;
const headers=(rawRows[headerIdx]||[]).map(h=>String(h||'').trim());
const normHeaders=headers.map(h=>h.replace(/\s+/g,'').toLowerCase());
const findCol=(pred)=>normHeaders.findIndex(pred);
const colBarcode=findCol(h=>h==='바코드'||h==='barcode'||h.includes('바코드'));
const colBom=findCol(h=>h==='skuid'||h==='sku_id'||h==='bom코드'||h==='bom'||h==='bomcode');
const colCode=findCol(h=>h==='품목코드'||h==='erp명'||h==='상품코드'||h==='sku');
const colName=findCol(h=>h==='sku명'||h==='상품명'||h==='품목명'||h==='모델명'||h==='제품명');
const colStock=findCol(h=>h.includes('판매가능재고')||h==='현재고'||h==='재고수량'||h==='가용재고'||h==='재고'||h==='stock');
const colWeekly=findCol(h=>h.includes('주간평균판매')||h.includes('주간판매')||h.includes('일주일판매')||h==='판매량'||h==='weeklysales');
const colCenter=findCol(h=>h.includes('물류센터')||h.includes('물류사'));
const colInbound=findCol(h=>['실제입고수량','실입고수량','입고수량','실입고'].includes(h));
let dataRowCount=0;
const matchedProductStockAccum=new Map();
const unmatchedMap=new Map();
const normBarcode=(s)=>String(s||'').trim().replace(/[\s-]/g,'');
const normText=(s)=>String(s||'').trim().toLowerCase().replace(/\s+/g,'');
for(let rIdx=headerIdx+1;rIdx<rawRows.length;rIdx++){
const r=rawRows[rIdx];
if(!r||r.length===0)continue;
const rowBarcode=colBarcode >= 0?String(r[colBarcode]??'').trim():'';
const rowBom=colBom >= 0?String(r[colBom]??'').trim():'';
const rowCode=colCode >= 0?String(r[colCode]??'').trim():'';
const rowName=colName >= 0?String(r[colName]??'').trim():'';
const centerInfo=colCenter >= 0?String(r[colCenter]??'').trim():'';
if(!rowBarcode&&!rowBom&&!rowCode&&!rowName)continue;
if(rowBom.toUpperCase()==='SUM'||rowBom==='합계'||rowName==='합계')continue;
dataRowCount++;
const newStockRaw=colStock >= 0?r[colStock]: undefined;
const newWeeklyRaw=colWeekly >= 0?r[colWeekly]: undefined;
const parsedStock=(newStockRaw!== undefined &&newStockRaw!=='')
?Number(String(newStockRaw).replace(/,/g,'').trim())
:null;
const safeStock=Number.isFinite(parsedStock)&&String(newStockRaw).trim()!==''?Math.max(0,Math.round(parsedStock)):null;
const parsedWeekly=(newWeeklyRaw!== undefined &&newWeeklyRaw!=='')
?Number(String(newWeeklyRaw).replace(/,/g,'').trim())
:null;
const safeWeekly=Number.isFinite(parsedWeekly)&&String(newWeeklyRaw).trim()!==''?Math.max(0,Math.round(parsedWeekly)):null;
if(safeStock===null&&safeWeekly===null)continue;
const inbound=colInbound<0?'':String(r[colInbound]??'').trim().replace(/,/g,'');
if(inbound&&(!Number.isSafeInteger(Number(inbound))||Number(inbound)<0)){showToast((rIdx+1)+'행 실제 입고 수량을 확인해 주세요.','warning');event.target.value='';return}
let target=null,matchType='';
if(rowBarcode){
const nb=normBarcode(rowBarcode);
target=products.find(p=>normBarcode(p.barcode)===nb);
if(target)matchType='바코드 매칭';
}
if(!target&&rowBom){
const lb=rowBom.toLowerCase();
target=products.find(p=>getProductBomCode(p).toLowerCase()===lb||String(p.itemCode||'').trim().toLowerCase()===lb);
if(target)matchType='SKU ID(BOM) 매칭';
}
if(!target&&rowCode){
const lc=rowCode.toLowerCase();
target=products.find(p=>String(p.itemCode||'').trim().toLowerCase()===lc);
if(target)matchType='품목코드 매칭';
}
if(!target&&rowName){
const ln=normText(rowName);
target=products.find(p=>normText(p.name)===ln||normText(p.itemCode)===ln);
if(target)matchType='상품명(SKU명) 매칭';
}
if(target){
if(!matchedProductStockAccum.has(target.id)){
matchedProductStockAccum.set(target.id,{
target,
matchType,
stockSum:0,
centers:new Set(),inbound:0,hasInbound:false,
hasStock:false,
rawStocks:[],
hasWeekly:false,
weeklyVal:0,
rowBom,
rowBarcode
});
}
const entry=matchedProductStockAccum.get(target.id);
if(safeStock!==null){
if(centerInfo)entry.centers.add(centerInfo);
if(inbound){entry.inbound+=Number(inbound);entry.hasInbound=true}
entry.stockSum+=safeStock;
entry.hasStock=true;
entry.rawStocks.push(parsedStock);
}
if(safeWeekly!==null){
entry.weeklyVal=safeWeekly;
entry.hasWeekly=true;
}
}else{
const uKey=rowBom||rowBarcode||rowCode||rowName;
if(!unmatchedMap.has(uKey)){
unmatchedMap.set(uKey,{
bom:rowBom,
barcode:rowBarcode,
code:rowCode,
name:rowName,
stock:safeStock??0,
weeklySales:safeWeekly??0,
centerInfo,centers:new Set(centerInfo?[centerInfo]:[]),hasStock:safeStock!==null
});
}else{
const uEntry=unmatchedMap.get(uKey);
if(safeStock!==null){uEntry.stock+=safeStock;uEntry.hasStock=true;if(centerInfo)uEntry.centers.add(centerInfo)}
}
}
}
event.target.value='';
if(!matchedProductStockAccum.size&&!unmatchedMap.size)return showToast('유효한 재고 또는 주간 판매량이 없습니다.','warning');
confirmStockChecks(matchedProductStockAccum,refTimestamp,stockDay=>{
unmatchedMap.forEach(u=>u.day=stockDay);
const matchLogs=[];
const skippedNonNDeliveryLogs=[];
let matchedCount=0;
matchedProductStockAccum.forEach(entry=>{
const t=entry.target;
if(!t.nDelivery||!t.nDelivery.enabled){
skippedNonNDeliveryLogs.push(`<li class="text-xs py-1 border-b border-slate-100 flex items-center justify-between gap-2 text-slate-500"><span><strong>${esc(t.name)}</strong> <span class="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-600 font-bold">N배송 미운영 제외</span></span><span class="whitespace-nowrap">기존 ${Number(t.currentStock||0).toLocaleString()}개 유지 (업로드 ${entry.stockSum.toLocaleString()}개 미적용)</span></li>`);
return;
}
const plan=entry.plan;
if(!plan)return;
if(entry.hasStock){
 t.ndChecks={...t.ndChecks,[stockDay]:plan.point};
 const dates=Object.keys(t.ndChecks).sort();
 for(const day of dates.slice(0,-90))delete t.ndChecks[day];
}
if(plan.old){matchLogs.push('<li>'+esc(t.name)+' · 과거 자료, 현재고와 주간 판매량 유지</li>');return}
matchedCount++;
const prevStock=Number(t.currentStock)||0;
if(entry.hasStock)t.currentStock=entry.stockSum;
if(plan.weekly!==null)t.weeklySales=plan.weekly;
if(entry.rowBom&&!getProductBomCode(t)){
t.bomCode=entry.rowBom;
if(!t.nDelivery)t.nDelivery={};
t.nDelivery.bomCode=entry.rowBom;
}
if(entry.rowBarcode&&!t.barcode){
t.barcode=entry.rowBarcode;
}
t.useStock=true;

const rawNote=entry.rawStocks.some(v=>v<0)?` <span class="text-rose-500 text-[10px]">(원본 ${entry.rawStocks.join(',')} ➡️ 0 보정)</span>` :'';
matchLogs.push(`<li class="text-xs py-1.5 border-b border-slate-100 flex items-center justify-between gap-2"><div><strong>${esc(t.name)}</strong> <span class="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 font-bold">${entry.matchType}</span></div><div class="text-right whitespace-nowrap"><span class="text-slate-400">${prevStock}개 ➡️</span> <strong class="text-emerald-700 text-sm">${t.currentStock.toLocaleString()}개</strong>${rawNote}<div>${esc(plan.note)} · ${Number(t.weeklySales)||0}개/주</div></div></li>`);
});
pendingUnmatchedStockRows=Array.from(unmatchedMap.values());
let autoRegisteredCount=0;
if(products.length===0&&pendingUnmatchedStockRows.length>0){
autoRegisteredCount=pendingUnmatchedStockRows.length;
registerPendingUnmatchedStockRows();
event.target.value='';
openModal(
'<i class="fa-solid fa-file-circle-check text-emerald-600 mr-1.5"></i> N배송 재고 엑셀 업로드 및 자동 상품 등록 완료',
`<div class="space-y-3 text-xs">
${refTimestamp?`<div class="inline-block px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-bold">${esc(refTimestamp)}</div>` :''}
<p class="text-sm font-bold text-slate-800">시스템에 등록된 상품이 없어 업로드하신 파일의 <span class="text-emerald-600">${autoRegisteredCount}개 SKU</span>를 N배송 상품으로 자동 등록하고 현재고를 즉시 반영했습니다.</p> </div>`
);
return;
}
saveToStorage();
refreshAllViews();
event.target.value='';
const unmatchedHtml=pendingUnmatchedStockRows.length>0?`
<div class="bg-amber-50 p-3.5 rounded-xl border border-amber-200 space-y-2"> <div class="flex items-center justify-between flex-wrap gap-2"> <div> <strong class="text-xs font-extrabold text-amber-950"><i class="fa-solid fa-circle-info text-amber-600 mr-1"></i>미매칭 SKU ${pendingUnmatchedStockRows.length}건 발견</strong> <p class="text-[11px] text-amber-800 mt-0.5">현재 상품 목록에 바코드나 SKU ID(BOM)가 등록되지 않은 품목입니다. 아래 버튼으로 즉시 신규 등록 및 재고 반영이 가능합니다.</p> </div> <button type="button" onclick="registerPendingUnmatchedStockRows()" class="bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold shadow-2xs transition whitespace-nowrap">
+ 미매칭 ${pendingUnmatchedStockRows.length}건 신규 등록 및 재고 반영
</button> </div> <ul class="max-h-32 overflow-y-auto bg-white p-2.5 rounded-lg border border-amber-200 divide-y divide-slate-100 text-[11px] text-slate-600">
${pendingUnmatchedStockRows.map(u=>`<li class="py-1 flex items-center justify-between gap-2"><span class="truncate"><strong>${esc(u.name||u.code)}</strong> <span class="font-mono text-[10px] text-slate-400">(${esc(u.bom||'-')} / ${esc(u.barcode||'-')})</span></span><strong class="text-emerald-700 whitespace-nowrap">${u.stock.toLocaleString()}개</strong></li>`).join('')}
</ul> </div>
` :'';
const skippedHtml=skippedNonNDeliveryLogs.length>0?`
<div class="bg-slate-100 p-3 rounded-xl border border-slate-200 space-y-1.5"> <strong class="text-xs font-extrabold text-slate-700"><i class="fa-solid fa-ban text-slate-500 mr-1"></i>N배송 미운영 상품 ${skippedNonNDeliveryLogs.length}건 재고 미적용 (자동 제외)</strong> <ul class="max-h-28 overflow-y-auto bg-white p-2 rounded-lg border border-slate-200">${skippedNonNDeliveryLogs.join('')}</ul> </div>
` :'';
openModal(
'<i class="fa-solid fa-file-circle-check text-emerald-600 mr-1.5"></i> N배송 재고 엑셀 일괄 업데이트 완료',
`<div class="space-y-3">
<strong>재고 기준일 ${esc(stockDay)}</strong>
<p class="text-sm font-bold text-slate-800">총 ${dataRowCount}개 재고 행 중 N배송 운영 중인 <span class="text-emerald-600">${matchedCount}개 상품</span>에 자료를 반영했습니다. (기존 STEP 2에 담아놓은 발주 품목은 초기화되지 않고 그대로 보존됩니다)</p> <ul class="max-h-60 overflow-y-auto bg-slate-50 p-3 rounded-xl border border-slate-200">${matchLogs.join('')||'<li class="text-xs text-slate-400">일치하는 N배송 운영 상품이 없습니다.</li>'}</ul>
${skippedHtml}
${unmatchedHtml}
</div>`
);
});
}catch(err){
console.error(err);
showToast('엑셀 파일 분석 중 오류가 발생했습니다.','danger');
}
};
reader.onerror=()=>{event.target.value='';showToast('재고 파일을 읽지 못했습니다.','warning')};
reader.readAsArrayBuffer(file);
}
