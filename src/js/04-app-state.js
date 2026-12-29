const APP_VERSION='V4.30';
const STORAGE_KEY_PRODUCTS='beurer_pms_products_v3_2';
/* LG_V42_PRODS_GETTER */ window.__getLiveProducts=function(){try{return Array.isArray(products)?products:[];}catch(_){return [];}};
const STORAGE_KEY_CATEGORIES='beurer_pms_categories_v3_2';
const STORAGE_KEY_CAT_COLORS='beurer_pms_cat_colors_v3_2';
const STORAGE_KEY_TEMPLATES='beurer_pms_templates_v3_2';
const STORAGE_KEY_LOGO='beurer_pms_logo_url_v3_2';
const STORAGE_KEY_PO_HISTORY='beurer_pms_po_history_v3_2';
const STORAGE_KEY_SALES='beurer_pms_sales_v3_2';
const STORAGE_KEY_LAST_UPDATED='beurer_pms_last_updated_v3_2';
const STORAGE_KEY_VENDOR_DIR='beurer_pms_vendor_dir_v3_2';
const STORAGE_KEY_ALERT_DAYS='beurer_pms_alert_days_v3_3';
const STORAGE_KEY_UNMATCHED_STASH='beurer_pms_unmatched_stash_v3_8';
const STORAGE_KEY_NDELIVERY_SELECTED='beurer_pms_ndelivery_sel_v4_0';
const STORAGE_KEY_SUPPLY_PO_STATE='beurer_pms_supply_po_state_v4_0';
const STORAGE_KEY_BUY_PO_STATE='beurer_pms_buy_po_state_v4_3';
const CATEGORY_COLOR_PALETTE={
sky:{label:'스카이 블루',hex:'#0284c7',rgb:[2,132,199],pill:'bg-sky-100 text-sky-800 border-sky-200',activeBtn:'bg-sky-600 text-white shadow-sm',dot:'bg-sky-500'},
rose:{label:'로즈 레드',hex:'#e11d48',rgb:[225,29,72],pill:'bg-rose-100 text-rose-800 border-rose-200',activeBtn:'bg-rose-600 text-white shadow-sm',dot:'bg-rose-500'},
emerald:{label:'에메랄드 그린',hex:'#059669',rgb:[5,150,105],pill:'bg-emerald-100 text-emerald-800 border-emerald-200',activeBtn:'bg-emerald-600 text-white shadow-sm',dot:'bg-emerald-500'},
amber:{label:'앰버 옐로우',hex:'#f59e0b',rgb:[245,158,11],pill:'bg-amber-100 text-amber-900 border-amber-200',activeBtn:'bg-amber-500 text-white shadow-sm',dot:'bg-amber-500'},
violet:{label:'바이올렛 퍼플',hex:'#7c3aed',rgb:[124,58,237],pill:'bg-violet-100 text-violet-800 border-violet-200',activeBtn:'bg-violet-600 text-white shadow-sm',dot:'bg-violet-500'},
indigo:{label:'인디고 네이비',hex:'#4f46e5',rgb:[79,70,229],pill:'bg-indigo-100 text-indigo-800 border-indigo-200',activeBtn:'bg-indigo-600 text-white shadow-sm',dot:'bg-indigo-500'},
teal:{label:'티얼 민트',hex:'#0d9488',rgb:[13,148,136],pill:'bg-teal-100 text-teal-800 border-teal-200',activeBtn:'bg-teal-600 text-white shadow-sm',dot:'bg-teal-500'},
slate:{label:'슬레이트 그레이',hex:'#475569',rgb:[71,85,105],pill:'bg-slate-200 text-slate-800 border-slate-300',activeBtn:'bg-slate-800 text-white shadow-sm',dot:'bg-slate-600'}
};
function calcBoxCbm(wCm,lCm,hCm){
const w=Number(wCm)||0;
const l=Number(lCm)||0;
const h=Number(hCm)||0;
if(w<=0||l<=0||h<=0)return 0;
return Number(((w*l*h)/1000000).toFixed(4));
}
function formatCbmValue(val){
const num=Number(val)||0;
if(num<=0)return'0';
return Number(num.toFixed(4)).toLocaleString(undefined,{minimumFractionDigits:0,maximumFractionDigits:4});
}
function rgbToHex(r,g,b){
const clamp=(n)=>Math.max(0,Math.min(255,Math.round(Number(n)||0)));
return'#'+[clamp(r),clamp(g),clamp(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
function parseColorValueToRgb(colorVal){
const raw=String(colorVal||'').trim();
if(CATEGORY_COLOR_PALETTE[raw]){
const p=CATEGORY_COLOR_PALETTE[raw];
return{r:p.rgb[0],g:p.rgb[1],b:p.rgb[2],hex:p.hex,isPreset:true,presetKey:raw};
}
const rgbMatch=raw.match(/rgb\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/i);
if(rgbMatch){
const r=Math.min(255,parseInt(rgbMatch[1],10));
const g=Math.min(255,parseInt(rgbMatch[2],10));
const b=Math.min(255,parseInt(rgbMatch[3],10));
return{r,g,b,hex:rgbToHex(r,g,b),isPreset:false,presetKey:'custom'};
}
const hexMatch=raw.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
if(hexMatch){
let h=hexMatch[1];
if(h.length===3)h=h.split('').map(ch=>ch+ch).join('');
const r=parseInt(h.slice(0,2),16);
const g=parseInt(h.slice(2,4),16);
const b=parseInt(h.slice(4,6),16);
return{r,g,b,hex:'#'+h.toLowerCase(),isPreset:false,presetKey:'custom'};
}
const def=CATEGORY_COLOR_PALETTE.sky;
return{r:def.rgb[0],g:def.rgb[1],b:def.rgb[2],hex:def.hex,isPreset:true,presetKey:'sky'};
}
const DEFAULT_CATEGORIES=['전기요/워머','찜질기/방석','혈압계/체온계','전동칫솔/구강케어','마사지기/헬스케어'];
const DEFAULT_CATEGORY_COLORS={
'전기요/워머':'rose',
'찜질기/방석':'amber',
'혈압계/체온계':'emerald',
'전동칫솔/구강케어':'sky',
'마사지기/헬스케어':'violet'
};
const esc=(s)=>String(s??'')
.replace(/&/g,'&amp;')
.replace(/</g,'&lt;')
.replace(/>/g,'&gt;')
.replace(/"/g,'&quot;')
.replace(/'/g,'&#39;');
const escJs=(s)=>String(s??'')
.replace(/\\/g,'\\\\')
.replace(/'/g,"\\'")
.replace(/"/g,'&quot;')
.replace(/\r/g,'\\r')
.replace(/\n/g,'\\n');
const todayStr=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const nowDateTimeStr=()=>{const d=new Date();return`${todayStr()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;};
function parseExcelNumber(v,fb=0){if(v===null||v===undefined||v==='')return fb;const n=Number(String(v).replace(/[₩원,\s]/g,'').trim());return Number.isFinite(n)?n:fb;}
function isCancelledSalesRecord(r){return /취소|반품/.test(String(r?.status||''));}
function parseEcommercePriceValue(rawVal){
const trimmed=String(rawVal??'').trim();
if(!trimmed)return 0;
const cleanedNum=trimmed.replace(/,/g,'');
if(/^\d+(\.\d+)?$/.test(cleanedNum)){
return Number(cleanedNum);
}
return trimmed;
}
function isNumericPrice(val){
if(typeof val==='number'&&!isNaN(val))return true;
const s=String(val??'').replace(/,/g,'').trim();
return s!==''&& /^\d+(\.\d+)?$/.test(s);
}
function formatEcommercePriceDisplay(val){
if(isNumericPrice(val)){
return'₩'+Number(String(val).replace(/,/g,'')).toLocaleString();
}
const text=String(val??'').trim();
return text||'-';
}
function copyTextToClipboard(text,successMsg){
if(navigator.clipboard&&navigator.clipboard.writeText){
navigator.clipboard.writeText(text).then(()=>showToast(successMsg)).catch(()=>fallbackCopy(text,successMsg));
}else{
fallbackCopy(text,successMsg);
}
}
function fallbackCopy(text,successMsg){
const ta=document.createElement('textarea');
ta.value=text;
document.body.appendChild(ta);
ta.select();
document.execCommand('copy');
ta.remove();
showToast(successMsg);
}
function copyCodeBadgeValue(val,labelName){
const clean=String(val??'').trim();
if(!clean||clean==='-'){
showToast(`복사할 ${labelName} 정보가 없습니다.`,'warning');
return;
}
copyTextToClipboard(clean,`${labelName} [${clean}]이(가) 클립보드에 복사되었습니다!`);
}
async function saveWorkbookFile(wb,fileName,successMsg=''){
const wbout=XLSX.write(wb,{bookType:'xlsx',type:'array'});
return saveExcelBytes(wbout,fileName,successMsg);
}
async function saveExcelBytes(wbout,fileName,successMsg=''){
const blob=new Blob([wbout],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
if(window.zdSaveDownload)return window.zdSaveDownload(fileName,blob);
if(window.showSaveFilePicker){
try{
const fileHandle=await window.showSaveFilePicker({
suggestedName:fileName,
types:[{description:'Excel 통합 문서',accept:{'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':['.xlsx']}}]
});
const writable=await fileHandle.createWritable();
await writable.write(blob);
await writable.close();
if(successMsg)showToast(successMsg);
return 'saved';
}catch(err){
if(err&&err.name==='AbortError'){
showToast('엑셀 파일 저장을 취소했습니다.','info');
return 'cancelled';
}
console.warn('Excel showSaveFilePicker fallback:',err);
}
}
const blobUrl=URL.createObjectURL(blob);
const dlAnchor=document.createElement('a');
dlAnchor.href=blobUrl;
dlAnchor.download=fileName;
document.body.appendChild(dlAnchor);
dlAnchor.click();
dlAnchor.remove();
setTimeout(()=>URL.revokeObjectURL(blobUrl),1000);
showToast(`[${fileName}] 다운로드를 시작했습니다. 저장 창 또는 다운로드 폴더를 확인하세요.`,'info');
return 'fallback';
}
async function downloadExcelFile(rows,sheetName,fileName,colWidths=[],successMsg=''){
const ws=XLSX.utils.json_to_sheet(rows);
if(colWidths.length)ws['!cols']=colWidths.map(w=>({wch:w}));
const wb=XLSX.utils.book_new();
const safeSheet=String(sheetName||'Sheet1').replace(/[\/\\?%*:|"<>]/g,'').slice(0,28)||'Sheet1';
XLSX.utils.book_append_sheet(wb,ws,safeSheet);
return await saveWorkbookFile(wb,fileName,successMsg);
}
function createDefaultBeurerLogoSvg(){
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="150" height="44" viewBox="0 0 150 44"><text x="75" y="32" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="900" fill="#c8102e" text-anchor="middle" letter-spacing="0.5">beurer</text></svg>`;
return'data:image/svg+xml;utf8,'+encodeURIComponent(svg);
}
function createProductSvgDataUri(title,subtitle,bgHex,accentHex,iconText){title=esc(title);subtitle=esc(subtitle);iconText=esc(iconText);
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="320" viewBox="0 0 400 320"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgHex}"/><stop offset="100%" stop-color="#ffffff"/></linearGradient></defs><rect width="400" height="320" rx="24" fill="url(#bg)" stroke="#e2e8f0" stroke-width="2"/><circle cx="330" cy="60" r="90" fill="${accentHex}" opacity="0.08"/><rect x="30" y="26" width="84" height="26" rx="13" fill="#c8102e"/><text x="72" y="44" font-family="sans-serif" font-size="13" font-weight="bold" fill="#ffffff" text-anchor="middle">beurer</text><rect x="95" y="75" width="210" height="135" rx="18" fill="${accentHex}" opacity="0.18" transform="rotate(-3 200 140)"/><rect x="105" y="70" width="190" height="130" rx="16" fill="${accentHex}" opacity="0.85"/><rect x="122" y="115" width="28" height="58" rx="10" fill="#ffffff" stroke="#334155" stroke-width="2"/><circle cx="136" y="135" r="6" fill="#c8102e"/><text x="210" y="145" font-family="sans-serif" font-size="22" font-weight="bold" fill="#ffffff" text-anchor="middle">${iconText}</text><text x="200" y="248" font-family="sans-serif" font-size="19" font-weight="bold" fill="#0f172a" text-anchor="middle">${title}</text><text x="200" y="275" font-family="sans-serif" font-size="13" font-weight="500" fill="#64748b" text-anchor="middle">${subtitle}</text></svg>`;
return'data:image/svg+xml;utf8,'+encodeURIComponent(svg);
}
const DEFAULT_SPEC_TEMPLATES={
'전기요/온열매트 양식':['모델명','인원 규격','제품 크기','제품 중량','온도 설정','자동꺼짐기능','제품 소재','정격 전압','소비 전력','주요 기능','브랜드 / 제조국','제조원','품질보증','A/S문의','수입원','안전인증','전자파 필증'],
'전동칫솔/구강케어 양식':['모델명','진동 방식 / 진동수','세정 모드','타이머 기능','배터리 / 사용시간','충전 방식','방수 등급','브러시 헤드 구성','제품 크기 / 중량','브랜드 / 제조국','품질보증','A/S문의','안전인증 / 전자파인증'],
'혈압계/의료기기 양식':['모델명','측정 방식','측정 위치 / 커프 규격','혈압 측정 범위','맥박 측정 범위','메모리 저장 용량','불규칙 맥파 감지','블루투스 / 앱 연동','전원 사양','제품 크기 / 중량','의료기기 품목허가번호','브랜드 / 제조국','품질보증 / A/S문의'],
'찜질기/마사지기 양식':['모델명','적용 부위','제품 크기','제품 중량','온도/강도 설정','자동꺼짐 타이머','외피 소재 / 세탁 여부','정격 전압 / 소비 전력','주요 기능','안전인증 / 전자파 필증','품질보증 / A/S문의']
};
const DEFAULT_BOM_MAP={};
const DEFAULT_PRODUCTS=[];
let products=[];
let categories=[];
let categoryColors={};
let specTemplates={};
let vendorDirectory=[];
let brandLogoUrl='';
let orderHistory=[];
let lastUpdatedDate='2026-10-29';
let alertThresholdDays=7;
let viewerCategory='ALL';
let activeViewerProductId=null;
let activeManagerProductId=null;
let currentEditorPriceHistory=[];
let isManagerDirty=false;
let lastSavedFormSnapshot='';
let compareIds=new Set();
let currentTab='viewer';
let activeNDeliverySubTab='delivery';
let isNDeliveryStep1Hidden=false;
let selectedNDeliveryIds=new Set();
let stockSortField='daysLeft';
let stockSortOrder='asc';
let selectedPoVendor='';
let poCart={};
let poGlobalCostBasis='GENERAL';
let poItemCostBasis={};
let poCustomPurchasePrice={};
let poSelectedVendorOptionIdx={};
let poCustomSupplyPrice={};
let poActiveVendorNoteFilter='';
