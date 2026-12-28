function productSaleAttrs(p){
 const url=String(p.salesUrl||'').trim();
 if(!/^https?:\/\//i.test(url))return 'data-no-sale title="판매페이지 미등록"';
 return 'data-product-sale="'+esc(url)+'" role="link" tabindex="0" title="판매페이지 열기" aria-label="'+esc(p.name)+' 판매페이지 열기"';
}
function followProductImage(e){
 const img=e.target.closest?.('img[data-product-sale]');
 if(!img||e.type==='keydown'&&e.key!=='Enter')return;
 e.stopImmediatePropagation();e.preventDefault();
 if(!e.repeat&&/^https?:\/\//i.test(img.dataset.productSale))window.open(img.dataset.productSale,'_blank','noopener,noreferrer');
}
document.addEventListener('click',followProductImage,true);
document.addEventListener('keydown',followProductImage,true);
let isPoStep2Hidden=false;
let activePoSubTab='supply';
let buyPoChannelType='NDELIVERY';
let buyPoVendorTypeFilter='ALL';
let buyPoPreviewMode='summary';
let buyPoEntries=[];
let buyPoCustomPrices={};
let selectedBuyPoManualVendors=new Set();
let isBuyPoStep2Hidden=false;
let isBuyPoQuickVendorHidden=false;
let unmatchedSkuStash=[];
function saveCartStatesToStorage(){
try{
localStorage.setItem(STORAGE_KEY_NDELIVERY_SELECTED,JSON.stringify(Array.from(selectedNDeliveryIds)));
localStorage.setItem(STORAGE_KEY_SUPPLY_PO_STATE,JSON.stringify({
selectedPoVendor,
poCart,
poGlobalCostBasis,
poItemCostBasis,
poCustomPurchasePrice,
poSelectedVendorOptionIdx,
poCustomSupplyPrice,
poActiveVendorNoteFilter
}));
localStorage.setItem(STORAGE_KEY_BUY_PO_STATE,JSON.stringify({
buyPoChannelType,
buyPoVendorTypeFilter,
buyPoEntries,
buyPoCustomPrices,
selectedBuyPoManualVendors:Array.from(selectedBuyPoManualVendors)
}));
}catch(e){}
}
function renderLastUpdatedDate(){
const el=document.getElementById('header-last-updated-input');
if(el)el.value=lastUpdatedDate||todayStr();
}
function saveLastUpdatedDate(val){
if(!val)return;
lastUpdatedDate=val;
saveToStorage();
showToast(`최종 작성일자가 ${val}로 저장되었습니다.`);
}
function syncAlertThresholdDaysUI(){
const slider=document.getElementById('stock-alert-days');
const label=document.getElementById('stock-alert-days-label');
const bannerBadge=document.getElementById('stock-banner-alert-days-badge');
const thText=document.getElementById('stock-th-alert-days-text');
if(slider)slider.value=alertThresholdDays;
if(label)label.textContent=`${alertThresholdDays}일 이하`;
if(bannerBadge)bannerBadge.textContent=`소진 가능일 ${alertThresholdDays}일 이하 붉은색 경보 표시`;
if(thText)thText.textContent=`소진 가능일 (${alertThresholdDays}일이하 적색)`;
}
function updateAlertThresholdDays(val){
alertThresholdDays=Math.max(1,Math.min(30,Number(val)||7));
try{localStorage.setItem(STORAGE_KEY_ALERT_DAYS,String(alertThresholdDays));}catch(e){}
syncAlertThresholdDaysUI();
renderAllStockTable();
renderNDeliveryCalculator();
updateKpiBar();
}
function toggleFavoriteProduct(event,prodId){
if(event)event.stopPropagation();
const p=products.find(item=>item.id===prodId);
if(!p)return;
p.isFavorite=!p.isFavorite;
saveToStorage();
refreshAllViews();
showToast(`'${p.name}' 즐겨찾기가 ${p.isFavorite?'설정':'해제'}되었습니다.`);
}
function getCategoryStyle(catName){
const colorKey=categoryColors[catName]||'sky';
if(CATEGORY_COLOR_PALETTE[colorKey]){
return{
...CATEGORY_COLOR_PALETTE[colorKey],
pillStyle:'',
activeBtnStyle:'',
dotStyle:'',
isCustom:false
};
}
const parsed=parseColorValueToRgb(colorKey);
const{r,g,b,hex}=parsed;
const darkR=Math.max(0,Math.round(r*0.48));
const darkG=Math.max(0,Math.round(g*0.48));
const darkB=Math.max(0,Math.round(b*0.48));
return{
label:`RGB(${r}, ${g}, ${b})`,
hex,
rgb:[r,g,b],
pill:'border',
pillStyle:`background-color: rgba(${r}, ${g}, ${b}, 0.15); color: rgb(${darkR}, ${darkG}, ${darkB}); border-color: rgba(${r}, ${g}, ${b}, 0.4);`,
activeBtn:'text-white shadow-sm',
activeBtnStyle:`background-color: rgb(${r}, ${g}, ${b}); color: #ffffff; border-color: rgb(${r}, ${g}, ${b});`,
dot:'',
dotStyle:`background-color: rgb(${r}, ${g}, ${b});`,
isCustom:true
};
}
function getPurchaseVatIncluded(exVatPrice){
const val=Number(exVatPrice)||0;
return{exVat:val,incVat:Math.round(val*1.1)};
}

let _prodByIdMap=null;
let _prodIndexVersion=0;
let _salesDataVersion=0;
function invalidateProductIndex(){

_prodByIdMap=null;
_prodIndexVersion++;
}











function getProductBomCode(p){
return String(p?.bomCode||p?.nDelivery?.bomCode||DEFAULT_BOM_MAP[p?.id]||'').trim();
}
function normalizeSalesMatchCode(value){return String(value||'').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g,'').trim().toUpperCase();}
function getShippingType(r){
const explicit=String(r?.shippingType||'').trim();
if(explicit==='N배송'||explicit==='일반배송'||explicit==='미분류')return explicit;
const legacy=String(r?.deliveryType||'').trim();
if(/N배송|내일배송|도착보장/i.test(legacy))return'N배송';
if(/일반배송/i.test(legacy))return'일반배송';
return'N배송';
}
function salesRecordMatchesProduct(r,p){
if(!r||!p)return false;
const resolved=resolveSalesRecordProductInfo(r);
if(resolved.matchedProductId&&resolved.matchedProductId===p.id)return true;
const bom=normalizeSalesMatchCode(getProductBomCode(p));
const code=normalizeSalesMatchCode(p.itemCode);
const rb=normalizeSalesMatchCode(r.bom), rc=normalizeSalesMatchCode(r.sellerProductCode||r.itemCode);
if(bom&&rb===bom)return true;
if(code&&rc===code)return true;
return false;
}
function getSalesProductGroupKey(r,resolved=resolveSalesRecordProductInfo(r)){
return resolved.matchedProductId?('PRODUCT:'+resolved.matchedProductId):('RAW:'+normalizeSalesMatchCode(r.sellerProductCode||r.itemCode||r.bom||r.itemName));
}
function resolveSalesRecordProductInfo(r){
const sellerCode=normalizeSalesMatchCode(r?.sellerProductCode||'');
const fileCode=normalizeSalesMatchCode(r?.itemCode||'');
const code=sellerCode||fileCode;
if(code){
const matches=products.filter(p=>normalizeSalesMatchCode(p.itemCode)===code);
if(matches.length===1){const p=matches[0];return{displayName:p.name,originalFileName:r.itemName||p.name,itemCode:p.itemCode||r.itemCode||'-',isBomMatched:false,isProductMatched:true,matchType:sellerCode?'판매자 상품코드':'품목코드',matchedProductId:p.id};}
}
const bom=String(r?.bom||'').trim();
if(bom){const matches=products.filter(p=>normalizeSalesMatchCode(getProductBomCode(p))===normalizeSalesMatchCode(bom));if(matches.length===1){const p=matches[0];return{displayName:p.name,originalFileName:r.itemName||p.name,itemCode:p.itemCode||r.itemCode||'-',isBomMatched:true,isProductMatched:true,matchType:'BOM',matchedProductId:p.id};}}
const name=String(r?.itemName||'').trim();
if(name){const matches=products.filter(p=>normalizeSalesMatchCode(p.name)===normalizeSalesMatchCode(name));if(matches.length===1){const p=matches[0];return{displayName:p.name,originalFileName:name,itemCode:p.itemCode||r.itemCode||'-',isBomMatched:false,isProductMatched:true,matchType:'상품명',matchedProductId:p.id};}}
return{displayName:r?.itemName||r?.sellerProductCode||r?.itemCode||'-',originalFileName:r?.itemName||'-',itemCode:r?.sellerProductCode||r?.itemCode||'-',isBomMatched:false,isProductMatched:false,matchType:'미매칭',matchedProductId:null};
}
function getPoProductPurchaseInfo(p){
const basis=poItemCostBasis[p.id]||poGlobalCostBasis||'GENERAL';
if(basis==='CUSTOM'&&poCustomPurchasePrice[p.id]!== undefined){
const customExVat=Math.max(0,Number(poCustomPurchasePrice[p.id])||0);
return{
basis:'CUSTOM',
basisLabel:'임의입력 매입가',
exVat:customExVat,
incVat:Math.round(customExVat*1.1)
};
}
let rawExVat=Number(p.purchasePrice)||0;
let basisLabel='일반 매입가';
if(basis==='GROUP'){
rawExVat=Number(p.groupBuyPurchasePrice)||0;
basisLabel='공동구매 매입가';
}else if(basis==='CLOSED'){
rawExVat=Number(p.closedMallPurchasePrice)||0;
basisLabel='폐쇄몰 매입가';
}else if(basis==='NDELIVERY'){
rawExVat=getBuyPoChannelConfig(basis).getBaseChannelPrice(p);
basisLabel='N배송 매입가';
}
return{
basis,
basisLabel,
exVat:rawExVat,
incVat:Math.round(rawExVat*1.1)
};
}
function getPoProductSupplyInfo(p,vendorName){
const vTrim=String(vendorName||'').trim();
const allVendors=p.vendors||[];
let matchedVendors=[];
if(vTrim&&vTrim!=='미지정거래처'){
matchedVendors=allVendors.filter(v=>String(v.name||'').trim()===vTrim);
if(matchedVendors.length===0){
matchedVendors=allVendors.filter(v=>isVendorNameMatch(v.name,vTrim));
}
}else{
matchedVendors=allVendors;
}
const isMatchedVendor=matchedVendors.length>0;
let selectedIdx=poSelectedVendorOptionIdx[p.id]??0;
if(selectedIdx<0||selectedIdx >= matchedVendors.length)selectedIdx=0;
let defaultSupplyPrice=Number(p.ecommercePrices?.regular)||0;
let note='지정 거래처 단가 미등록 (상시가 기본 적용)';
let sourceLabel='기본 상시가';
if(isMatchedVendor){
const chosen=matchedVendors[selectedIdx]||matchedVendors[0];
defaultSupplyPrice=Number(chosen.supplyPrice)||0;
const chosenNote=String(chosen.note||'').trim();
note=chosenNote||`${chosen.name||vTrim} 기본 공급가`;
sourceLabel=chosenNote?`${chosen.name} [${chosenNote}]` :`${chosen.name} 공급가`;
}
if(poCustomSupplyPrice[p.id]!== undefined){
return{
price:Number(poCustomSupplyPrice[p.id])||0,
note:'사용자 직접 입력 단가',
sourceLabel:'직접입력',
isMatchedVendor,
matchedVendors,
selectedIdx:-1
};
}
return{
price:defaultSupplyPrice,
note,
sourceLabel,
isMatchedVendor,
matchedVendors,
selectedIdx
};
}
function selectPoVendorPriceOption(prodId,optVal,stopEvent=null){
if(stopEvent)stopEvent.stopPropagation();
if(optVal==='CUSTOM')return;
if(String(optVal).startsWith('EC:')){
const ecPrice=Number(String(optVal).slice(3))||0;
poCustomSupplyPrice[prodId]=ecPrice;
saveCartStatesToStorage();
renderPoCartTable();
renderPoProductPicker();
showToast('선택한 기준 단가가 공급가로 적용되었습니다.');
return;
}
delete poCustomSupplyPrice[prodId];
poSelectedVendorOptionIdx[prodId]=Number(optVal)||0;
saveCartStatesToStorage();
renderPoCartTable();
renderPoProductPicker();
const p=products.find(item=>item.id===prodId);
if(p){
const info=getPoProductSupplyInfo(p,selectedPoVendor);
showToast(`'${p.name}' 공급가가 [${info.note}] (₩${info.price.toLocaleString()})으로 변경되었습니다.`);
}
}





















































































function getBuyPoChannelConfig(channelType=buyPoChannelType){
if(channelType==='CLOSED'){
return{
key:'CLOSED',
shortLabel:'폐쇄몰',
colHeader:'폐쇄몰 매입가',
getBaseChannelPrice:(p)=>Number(p?.closedMallPurchasePrice)||0,
getPrice:(p)=>(p&&buyPoCustomPrices[p.id]!== undefined)?Number(buyPoCustomPrices[p.id]):(Number(p?.closedMallPurchasePrice)||0),
hasValidPrice:(p)=>(p&&buyPoCustomPrices[p.id]!== undefined &&Number(buyPoCustomPrices[p.id])>0)||(Number(p?.closedMallPurchasePrice)||0)>0
};
}
if(channelType==='GROUP'){
return{
key:'GROUP',
shortLabel:'공동구매',
colHeader:'공동구매 공급가',
getBaseChannelPrice:(p)=>Number(p?.groupBuyPurchasePrice)||0,
getPrice:(p)=>(p&&buyPoCustomPrices[p.id]!== undefined)?Number(buyPoCustomPrices[p.id]):(Number(p?.groupBuyPurchasePrice)||0),
hasValidPrice:(p)=>(p&&buyPoCustomPrices[p.id]!== undefined &&Number(buyPoCustomPrices[p.id])>0)||(Number(p?.groupBuyPurchasePrice)||0)>0
};
}
if(channelType==='GENERAL'){
return{
key:'GENERAL',
shortLabel:'일반거래처',
colHeader:'일반 매입가',
getBaseChannelPrice:(p)=>Number(p?.purchasePrice)||0,
getPrice:(p)=>(p&&buyPoCustomPrices[p.id]!== undefined)?Number(buyPoCustomPrices[p.id]):(Number(p?.purchasePrice)||0),
hasValidPrice:(p)=>(p&&buyPoCustomPrices[p.id]!== undefined &&Number(buyPoCustomPrices[p.id])>0)||(Number(p?.purchasePrice)||0)>0
};
}
return{
key:'NDELIVERY',
shortLabel:'N배송',
colHeader:'n배송 공급가',
getBaseChannelPrice:(p)=>Number(p?.nDelivery?.purchasePrice??p?.nDeliveryPurchasePrice)||0,
getPrice:(p)=>(p&&buyPoCustomPrices[p.id]!== undefined)?Number(buyPoCustomPrices[p.id]):(Number(p?.nDelivery?.purchasePrice??p?.nDeliveryPurchasePrice)||0),
hasValidPrice:(p)=>(p&&buyPoCustomPrices[p.id]!== undefined &&Number(buyPoCustomPrices[p.id])>0)||(Number(p?.nDelivery?.purchasePrice??p?.nDeliveryPurchasePrice)||0)>0
};
}
