function registerAllUnmatchedStashToMaster(){
if(!unmatchedSkuStash||unmatchedSkuStash.length===0)return;
let count=0;
while(unmatchedSkuStash.length>0){
const item=unmatchedSkuStash[0];
const newProd={
id:'prod-'+Date.now()+'-'+count+'-'+Math.floor(Math.random()*1000),
name:item.name||item.code,
subtitle:'주문서 업로드 자동연동 상품',
itemCode:item.code||item.name,
bomCode:item.code||'',
barcode:'',
category:guessCategoryFromProductName(item.name||item.code),
isFavorite:false,
salesUrl:'https://smartstore.naver.com/',
thumbImg:createProductSvgDataUri(item.name||item.code,item.code||'','#f8fafc','#0d9488','NEW'),
purchasePrice:0,
groupBuyPurchasePrice:0,
closedMallPurchasePrice:0,
nDeliveryPurchasePrice:0,
ecommercePrices:{consumer:0,regular:0,event:0,special:0},
useStock:true,
currentStock:0,
weeklySales:Number(item.qty)||1,
memo:`[미매칭 보관함 일괄등록] 거래처: ${item.vendorName}`,
nDelivery:{
enabled:true,
bomCode:item.code||'',
purchasePrice:0,
unitsPerBox:6,
unitsPerPallet:144,
boxWidthCm:50,
boxLengthCm:40,
boxHeightCm:35,
boxCbm:0.07,
boxWeightG:5000,
leadTimeDays:0
},
vendors:item.vendorName&&item.vendorName!=='미지정'?[{id:'v-0',name:item.vendorName,supplyPrice:0,note:'보관함 자동연동(단가 미입력)'}]:[],
priceHistory:[],
specs:{'모델명':item.name||item.code}
};
products.unshift(newProd);
if((Number(item.qty)||0)>0){
const vName=item.vendorName==='미지정'?'':(item.vendorName||'');
const existing=buyPoEntries.find(x=>(x.vendorName||'')===vName&&x.prodId===newProd.id);
if(existing)existing.qty+=Number(item.qty)||1;
else buyPoEntries.push({
id:'bpo-'+Date.now()+'-'+count+'-'+Math.floor(Math.random()*1000),
vendorName:vName,
prodId:newProd.id,
qty:Number(item.qty)||1
});
}
unmatchedSkuStash.shift();
count++;
}
syncVendorDirectoryFromProducts();
saveToStorage();
closeModal();
refreshAllViews();
showToast(`미매칭 ${count}건이 모두 마스터에 등록되고 매입 발주서(STEP 3)에 취합되었습니다!`);
}
function openUnmatchedStashModal(){
const rowsHtml=unmatchedSkuStash.length===0
?`<div class="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200">임시 보관함에 저장된 미매칭 품목코드가 없습니다.</div>`
:unmatchedSkuStash.map((u,idx)=>`
<div class="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"> <div> <div class="flex items-center gap-1.5"> <span class="font-mono font-extrabold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">${esc(u.code)}</span> <strong class="text-slate-900">${esc(u.name)}</strong> </div> <div class="text-[11px] text-slate-500 mt-0.5">거래처: <strong>${esc(u.vendorName)}</strong> · 수량: <strong>${u.qty}개</strong> · 업로드일: ${esc(u.date)}</div> </div> <div class="flex items-center gap-1.5"> <button type="button" onclick="registerUnmatchedSkuToMaster(${idx})" class="ui-micro-btn bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold transition">
+ 보이러 마스터에 즉시 등록 & 발주반영
</button> <button type="button" onclick="unmatchedSkuStash.splice(${idx},1); saveToStorage(); openUnmatchedStashModal(); updatePoBadge();" class="ui-micro-btn bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold">삭제</button> </div> </div>
`).join('');
const bodyHtml=`
<div class="space-y-3 text-xs"> <div class="flex flex-wrap items-center justify-between gap-2 bg-amber-50 p-3 rounded-xl border border-amber-200"> <p class="text-amber-900 flex-1">주문서 업로드 시 <strong>'보이러 상품 리스트'에 품목코드가 없어 제외된 항목</strong>들입니다. 우측 버튼으로 한 번에 마스터 등록 및 매입 발주서 취합 반영이 가능합니다.</p>
${unmatchedSkuStash.length>0?`
<div class="flex items-center gap-1.5"> <button type="button" onclick="registerAllUnmatchedStashToMaster()" class="bg-teal-600 hover:bg-teal-700 text-white font-extrabold whitespace-nowrap shadow-2xs"><i class="fa-solid fa-bolt"></i> 전체 일괄 등록 & 반영 (${unmatchedSkuStash.length}건)</button> <button type="button" onclick="confirmResetAction('unmatchedStash')" class="bg-rose-600 hover:bg-rose-700 text-white font-bold whitespace-nowrap"><i class="fa-solid fa-trash-can"></i> 비우기</button> </div>
` :''}
</div> <div class="space-y-2 max-h-80 overflow-y-auto pr-1">${rowsHtml}</div> </div>
`;
openModal('<i class="fa-solid fa-box-archive text-amber-500 mr-1.5"></i> 미매칭 신규 품목코드 임시 보관함',bodyHtml);
}
async function downloadBuyPoOrderTemplate(){
const sampleProds=products.slice(0,3);
const rows=sampleProds.length>0
?sampleProds.map((p,i)=>({
'거래처':(p.vendors&&p.vendors[0]?.name)||(i===0?'스마트스토어':'현대이지웰'),
'품목코드':p.itemCode||'',
'품명':p.name||'',
'수량':Math.max(1,Number(p.nDelivery?.unitsPerBox)||6)*2
}))
:[
{'거래처':'현대이지웰','품목코드':'[보이러]전기요_UB51','품명':'보이러 전기요 UB 51','수량':12},
{'거래처':'네이버 N배송','품목코드':'[보이러]전기요_UB60','품명':'보이러 전기요 UB 60','수량':24}
];
await downloadExcelFile(rows,'주문서업로드양식',`보이러_매입발주_주문서업로드_양식_${todayStr()}.xlsx`,[22,32,28,12],'매입 발주서 자동취합용 주문서 엑셀 양식이 저장되었습니다!');
}
function registerUnmatchedSkuToMaster(idx){
const item=unmatchedSkuStash[idx];
if(!item)return;
const newProd={
id:'prod-'+Date.now()+'-'+Math.floor(Math.random()*1000),
name:item.name||item.code,
subtitle:'미매칭 보관함 연동 상품',
itemCode:item.code,
bomCode:item.code,
barcode:'',
category:guessCategoryFromProductName(item.name),
isFavorite:false,
salesUrl:'https://smartstore.naver.com/',
thumbImg:createProductSvgDataUri(item.name||item.code,item.code,'#f8fafc','#0d9488','NEW'),
purchasePrice:0,
groupBuyPurchasePrice:0,
closedMallPurchasePrice:0,
nDeliveryPurchasePrice:0,
ecommercePrices:{consumer:0,regular:0,event:0,special:0},
useStock:true,
currentStock:0,
weeklySales:item.qty,
memo:`[미매칭 보관함에서 등록] 거래처: ${item.vendorName}`,
nDelivery:{
enabled:true,
bomCode:item.code,
purchasePrice:0,
unitsPerBox:6,
unitsPerPallet:144,
boxWidthCm:50,
boxLengthCm:40,
boxHeightCm:35,
boxCbm:0.07,
boxWeightG:5000,
leadTimeDays:0
},
vendors:item.vendorName&&item.vendorName!=='미지정'?[{id:'v-0',name:item.vendorName,supplyPrice:0,note:'보관함 자동연동(단가 미입력)'}]:[],
priceHistory:[],
specs:{'모델명':item.name||item.code}
};
products.unshift(newProd);
if((Number(item.qty)||0)>0){
buyPoEntries.push({
id:'bpo-'+Date.now(),
vendorName:item.vendorName==='미지정'?'':(item.vendorName||''),
prodId:newProd.id,
qty:Number(item.qty)||1
});
}
unmatchedSkuStash.splice(idx,1);
syncVendorDirectoryFromProducts();
saveToStorage();
refreshAllViews();
openUnmatchedStashModal();
showToast(`'${newProd.name}' 마스터 등록 및 매입 발주서 반영이 완료되었습니다!`);
}
async function exportBuyPoMultiSheetExcel(detailed=false){
  const filteredEntries=getFilteredBuyPoEntries();
  if(!filteredEntries.length)return showToast('매입 발주서에 담긴 품목이 없습니다. 주문서를 업로드하거나 좌측에서 상품을 담아주세요.','warning');
  const channelType=buyPoChannelType;
  const cfg=getBuyPoChannelConfig(channelType);
  const date=todayStr();
  const items=summarizeBuyOrders(filteredEntries).map(({product,qty})=>({product,qty,price:cfg.getPrice(product)}));
  const history=items.map(({product:p,qty})=>({prodId:p.id,itemCode:p.itemCode||'',name:p.name||'',qty}));
  const meta={channelType,vendorTypeFilter:buyPoVendorTypeFilter,customPrices:{...buyPoCustomPrices},
    subtotalEntries:filteredEntries.map(({vendorName,prodId,qty})=>({vendorName:vendorName||'',prodId,qty:Number(qty)}))};
  try{
    const result=detailed
      ? await saveBuyPoDetails(items,filteredEntries,cfg,date)
      : await savePriceRequest(items,cfg.shortLabel,date);
    if(result!=='cancelled'){
      recordOrderHistory('매입발주('+cfg.shortLabel+')',cfg.shortLabel+' ('+meta.vendorTypeFilter+')',
        history,history.reduce((sum,item)=>sum+item.qty,0),meta);
    }
  }catch(error){
    console.error(error);
    showToast('매입 발주서를 저장하지 못했습니다.','error');
  }
}
function saveBuyPoDetails(items,filteredEntries,cfg,date){
const sortedSummaryList=items.slice().sort((a,b)=>String(a.product.name||'').localeCompare(String(b.product.name||''),'ko',{numeric:true}));
const summaryRows=sortedSummaryList.map(item=>{
const p=item.product;
const row={};
row['품목코드']=p.itemCode||'';
row['품명']=p.name||'';
row['원공급가(일반매입가)']=Number(p.purchasePrice)||0;
row[cfg.colHeader]=item.price;
row['수량']=item.qty;
return row;
});
const sortedSubtotalEntries=[...filteredEntries].filter(e=>(Number(e.qty)||0)>0).sort((a,b)=>{
const vComp=String(a.vendorName||'').localeCompare(String(b.vendorName||''),'ko',{numeric:true});
if(vComp!==0)return vComp;
const pA=products.find(prod=>prod.id===a.prodId);
const pB=products.find(prod=>prod.id===b.prodId);
return String(pA?.name||'').localeCompare(String(pB?.name||''),'ko',{numeric:true});
});
const subtotalRows=sortedSubtotalEntries.map(e=>{
const p=products.find(prod=>prod.id===e.prodId);
const row={};
row['거래처']=e.vendorName||'';
row['품목코드']=p?.itemCode||'';
row['품명']=p?.name||'';
row['원공급가(일반매입가)']=Number(p?.purchasePrice)||0;
row[cfg.colHeader]=cfg.getPrice(p);
row['수량']=Number(e.qty)||0;
return row;
});
const wb=XLSX.utils.book_new();
const wsSummary=XLSX.utils.json_to_sheet(summaryRows);
wsSummary['!cols']=[{wch:30},{wch:28},{wch:20},{wch:20},{wch:12}];
XLSX.utils.book_append_sheet(wb,wsSummary,'총계');
const wsSubtotal=XLSX.utils.json_to_sheet(subtotalRows);
wsSubtotal['!cols']=[{wch:22},{wch:30},{wch:28},{wch:20},{wch:20},{wch:12}];
XLSX.utils.book_append_sheet(wb,wsSubtotal,'소계');
const fileName=date.slice(2).replaceAll('-','')+'_보이러_매입발주서_'+cfg.shortLabel+'_총계소계.xlsx';
return saveWorkbookFile(wb,fileName,fileName+' 저장 완료');
}
async function exportVendorPoInternalExcel(){
const selectedList=supplyCartItems();
if(selectedList.length===0)return showToast('발주서에 담긴 품목이 없습니다.','warning');
selectedList.sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'ko',{numeric:true}));
const rows=selectedList.map((p,idx)=>{
const qty=Number(poCart[p.id])||0;
const costInfo=getPoProductPurchaseInfo(p);
const supplyInfo=getPoProductSupplyInfo(p,selectedPoVendor);
const unitMargin=supplyInfo.price-costInfo.incVat;
const marginRate=supplyInfo.price>0?Number(((unitMargin/supplyInfo.price)*100).toFixed(1)):0;
return{
'순번':idx+1,
'지정거래처명':selectedPoVendor||'',
'품목코드':p.itemCode||'',
'BOM코드':getProductBomCode(p),
'품목명':p.name||'',
'발주수량':qty,
'적용매입기준':costInfo.basisLabel,
'매입단가(VAT별도)':costInfo.exVat,
'매입단가(VAT포함환산)':costInfo.incVat,
'지정거래처공급가(VAT포함)':supplyInfo.price,
'공급단가비고':supplyInfo.note||'',
'단품마진액':unitMargin,
'마진율(%)':marginRate,
'총공급가합계(VAT포함)':supplyInfo.price*qty,
'총예상마진합계':unitMargin*qty
};
});
const safeVendorFile=(selectedPoVendor||'거래처').replace(/[\/\\?%*:|"<>]/g,'_');
await downloadExcelFile(rows,'내부마진검토표',`보이러_내부마진정산_${safeVendorFile}_${todayStr()}.xlsx`,[6,20,28,18,25,10,16,16,18,18,26,14,12,18,16],'매입가·지정거래처 공급가·마진율이 포함된 내부 보고용 엑셀이 저장되었습니다!');
}
function recordOrderHistory(type,vendorName,items,totalQty,meta=null){
const nowStr=nowDateTimeStr();
const rec={id:'hist-'+Date.now(),date:nowStr,type,vendorName,itemCount:items.length,totalQty,items};
if(meta&&typeof meta==='object')rec.meta=meta;
orderHistory.unshift(rec);
if(orderHistory.length>25)orderHistory=orderHistory.slice(0,25);
saveToStorage();
}
